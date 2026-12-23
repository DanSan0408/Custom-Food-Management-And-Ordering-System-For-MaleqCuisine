// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const rateLimit = require('../middleware/rateLimit');
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 30 });

router.post('/login', authLimit, authController.login);
router.post('/register', authLimit, authController.register);
router.get('/me', verifyToken(), authController.me);
module.exports = router;