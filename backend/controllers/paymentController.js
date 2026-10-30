const db = require('../config/db');
const path = require('path');
const fs = require('fs');

// Settings

exports.getPaymentSettings = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT qr_code_url FROM payment_settings WHERE id = 1 LIMIT 1');
        res.json({ settings: rows[0] || { qr_code_url: null } });
    } catch (error) {
        if (error.code === 'ER_NO_SUCH_TABLE') {
            return res.json({ settings: { qr_code_url: null } });
        }
        console.error('Error fetching payment settings:', error);
        res.status(500).json({ message: 'Failed to fetch payment settings' });
    }
};

exports.updatePaymentSettings = async (req, res) => {
    try {
        let qr_code_url;
        
        // Handle file upload
        if (req.file) {
            qr_code_url = `/uploads/${req.file.filename}`;
        } else if (req.body.qr_code_url) {
            qr_code_url = req.body.qr_code_url;
        } else {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        await db.query(
            `INSERT INTO payment_settings (id, qr_code_url) VALUES (1, ?)
             ON DUPLICATE KEY UPDATE qr_code_url = VALUES(qr_code_url)`,
            [qr_code_url]
        );

        res.json({ message: 'Payment settings updated successfully', qr_code_url });
    } catch (error) {
        console.error('Error updating payment settings:', error);
        res.status(500).json({ message: 'Failed to update payment settings' });
    }
};

// Receipt

const crypto = require('crypto');
const privateDir = path.join(__dirname, '..', 'private', 'receipts');
const imageType = (buffer) => {
    if (!buffer || buffer.length < 12) return null;
    if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
    if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
    if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
    return null;
};
exports.imageType = imageType;
exports.uploadReceipt = async (req, res) => {
    let filePath;
    try {
        const type = imageType(req.file?.buffer);
        if (!type) return res.status(400).json({ message: 'Upload a valid JPEG, PNG or WebP image.' });
        await fs.promises.mkdir(privateDir, { recursive: true });
        const filename = `${crypto.randomBytes(24).toString('hex')}.${type}`;
        filePath = path.join(privateDir, filename);
        await fs.promises.writeFile(filePath, req.file.buffer, { flag: 'wx' });
        const [result] = await db.query("UPDATE orders SET payment_receipt_url = ?, payment_status = 'pending_verification' WHERE id = ? AND tracking_token = ? AND payment_method = 'qr_code' AND payment_status = 'pending'", [`private:${filename}`, req.params.orderId, req.get('X-Order-Token')]);
        if (!result.affectedRows) { await fs.promises.unlink(filePath); return res.status(409).json({ message: 'Order is not awaiting a receipt.' }); }
        res.json({ message: 'Receipt uploaded successfully' });
    } catch (error) {
        if (filePath) await fs.promises.unlink(filePath).catch(() => {});
        console.error('Error uploading receipt:', error.message);
        res.status(500).json({ message: 'Failed to upload receipt' });
    }
};
exports.getReceipt = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT payment_receipt_url FROM orders WHERE id = ?', [req.params.orderId]);
        const value = rows[0]?.payment_receipt_url || '';
        if (!/^private:[a-f0-9]{48}\.(jpg|png|webp)$/.test(value)) return res.sendStatus(404);
        res.set('Cache-Control', 'no-store');
        res.set('X-Content-Type-Options', 'nosniff');
        return res.sendFile(path.join(privateDir, value.slice(8)));
    } catch (error) { return res.status(500).json({ message: 'Failed to load receipt' }); }
};
// Move legacy public receipts before the server begins serving uploads.
exports.migrateReceipts = async () => {
    await fs.promises.mkdir(privateDir, { recursive: true });
    const [orders] = await db.query("SELECT id, payment_receipt_url FROM orders WHERE payment_receipt_url LIKE '/uploads/%'");
    for (const order of orders) {
        const name = path.basename(order.payment_receipt_url);
        const source = path.join(__dirname, '..', 'public', 'uploads', name);
        const bytes = await fs.promises.readFile(source).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
        if (!bytes) { await db.query('UPDATE orders SET payment_receipt_url = NULL WHERE id = ?', [order.id]); continue; }
        const type = imageType(bytes);
        if (!type) throw new Error(`Legacy receipt for order ${order.id} is not a supported image; move it out of public/uploads before startup.`);
        const filename = `${crypto.randomBytes(24).toString('hex')}.${type}`;
        await fs.promises.writeFile(path.join(privateDir, filename), bytes, { flag: 'wx' });
        await db.query('UPDATE orders SET payment_receipt_url = ? WHERE id = ?', [`private:${filename}`, order.id]);
        await fs.promises.unlink(source);
    }
};

exports.verifyPayment = async (req, res) => {
    try {
        const { orderId } = req.params;
        
        const [result] = await db.query(
            "UPDATE orders SET payment_status = ? WHERE id = ? AND payment_method = 'qr_code' AND payment_status = 'pending_verification' AND payment_receipt_url IS NOT NULL",
            ['paid', orderId]
        );

        if (!result.affectedRows) return res.status(409).json({ message: 'Payment is not awaiting verification.' });
        res.json({ message: 'Payment verified successfully' });
    } catch (error) {
        console.error('Error verifying payment:', error);
        res.status(500).json({ message: 'Failed to verify payment' });
    }
};

// Delete Old Receipts Cleanup
exports.getPendingVerifications = async (req, res) => {
    try {
        const [orders] = await db.query(`
            SELECT id, order_number, customer_name, customer_phone, total, payment_method, payment_status, payment_receipt_url, created_at 
            FROM orders 
            WHERE payment_status = 'pending_verification'
            ORDER BY created_at DESC
        `);
        res.json({ orders });
    } catch (error) {
        console.error('Error fetching pending verifications:', error);
        res.status(500).json({ message: 'Failed to fetch pending verifications' });
    }
};

exports.getPaymentLogs = async (req, res) => {
    try {
        const [orders] = await db.query(`
            SELECT id, order_number, customer_name, customer_phone, total, payment_method, payment_status, payment_receipt_url, created_at, updated_at
            FROM orders 
            WHERE payment_status IN ('paid', 'failed')
            ORDER BY updated_at DESC
            LIMIT 50
        `);
        res.json({ logs: orders });
    } catch (error) {
        console.error('Error fetching payment logs:', error);
        res.status(500).json({ message: 'Failed to fetch payment logs' });
    }
};

exports.cleanupOldReceipts = async () => {
    try {
        // Find orders with receipts older than 3 days
        const [orders] = await db.query(`
            SELECT id, payment_receipt_url FROM orders 
            WHERE payment_receipt_url IS NOT NULL 
            AND payment_status IN ('paid', 'failed') AND updated_at < NOW() - INTERVAL 3 DAY
        `);

        for (const order of orders) {
            if (order.payment_receipt_url) {
                const value = order.payment_receipt_url;
                if (!/^private:[a-f0-9]{48}\.(jpg|png|webp)$/.test(value)) continue;
                const filePath = path.join(privateDir, value.slice(8));
                fs.unlink(filePath, async (err) => {
                    if (err && err.code !== 'ENOENT') {
                        console.error('Error deleting file:', err);
                    } else {
                        // Remove URL from DB to prevent re-attempting
                        await db.query('UPDATE orders SET payment_receipt_url = NULL WHERE id = ?', [order.id]);
                    }
                });
            }
        }
        console.log('Cleanup of old receipts completed');
    } catch (error) {
        console.error('Error in cleanupOldReceipts:', error);
    }
};
