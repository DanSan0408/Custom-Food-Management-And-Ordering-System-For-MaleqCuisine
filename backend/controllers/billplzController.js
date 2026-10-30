const crypto = require('crypto');
const db = require('../config/db');

function validSignature(payload, key) {
    if (!key || typeof payload.x_signature !== 'string' || !/^[a-f0-9]{64}$/i.test(payload.x_signature)) return false;
    const source = Object.keys(payload).filter(k => k !== 'x_signature').sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), 'en')).map(k => `${k}${payload[k] ?? ''}`).join('|');
    const expected = crypto.createHmac('sha256', key).update(source).digest();
    const received = Buffer.from(payload.x_signature, 'hex');
    return received.length === expected.length && crypto.timingSafeEqual(expected, received);
}

exports.createBill = async (req, res) => {
    const { trackingToken } = req.body || {};
    if (!process.env.BILLPLZ_SECRET_KEY || !process.env.BILLPLZ_COLLECTION_ID || !process.env.BILLPLZ_CALLBACK_URL || !process.env.BILLPLZ_REDIRECT_URL || !process.env.BILLPLZ_X_SIGNATURE_KEY) return res.status(503).json({ message: 'Online payment is not configured yet.' });
    if (typeof trackingToken !== 'string' || !/^[a-f0-9]{32}$/i.test(trackingToken)) return res.status(400).json({ message: 'Invalid order link.' });
    let attemptId;
    try {
        const [orders] = await db.query("SELECT id, total, customer_name, customer_email, customer_phone, payment_status FROM orders WHERE tracking_token = ? AND payment_method = 'gateway'", [trackingToken]);
        const order = orders[0];
        if (!order || order.payment_status !== 'pending') return res.status(404).json({ message: 'Order unavailable for online payment.' });
        const amount = Math.round(Number(order.total) * 100);
        if (!Number.isSafeInteger(amount) || amount <= 0) return res.status(400).json({ message: 'Invalid order total.' });
        const [insert] = await db.query("INSERT INTO billplz_attempts (order_id, amount_sen, state) VALUES (?, ?, 'creating')", [order.id, amount]);
        attemptId = insert.insertId;
        const base = process.env.BILLPLZ_API_BASE_URL || 'https://www.billplz-sandbox.com/api';
        const body = new URLSearchParams({ collection_id: process.env.BILLPLZ_COLLECTION_ID, name: order.customer_name, amount: String(amount), description: `MaleqCuisine order ${order.id}`, callback_url: process.env.BILLPLZ_CALLBACK_URL, redirect_url: process.env.BILLPLZ_REDIRECT_URL });
        if (order.customer_email) body.set('email', order.customer_email); else body.set('mobile', order.customer_phone);
        const response = await fetch(`${base.replace(/\/$/, '')}/v3/bills`, { method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${process.env.BILLPLZ_SECRET_KEY}:`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body, signal: AbortSignal.timeout(15000) });
        if (!response.ok) {
            await db.query("UPDATE billplz_attempts SET state = 'failed' WHERE id = ?", [attemptId]);
            return res.status(502).json({ message: 'Unable to create payment. Please contact the restaurant.' });
        }
        const bill = await response.json();
        const billUrl = new URL(bill.url);
        const apiHost = new URL(base).hostname;
        if (billUrl.protocol !== 'https:' || billUrl.hostname !== apiHost || !bill.id) throw new Error('Invalid Billplz response');
        await db.query("UPDATE billplz_attempts SET bill_id = ?, bill_url = ?, state = 'pending' WHERE id = ?", [bill.id, bill.url, attemptId]);
        return res.json({ url: bill.url });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'A payment attempt already exists. Please contact the restaurant for help.' });
        console.error('Bill creation failed:', error.message);
        if (attemptId) await db.query("UPDATE billplz_attempts SET state = 'unknown' WHERE id = ? AND state = 'creating'", [attemptId]).catch(() => {});
        return res.status(502).json({ message: 'Payment status is uncertain. Please contact the restaurant before retrying.' });
    }
};

exports.callback = async (req, res) => {
    if (!validSignature(req.body || {}, process.env.BILLPLZ_X_SIGNATURE_KEY)) return res.sendStatus(401);
    const payload = req.body;
    let connection;
    try {
        connection = await db.getConnection();
        await connection.beginTransaction();
        const [rows] = await connection.query('SELECT * FROM billplz_attempts WHERE bill_id = ? FOR UPDATE', [payload.id]);
        const attempt = rows[0];
        if (!attempt) { await connection.rollback(); return res.sendStatus(503); }
        if (payload.collection_id !== process.env.BILLPLZ_COLLECTION_ID || Number(payload.amount) !== attempt.amount_sen) { await connection.rollback(); return res.sendStatus(400); }
        if (payload.paid === 'true' && payload.state === 'paid' && Number(payload.paid_amount) === attempt.amount_sen) {
            await connection.query("UPDATE billplz_attempts SET state = 'paid' WHERE id = ?", [attempt.id]);
            await connection.query("UPDATE orders SET payment_status = 'paid' WHERE id = ? AND payment_method = 'gateway' AND payment_status = 'pending'", [attempt.order_id]);
        }
        await connection.commit();
        return res.sendStatus(200);
    } catch (error) {
        if (connection) await connection.rollback();
        console.error('Billplz callback failed:', error.message);
        return res.sendStatus(503);
    } finally { if (connection) connection.release(); }
};
exports.validSignature = validSignature;
