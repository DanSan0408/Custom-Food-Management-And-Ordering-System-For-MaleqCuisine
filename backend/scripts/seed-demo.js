// Deliberately restricted to a local, explicitly named test database.
require('dotenv').config({ path: './keyes.env', quiet: true });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function main() {
    const url = new URL(process.env.DATABASE_URL || '');
    if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname) || !url.pathname.slice(1).endsWith('_test')) throw new Error('Seed requires a local database whose name ends in _test.');
    const db = await mysql.createConnection(process.env.DATABASE_URL);
    // Only run the initial CREATE TABLE section, never the legacy ALTER statements.
    const schema = require('fs').readFileSync(require('path').join(__dirname, '../database/schema.sql'), 'utf8').split('-- Indexes')[0];
    for (const statement of schema.split(';').map(part => part.trim()).filter(Boolean)) await db.query(statement);
    await db.query(`CREATE TABLE IF NOT EXISTS menu_categories (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255) NOT NULL UNIQUE, description TEXT, image_url VARCHAR(255), display_order INT DEFAULT 0, is_active TINYINT(1) DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
    const pool = require('../config/db');
    await pool.ensureDashboardTables();
    await pool.ensureOrderTables();
    await pool.end();
    try {
        await db.beginTransaction();
        const password = process.env.DEMO_ADMIN_PASSWORD;
        if (!password || password.length < 12) throw new Error('Set DEMO_ADMIN_PASSWORD to a unique password of at least 12 characters.');
        const email = 'demo-admin@example.test';
        const [users] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
        if (!users.length) await db.query('INSERT INTO users (email, password, role) VALUES (?, ?, ?)', [email, await bcrypt.hash(password, 10), 'admin']);
        const items = [['DEMO Nasi Lemak', 'Coconut rice, sambal and egg', 14.90, 'DEMO Mains'], ['DEMO Chicken Rendang', 'Slow cooked chicken with spices', 19.90, 'DEMO Mains'], ['DEMO Iced Tea', 'Refreshing house tea', 5.50, 'DEMO Drinks']];
        for (const [name, description, price, category] of items) {
            const [found] = await db.query('SELECT id FROM menu_items WHERE name = ?', [name]);
            if (!found.length) await db.query('INSERT INTO menu_items (name, description, price, category, is_available) VALUES (?, ?, ?, ?, 1)', [name, description, price, category]);
        }
        for (const name of ['DEMO Mains', 'DEMO Drinks']) {
            const [found] = await db.query('SELECT id FROM menu_categories WHERE name = ?', [name]);
            if (!found.length) await db.query('INSERT INTO menu_categories (name, description, display_order, is_active) VALUES (?, ?, ?, 1)', [name, 'Sample items for manual testing', name.endsWith('Mains') ? 1 : 2]);
        }
        const [branches] = await db.query('SELECT id FROM branches WHERE name = ?', ['DEMO Kuala Lumpur']);
        if (!branches.length) await db.query('INSERT INTO branches (name, address, phone, is_active) VALUES (?, ?, ?, 1)', ['DEMO Kuala Lumpur', 'Sample address, Kuala Lumpur', '60123456789']);
        await db.query("INSERT IGNORE INTO dashboard_company_story (id, title, description, layout, is_active) VALUES (1, 'Our Story', 'Welcome to MaleqCuisine.', 'background', 1)");
        await db.query("UPDATE dashboard_company_story SET title = 'Our Story', description = 'Welcome to MaleqCuisine.' WHERE id = 1 AND title = 'DEMO Our kitchen'");
        const [stories] = await db.query("SELECT id FROM dashboard_company_story WHERE title = 'DEMO Our kitchen' AND id > 1");
        if (!stories.length) await db.query("INSERT INTO dashboard_company_story (title, description, layout, eyebrow, text_alignment, is_active) VALUES (?, ?, 'quote', ?, 'center', 1)", ['DEMO Our kitchen', 'This sample story can be edited or removed in the dashboard designer.', 'Made for sharing']);
        const [slides] = await db.query("SELECT id FROM dashboard_slideshow_images WHERE alt_text = 'DEMO Table spread'");
        if (!slides.length) await db.query("INSERT INTO dashboard_slideshow_images (image_url, alt_text, position, is_active) VALUES ('/uploads/dashboard-1784214694154-291226267.jpg', 'DEMO Table spread', 0, 1)");
        await db.query("UPDATE dashboard_company_story SET image_url = '/uploads/dashboard-1784214622393-176369745.jpeg' WHERE id = 1 AND image_url IS NULL");
        const [orders] = await db.query("SELECT id FROM orders WHERE customer_email = 'demo-order@example.test'");
        if (!orders.length) {
            const [menu] = await db.query('SELECT id, price FROM menu_items WHERE name = ?', ['DEMO Nasi Lemak']);
            const [order] = await db.query("INSERT INTO orders (order_number, order_type, status, tracking_token, subtotal, total, customer_name, customer_phone, customer_email, payment_method, payment_status) VALUES ('DEMO-P001', 'pickup', 'pending', ?, ?, ?, 'DEMO Customer', '60123456789', 'demo-order@example.test', 'cash', 'pending')", [crypto.randomBytes(16).toString('hex'), menu[0].price, menu[0].price]);
            await db.query('INSERT INTO order_items (order_id, menu_item_id, quantity, price, remarks) VALUES (?, ?, 1, ?, ?)', [order.insertId, menu[0].id, menu[0].price, 'Sample order']);
        }
        await db.commit();
        console.log(`Demo data ready. Admin login: ${email}. Password is DEMO_ADMIN_PASSWORD.`);
    } catch (error) { await db.rollback(); throw error; } finally { await db.end(); }
}
main().catch(error => { console.error('Seed failed:', error.message); process.exitCode = 1; });
