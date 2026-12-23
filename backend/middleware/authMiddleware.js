const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { sanitizePermissions } = require('../config/permissions');

const parsePermissionsJson = (raw) => {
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

const getUserAccess = async (userId, role) => {
    const [users] = await pool.query(
        'SELECT id, email, full_name, role, is_active FROM users WHERE id = ? LIMIT 1',
        [userId]
    );
    if (!users.length) return null;

    const user = users[0];
    if (!user.is_active) return null;

    const effectiveRole = user.role || role;
    if (effectiveRole === 'admin' || effectiveRole === 'superadmin') {
        return { user, groups: [], permissions: ['*'] };
    }

    const [groupRows] = await pool.query(
        `SELECT g.id, g.name, g.permissions_json
         FROM iam_user_groups ug
         INNER JOIN iam_groups g ON g.id = ug.group_id
         WHERE ug.user_id = ?
         ORDER BY g.name ASC`,
        [user.id]
    );

    const permissionSet = new Set();
    const groups = groupRows.map((row) => {
        const perms = sanitizePermissions(parsePermissionsJson(row.permissions_json));
        for (const p of perms) permissionSet.add(p);
        return { id: row.id, name: row.name };
    });

    return { user, groups, permissions: [...permissionSet] };
};

const verifyToken = (roles = []) => {
    return (req, res, next) => {
        const token = req.headers['authorization'];
        if (!token) return res.status(403).json({ message: "No token provided" });

        const bearerToken = token.split(' ')[1]; // "Bearer <token>"

        jwt.verify(bearerToken, process.env.JWT_SECRET, (err, decoded) => {
            if (err) return res.status(401).json({ message: "Unauthorized!" });
            
            if (roles.length && !roles.includes(decoded.role)) {
                return res.status(403).json({ message: "Require specific role!" });
            }
            
            req.userId = decoded.id;
            req.userRole = decoded.role;
            next();
        });
    };
};

const requirePermission = (...requiredPerms) => {
    return (req, res, next) => {
        const token = req.headers['authorization'];
        if (!token) return res.status(403).json({ message: "No token provided" });

        const bearerToken = token.split(' ')[1];

        jwt.verify(bearerToken, process.env.JWT_SECRET, async (err, decoded) => {
            if (err) return res.status(401).json({ message: "Unauthorized!" });

            try {
                const access = await getUserAccess(decoded.id, decoded.role);
                if (!access) {
                    return res.status(403).json({ message: "Account inactive or not found" });
                }

                const hasPermission =
                    access.permissions.includes('*') ||
                    requiredPerms.some((p) => access.permissions.includes(p));

                if (!hasPermission) {
                    return res.status(403).json({ message: "Insufficient permission" });
                }

                req.userId = decoded.id;
                req.userRole = access.user.role || decoded.role;
                req.userPermissions = access.permissions;
                req.userGroups = access.groups;
                next();
            } catch (dbErr) {
                next(dbErr);
            }
        });
    };
};

const optionalToken = (req, res, next) => {
    if (!req.headers.authorization) return next();
    return verifyToken()(req, res, next);
};

module.exports = { verifyToken, optionalToken, requirePermission, getUserAccess };