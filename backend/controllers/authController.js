const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getUserAccess } = require('../middleware/authMiddleware');

const signAccessToken = (user) => jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: 86400 }
);

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const [users] = await pool.query('SELECT * FROM users WHERE email = ?', [normalizedEmail]);

        if (users.length === 0) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const user = users[0];
        if (user.is_active === 0 || user.is_active === false) {
            return res.status(403).json({ message: 'Account is deactivated. Contact an administrator.' });
        }

        const passwordIsValid = bcrypt.compareSync(password, user.password);

        if (!passwordIsValid) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const access = await getUserAccess(user.id, user.role);
        const token = signAccessToken(user);

        res.status(200).json({
            id: user.id,
            email: user.email,
            fullName: user.full_name || '',
            role: user.role,
            groups: access ? access.groups : [],
            permissions: access ? access.permissions : [],
            accessToken: token
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.me = async (req, res) => {
    try {
        const access = await getUserAccess(req.userId, req.userRole);
        if (!access) {
            return res.status(403).json({ message: 'Account inactive or not found' });
        }

        res.status(200).json({
            id: access.user.id,
            email: access.user.email,
            fullName: access.user.full_name || '',
            role: access.user.role,
            groups: access.groups,
            permissions: access.permissions
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.register = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const [existingUsers] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);

        if (existingUsers.length > 0) {
            return res.status(400).json({ message: 'Email already in use!' });
        }

        const hashedPassword = bcrypt.hashSync(password, 8);
        const [result] = await pool.query(
            'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
            [normalizedEmail, hashedPassword, 'customer']
        );

        const user = {
            id: result.insertId,
            email: normalizedEmail,
            role: 'customer'
        };

        res.status(201).json({
            id: user.id,
            email: user.email,
            role: user.role,
            accessToken: signAccessToken(user)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};