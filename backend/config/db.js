const mysql = require('mysql2/promise');
require('dotenv').config({ path: './keyes.env' }); // Ensure the path is correct from the root

// Check if we have the DB URL
if (!process.env.DATABASE_URL) {
    console.error("FATAL: DATABASE_URL environment variable is missing.");
    process.exit(1);
}

const dbUrl = new URL(process.env.DATABASE_URL);
const isLocal = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(dbUrl.hostname);
const pool = mysql.createPool({
    host: dbUrl.hostname.replace(/^\[|\]$/g, ''), port: Number(dbUrl.port || 3306),
    user: decodeURIComponent(dbUrl.username), password: decodeURIComponent(dbUrl.password),
    database: dbUrl.pathname.slice(1), waitForConnections: true, connectionLimit: 5,
    ...(isLocal ? {} : { ssl: { rejectUnauthorized: true } })
});

// ... rest of your db.js remains exactly the same ..

async function ensureDashboardTables() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS dashboard_slideshow_images (
            id INT PRIMARY KEY AUTO_INCREMENT,
            image_url VARCHAR(255) NOT NULL,
            alt_text VARCHAR(255),
            position INT DEFAULT 0,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_slideshow_position (position),
            INDEX idx_slideshow_active (is_active)
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS dashboard_featured_items (
            id INT PRIMARY KEY AUTO_INCREMENT,
            menu_item_id INT NOT NULL,
            position INT DEFAULT 0,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_featured_item (menu_item_id),
            INDEX idx_featured_position (position),
            INDEX idx_featured_active (is_active),
            CONSTRAINT fk_dashboard_featured_menu_item
                FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
                ON DELETE CASCADE
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS dashboard_company_story (
            id INT PRIMARY KEY AUTO_INCREMENT,
            title VARCHAR(255) NOT NULL DEFAULT 'Our Story',
            description TEXT,
            image_url VARCHAR(255),
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_story_active (is_active)
        )
    `);

    // Preserve existing story content while adding presentation settings on older databases.
    const [storyColumns] = await pool.query("SHOW COLUMNS FROM dashboard_company_story");
    const storyColumnNames = new Set(storyColumns.map(column => column.Field));
    for (const [name, definition] of Object.entries({
        layout: "VARCHAR(32) NOT NULL DEFAULT 'background'",
        eyebrow: "VARCHAR(100) NOT NULL DEFAULT ''",
        text_alignment: "VARCHAR(16) NOT NULL DEFAULT 'center'",
        image_position: "VARCHAR(16) NOT NULL DEFAULT 'center'",
        overlay: "VARCHAR(16) NOT NULL DEFAULT 'dark'"
    })) {
        if (!storyColumnNames.has(name)) await pool.query(`ALTER TABLE dashboard_company_story ADD COLUMN ${name} ${definition}`);
    }

    await pool.query(`
        CREATE TABLE IF NOT EXISTS dashboard_settings (
            id INT PRIMARY KEY,
            slideshow_image_mode ENUM('fit', 'fill') NOT NULL DEFAULT 'fill',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);

    await pool.query(`CREATE TABLE IF NOT EXISTS dashboard_landing_content (
        id INT PRIMARY KEY, content_json JSON NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`);

    await pool.query(`
        INSERT INTO dashboard_settings (id, slideshow_image_mode)
        VALUES (1, 'fill')
        ON DUPLICATE KEY UPDATE id = id
    `);
}

async function tableHasColumn(tableName, columnName) {
    const [rows] = await pool.query(
        `SELECT 1
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = ?
           AND COLUMN_NAME = ?
         LIMIT 1`,
        [tableName, columnName]
    );

    return rows.length > 0;
}

async function ensureOrderTables() {
    if (!(await tableHasColumn('orders', 'order_number'))) {
        await pool.query('ALTER TABLE orders ADD COLUMN order_number VARCHAR(20) DEFAULT NULL AFTER id');

        // Backfill existing orders with specialized numbers based on their order type
        const [orders] = await pool.query('SELECT id, order_type FROM orders ORDER BY id ASC');
        const counters = { delivery: 1, pickup: 1, dine_in: 1 };
        for (const order of orders) {
            const type = order.order_type;
            let prefix = type === 'delivery' ? 'D' : type === 'pickup' ? 'P' : type === 'dine_in' ? 'A' : 'O';
            if (!counters[type]) counters[type] = 1;
            const num = counters[type];
            counters[type] = num >= 999 ? 1 : num + 1;
            const orderNumber = `${prefix}${String(num).padStart(3, '0')}`;
            await pool.query('UPDATE orders SET order_number = ? WHERE id = ?', [orderNumber, order.id]);
        }
    }

    if (!(await tableHasColumn('orders', 'tracking_token'))) {
        await pool.query('ALTER TABLE orders ADD COLUMN tracking_token VARCHAR(64) DEFAULT NULL AFTER status');
    }

    if (!(await tableHasColumn('orders', 'table_number'))) {
        await pool.query('ALTER TABLE orders ADD COLUMN table_number VARCHAR(50) NULL AFTER branch_id');
    } else {
        await pool.query('ALTER TABLE orders MODIFY COLUMN table_number VARCHAR(50) NULL');
    }

    if (!(await tableHasColumn('orders', 'dine_in_time'))) {
        await pool.query('ALTER TABLE orders ADD COLUMN dine_in_time VARCHAR(50) NULL AFTER table_number');
    }

    if (!(await tableHasColumn('orders', 'dine_in_pax'))) {
        await pool.query('ALTER TABLE orders ADD COLUMN dine_in_pax INT NULL AFTER dine_in_time');
    }

    const [trackingIndex] = await pool.query(
        `SELECT 1
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'orders'
           AND INDEX_NAME = 'idx_order_tracking_token'
         LIMIT 1`
    );

    if (trackingIndex.length === 0) {
        await pool.query('CREATE UNIQUE INDEX idx_order_tracking_token ON orders(tracking_token)');
    }

    if (!(await tableHasColumn('orders', 'payment_method'))) {
        await pool.query("ALTER TABLE orders ADD COLUMN payment_method ENUM('gateway', 'qr_code', 'cash') DEFAULT 'cash' AFTER dine_in_pax");
    }

    if (!(await tableHasColumn('orders', 'payment_status'))) {
        await pool.query("ALTER TABLE orders ADD COLUMN payment_status ENUM('pending', 'paid', 'failed', 'pending_verification') DEFAULT 'pending' AFTER payment_method");
    }

    if (!(await tableHasColumn('orders', 'payment_receipt_url'))) {
        await pool.query("ALTER TABLE orders ADD COLUMN payment_receipt_url VARCHAR(255) DEFAULT NULL AFTER payment_status");
    }

    await pool.query(`CREATE TABLE IF NOT EXISTS billplz_attempts (
        id INT PRIMARY KEY AUTO_INCREMENT, order_id INT NOT NULL UNIQUE,
        bill_id VARCHAR(100) UNIQUE, bill_url VARCHAR(500), amount_sen INT NOT NULL,
        state VARCHAR(20) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id)
    )`);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS payment_settings (
            id INT PRIMARY KEY AUTO_INCREMENT,
            qr_code_url VARCHAR(255) DEFAULT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);

    await pool.query(`
        INSERT IGNORE INTO payment_settings (id, qr_code_url) VALUES (1, NULL)
    `);
}

module.exports = pool;
module.exports.ensureDashboardTables = ensureDashboardTables;
module.exports.ensureOrderTables = ensureOrderTables;