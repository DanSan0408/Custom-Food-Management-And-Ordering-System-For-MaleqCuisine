const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const billplz = require('../controllers/billplzController');
const { requirePermission } = require('../middleware/authMiddleware');
router.post('/billplz/callback', express.urlencoded({ extended: false, limit: '32kb' }), billplz.callback);
router.post('/billplz/create', billplz.createBill);
router.post('/billplz/reconcile/:orderId', requirePermission('payment:verify'), billplz.reconcileAttempt);
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
    }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype) || !['.jpg', '.jpeg', '.png', '.webp'].includes(path.extname(file.originalname).toLowerCase())) return cb(new Error('Only JPEG, PNG and WebP images are allowed'));
    cb(null, true);
} });
const receiptUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const db = require('../config/db');
const authorizeReceipt = async (req, res, next) => {
    try {
        const token = req.get('X-Order-Token');
        if (!token || !/^[a-f0-9]{32}$/i.test(token)) return res.status(403).json({ message: 'Order access required' });
        const [rows] = await db.query("SELECT id FROM orders WHERE id = ? AND tracking_token = ? AND payment_method = 'qr_code' AND payment_status IN ('pending', 'pending_verification')", [req.params.orderId, token]);
        if (!rows.length) return res.status(403).json({ message: 'Order access required' });
        next();
    } catch (error) { next(error); }
};

// Payment Settings
router.get('/settings', paymentController.getPaymentSettings);
router.put('/settings', requirePermission('payment:settings'), upload.single('image'), paymentController.updatePaymentSettings);

// Orders Payment Verification
router.get('/orders/pending-verifications', requirePermission('payment:view', 'payment:verify'), paymentController.getPendingVerifications);
router.get('/orders/logs', requirePermission('payment:view', 'payment:verify'), paymentController.getPaymentLogs);
router.post('/orders/:orderId/receipt', authorizeReceipt, receiptUpload.single('receipt'), paymentController.uploadReceipt);
router.get('/orders/:orderId/receipt', requirePermission('payment:view', 'payment:verify'), paymentController.getReceipt);
router.put('/orders/:orderId/verify-payment', requirePermission('payment:verify'), paymentController.verifyPayment);

module.exports = router;
