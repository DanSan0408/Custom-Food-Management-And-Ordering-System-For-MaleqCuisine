const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { PERMISSION_CATALOG, sanitizePermissions } = require('../config/permissions');

const parsePermissions = (raw) => {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
};

const syncUserGroups = async (userId, groupIds) => {
    await pool.query('DELETE FROM iam_user_groups WHERE user_id = ?', [userId]);
    if (!Array.isArray(groupIds) || groupIds.length === 0) return;

    const cleanIds = [...new Set(groupIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))];
    if (cleanIds.length === 0) return;

    const values = cleanIds.map((groupId) => [userId, groupId]);
    await pool.query('INSERT IGNORE INTO iam_user_groups (user_id, group_id) VALUES ?', [values]);
};

exports.getPermissions = (req, res) => {
    res.status(200).json({ catalog: PERMISSION_CATALOG });
};

exports.getGroups = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT g.id, g.name, g.description, g.permissions_json, g.created_at, g.updated_at,
                   COUNT(ug.user_id) AS member_count
            FROM iam_groups g
            LEFT JOIN iam_user_groups ug ON ug.group_id = g.id
            GROUP BY g.id
            ORDER BY g.name ASC
        `);

        const groups = rows.map((row) => ({
            id: row.id,
            name: row.name,
            description: row.description || '',
            permissions: sanitizePermissions(parsePermissions(row.permissions_json)),
            memberCount: Number(row.member_count || 0),
            created_at: row.created_at,
            updated_at: row.updated_at
        }));

        res.status(200).json({ groups });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createGroup = async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        const description = String(req.body.description || '').trim();
        const permissions = sanitizePermissions(req.body.permissions);

        if (!name) {
            return res.status(400).json({ message: 'Group name is required.' });
        }

        const [result] = await pool.query(
            'INSERT INTO iam_groups (name, description, permissions_json) VALUES (?, ?, ?)',
            [name, description, JSON.stringify(permissions)]
        );

        res.status(201).json({
            id: result.insertId,
            name,
            description,
            permissions,
            memberCount: 0
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'A group with this name already exists.' });
        }
        res.status(500).json({ message: error.message });
    }
};

exports.updateGroup = async (req, res) => {
    try {
        const groupId = Number(req.params.groupId);
        if (!Number.isInteger(groupId) || groupId <= 0) {
            return res.status(400).json({ message: 'Invalid group ID.' });
        }

        const [existing] = await pool.query('SELECT id, name, description, permissions_json FROM iam_groups WHERE id = ?', [groupId]);
        if (!existing.length) {
            return res.status(404).json({ message: 'Group not found.' });
        }

        const current = existing[0];
        const name = req.body.name !== undefined ? String(req.body.name).trim() : current.name;
        const description = req.body.description !== undefined ? String(req.body.description).trim() : (current.description || '');
        const permissions = req.body.permissions !== undefined
            ? sanitizePermissions(req.body.permissions)
            : sanitizePermissions(parsePermissions(current.permissions_json));

        if (!name) {
            return res.status(400).json({ message: 'Group name cannot be empty.' });
        }

        await pool.query(
            'UPDATE iam_groups SET name = ?, description = ?, permissions_json = ? WHERE id = ?',
            [name, description, JSON.stringify(permissions), groupId]
        );

        res.status(200).json({ id: groupId, name, description, permissions });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'A group with this name already exists.' });
        }
        res.status(500).json({ message: error.message });
    }
};

exports.deleteGroup = async (req, res) => {
    try {
        const groupId = Number(req.params.groupId);
        if (!Number.isInteger(groupId) || groupId <= 0) {
            return res.status(400).json({ message: 'Invalid group ID.' });
        }

        const [result] = await pool.query('DELETE FROM iam_groups WHERE id = ?', [groupId]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Group not found.' });
        }

        res.status(200).json({ message: 'Group deleted successfully.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getStaff = async (req, res) => {
    try {
        const [users] = await pool.query(`
            SELECT id, email, full_name, role, is_active, created_at
            FROM users
            WHERE role IN ('staff', 'admin', 'superadmin')
            ORDER BY FIELD(role, 'superadmin', 'admin', 'staff'), created_at DESC
        `);

        const [assignments] = await pool.query(`
            SELECT ug.user_id, g.id AS group_id, g.name AS group_name, g.permissions_json
            FROM iam_user_groups ug
            INNER JOIN iam_groups g ON g.id = ug.group_id
            ORDER BY g.name ASC
        `);

        const byUser = new Map();
        for (const row of assignments) {
            if (!byUser.has(row.user_id)) {
                byUser.set(row.user_id, { groups: [], perms: new Set() });
            }
            const entry = byUser.get(row.user_id);
            entry.groups.push({ id: row.group_id, name: row.group_name });
            for (const p of sanitizePermissions(parsePermissions(row.permissions_json))) {
                entry.perms.add(p);
            }
        }

        const staff = users.map((u) => {
            const entry = byUser.get(u.id) || { groups: [], perms: new Set() };
            const isPrivileged = u.role === 'admin' || u.role === 'superadmin';
            return {
                id: u.id,
                email: u.email,
                full_name: u.full_name || '',
                role: u.role,
                is_active: Boolean(u.is_active),
                created_at: u.created_at,
                groups: entry.groups,
                permissions: isPrivileged ? ['*'] : [...entry.perms]
            };
        });

        res.status(200).json({ staff });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.createStaff = async (req, res) => {
    try {
        const fullName = String(req.body.fullName || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '');
        const requestedRole = String(req.body.role || 'staff').trim().toLowerCase();
        const groupIds = Array.isArray(req.body.groupIds) ? req.body.groupIds : [];

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters.' });
        }

        const allowedRoles = ['staff', 'admin'];
        if (!allowedRoles.includes(requestedRole)) {
            return res.status(400).json({ message: 'Role must be staff or admin.' });
        }

        if (requestedRole === 'admin' && req.userRole !== 'admin' && req.userRole !== 'superadmin') {
            return res.status(403).json({ message: 'Only admins or superadmins can create admin accounts.' });
        }

        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(409).json({ message: 'Email already in use.' });
        }

        const hashedPassword = bcrypt.hashSync(password, 8);
        const [result] = await pool.query(
            'INSERT INTO users (email, password, full_name, role, is_active) VALUES (?, ?, ?, ?, TRUE)',
            [email, hashedPassword, fullName || null, requestedRole]
        );

        const userId = result.insertId;
        await syncUserGroups(userId, groupIds);

        res.status(201).json({
            id: userId,
            email,
            full_name: fullName,
            role: requestedRole,
            is_active: true
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateStaff = async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({ message: 'Invalid user ID.' });
        }

        const [rows] = await pool.query(
            'SELECT id, email, full_name, role, is_active FROM users WHERE id = ?',
            [userId]
        );
        if (!rows.length) {
            return res.status(404).json({ message: 'Staff user not found.' });
        }

        const target = rows[0];
        if (target.role === 'superadmin' && req.userRole !== 'superadmin') {
            return res.status(403).json({ message: 'Only a superadmin can modify a superadmin account.' });
        }

        const { fullName, role, isActive, groupIds, password } = req.body;

        if (userId === req.userId && isActive === false) {
            return res.status(400).json({ message: 'You cannot deactivate your own account.' });
        }

        const nextFullName = fullName !== undefined ? (String(fullName).trim() || null) : target.full_name;
        const nextIsActive = isActive !== undefined ? Boolean(isActive) : Boolean(target.is_active);
        let nextRole = target.role;

        if (role !== undefined) {
            const normalizedRole = String(role).trim().toLowerCase();
            if (!['staff', 'admin', 'superadmin'].includes(normalizedRole)) {
                return res.status(400).json({ message: 'Invalid role.' });
            }
            if (normalizedRole === 'superadmin' && req.userRole !== 'superadmin') {
                return res.status(403).json({ message: 'Only a superadmin can assign the superadmin role.' });
            }
            if (normalizedRole === 'admin' && req.userRole !== 'admin' && req.userRole !== 'superadmin') {
                return res.status(403).json({ message: 'Only admins or superadmins can assign the admin role.' });
            }
            nextRole = normalizedRole;
        }

        if (password !== undefined && String(password).length > 0) {
            if (String(password).length < 6) {
                return res.status(400).json({ message: 'Password must be at least 6 characters.' });
            }
            const hashedPassword = bcrypt.hashSync(String(password), 8);
            await pool.query(
                'UPDATE users SET full_name = ?, role = ?, is_active = ?, password = ? WHERE id = ?',
                [nextFullName, nextRole, nextIsActive, hashedPassword, userId]
            );
        } else {
            await pool.query(
                'UPDATE users SET full_name = ?, role = ?, is_active = ? WHERE id = ?',
                [nextFullName, nextRole, nextIsActive, userId]
            );
        }

        if (Array.isArray(groupIds)) {
            await syncUserGroups(userId, groupIds);
        }

        res.status(200).json({
            id: userId,
            email: target.email,
            full_name: nextFullName || '',
            role: nextRole,
            is_active: nextIsActive
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteStaff = async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({ message: 'Invalid user ID.' });
        }

        if (userId === req.userId) {
            return res.status(400).json({ message: 'You cannot delete your own account.' });
        }

        const [rows] = await pool.query('SELECT id, role FROM users WHERE id = ?', [userId]);
        if (!rows.length) {
            return res.status(404).json({ message: 'Staff user not found.' });
        }

        if (rows[0].role === 'superadmin') {
            return res.status(403).json({ message: 'Cannot delete a superadmin account.' });
        }

        await pool.query('DELETE FROM users WHERE id = ?', [userId]);
        res.status(200).json({ message: 'Staff user deleted successfully.' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
