const mysql = require('mysql2/promise');
const { DEFAULT_GROUPS } = require('./permissions');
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

    await pool.query(`
        CREATE TABLE IF NOT EXISTS pos_tables (
            id VARCHAR(20) PRIMARY KEY,
            zone VARCHAR(60) NOT NULL DEFAULT 'Main Dining',
            capacity INT NOT NULL DEFAULT 4,
            status ENUM('available', 'occupied', 'reserved', 'cleaning') NOT NULL DEFAULT 'available',
            reserved_note VARCHAR(120) DEFAULT NULL,
            display_order INT NOT NULL DEFAULT 0,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);

    const [tableCountRows] = await pool.query('SELECT COUNT(*) AS cnt FROM pos_tables');
    if (Number(tableCountRows[0]?.cnt || 0) === 0) {
        const defaultTables = [
            ['T-01', 'Main Dining', 2, 'available', 1],
            ['T-02', 'Main Dining', 4, 'available', 2],
            ['T-03', 'Main Dining', 4, 'available', 3],
            ['T-04', 'Main Dining', 6, 'available', 4],
            ['T-05', 'Main Dining', 2, 'available', 5],
            ['T-06', 'Main Dining', 2, 'available', 6],
            ['T-07', 'VIP Room', 8, 'available', 7],
            ['T-08', 'VIP Room', 8, 'available', 8],
            ['T-09', 'Patio', 4, 'available', 9],
            ['T-10', 'Patio', 4, 'available', 10],
            ['T-11', 'Patio', 2, 'available', 11],
            ['T-12', 'Patio', 6, 'available', 12]
        ];
        await pool.query(
            'INSERT INTO pos_tables (id, zone, capacity, status, display_order) VALUES ?',
            [defaultTables]
        );
    }

    // ============ IAM & GRANULAR RBAC MIGRATIONS ============
    const [userColumns] = await pool.query('SHOW COLUMNS FROM users');
    const userColumnMap = new Map(userColumns.map((col) => [col.Field, col]));

    if (!userColumnMap.has('full_name')) {
        await pool.query('ALTER TABLE users ADD COLUMN full_name VARCHAR(120) DEFAULT NULL');
    }

    if (!userColumnMap.has('is_active')) {
        await pool.query('ALTER TABLE users ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE');
    }

    const roleCol = userColumnMap.get('role');
    if (roleCol && typeof roleCol.Type === 'string' && roleCol.Type.toLowerCase().startsWith('enum(') && !roleCol.Type.toLowerCase().includes("'staff'")) {
        await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('customer', 'staff', 'admin', 'superadmin') NOT NULL DEFAULT 'customer'");
    }

    await pool.query(`
        CREATE TABLE IF NOT EXISTS iam_groups (
            id INT PRIMARY KEY AUTO_INCREMENT,
            name VARCHAR(80) NOT NULL UNIQUE,
            description VARCHAR(255) DEFAULT '',
            permissions_json JSON NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS iam_user_groups (
            user_id INT NOT NULL,
            group_id INT NOT NULL,
            PRIMARY KEY (user_id, group_id),
            CONSTRAINT fk_iam_ug_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            CONSTRAINT fk_iam_ug_group FOREIGN KEY (group_id) REFERENCES iam_groups(id) ON DELETE CASCADE
        )
    `);

    const [groupCountRows] = await pool.query('SELECT COUNT(*) AS cnt FROM iam_groups');
    if (Number(groupCountRows[0]?.cnt || 0) === 0) {
        const seedValues = DEFAULT_GROUPS.map((g) => [g.name, g.description, JSON.stringify(g.permissions)]);
        await pool.query(
            'INSERT INTO iam_groups (name, description, permissions_json) VALUES ?',
            [seedValues]
        );
    }

    // ============ MULTI-BRANCH & FLOOR PLAN MIGRATIONS ============
    const [posTableColumns] = await pool.query('SHOW COLUMNS FROM pos_tables');
    const posTableColNames = new Set(posTableColumns.map((col) => col.Field));
    for (const [name, definition] of Object.entries({
        branch_id: 'INT NOT NULL DEFAULT 1',
        pos_x: 'DECIMAL(5,2) NOT NULL DEFAULT 10.00',
        pos_y: 'DECIMAL(5,2) NOT NULL DEFAULT 10.00',
        width_pct: 'DECIMAL(5,2) NOT NULL DEFAULT 12.00',
        height_pct: 'DECIMAL(5,2) NOT NULL DEFAULT 14.00',
        shape: "VARCHAR(16) NOT NULL DEFAULT 'rect'",
        rotation: 'INT NOT NULL DEFAULT 0'
    })) {
        if (!posTableColNames.has(name)) {
            await pool.query(`ALTER TABLE pos_tables ADD COLUMN ${name} ${definition}`);
        }
    }

    const [existingPosTables] = await pool.query('SELECT id, pos_x, pos_y FROM pos_tables ORDER BY display_order ASC, id ASC');
    if (
        existingPosTables.length > 0 &&
        existingPosTables.every((t) => Number(t.pos_x) === 10 && Number(t.pos_y) === 10)
    ) {
        for (let idx = 0; idx < existingPosTables.length; idx += 1) {
            const x = 6 + (idx % 4) * 23;
            const y = 12 + Math.floor(idx / 4) * 26;
            await pool.query('UPDATE pos_tables SET pos_x = ?, pos_y = ? WHERE id = ?', [x, y, existingPosTables[idx].id]);
        }
    }

    await pool.query(`
        CREATE TABLE IF NOT EXISTS pos_floor_elements (
            id INT PRIMARY KEY AUTO_INCREMENT,
            branch_id INT NOT NULL DEFAULT 1,
            zone VARCHAR(60) NOT NULL DEFAULT 'Main Dining',
            element_type VARCHAR(24) NOT NULL DEFAULT 'counter',
            label VARCHAR(80) NOT NULL DEFAULT '',
            pos_x DECIMAL(5,2) NOT NULL DEFAULT 10.00,
            pos_y DECIMAL(5,2) NOT NULL DEFAULT 10.00,
            width_pct DECIMAL(5,2) NOT NULL DEFAULT 18.00,
            height_pct DECIMAL(5,2) NOT NULL DEFAULT 10.00,
            rotation INT NOT NULL DEFAULT 0,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS branch_menu_overrides (
            branch_id INT NOT NULL,
            menu_item_id INT NOT NULL,
            price_override DECIMAL(10,2) DEFAULT NULL,
            cost_override DECIMAL(10,2) DEFAULT NULL,
            is_available BOOLEAN DEFAULT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (branch_id, menu_item_id),
            CONSTRAINT fk_branch_menu_override_item
                FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
                ON DELETE CASCADE
        )
    `);

    for (const tableName of ['delivery_sessions', 'daily_session_templates']) {
        try {
            const [cols] = await pool.query(`SHOW COLUMNS FROM ${tableName}`);
            const colNames = new Set(cols.map((col) => col.Field));
            if (!colNames.has('branch_id')) {
                await pool.query(`ALTER TABLE ${tableName} ADD COLUMN branch_id INT NOT NULL DEFAULT 1`);
            }
        } catch (err) {
            if (err.code !== 'ER_NO_SUCH_TABLE') {
                throw err;
            }
        }
    }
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

    if (!(await tableHasColumn('menu_items', 'cost_price'))) {
        await pool.query('ALTER TABLE menu_items ADD COLUMN cost_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
    }

    if (!(await tableHasColumn('orders', 'discount_amount'))) {
        await pool.query('ALTER TABLE orders ADD COLUMN discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
    }

    if (!(await tableHasColumn('orders', 'discount_label'))) {
        await pool.query('ALTER TABLE orders ADD COLUMN discount_label VARCHAR(80) DEFAULT NULL');
    }

    if (!(await tableHasColumn('order_items', 'unit_cost'))) {
        await pool.query('ALTER TABLE order_items ADD COLUMN unit_cost DECIMAL(10, 2) NOT NULL DEFAULT 0.00');
    }

    await pool.query(`
        CREATE TABLE IF NOT EXISTS operating_expenses (
            id INT PRIMARY KEY AUTO_INCREMENT,
            category ENUM('ingredients', 'labor', 'rent_utilities', 'packaging', 'marketing', 'other') NOT NULL DEFAULT 'other',
            title VARCHAR(140) NOT NULL,
            amount DECIMAL(10, 2) NOT NULL,
            expense_date DATE NOT NULL,
            branch_id INT DEFAULT NULL,
            notes VARCHAR(255) DEFAULT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_expense_date (expense_date)
        )
    `);
}

module.exports = pool;
module.exports.ensureDashboardTables = ensureDashboardTables;
module.exports.ensureOrderTables = ensureOrderTables;