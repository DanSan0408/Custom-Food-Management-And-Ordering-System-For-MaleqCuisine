const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const {
    toSqlDate,
    getDailySessionTemplates,
    upsertDailySessionTemplate,
    ensureDailySessionsForDate
} = require('../utils/deliverySessions');

const columnExistsCache = new Map();

async function tableHasColumn(tableName, columnName) {
    const cacheKey = `${tableName}.${columnName}`;
    if (columnExistsCache.has(cacheKey)) {
        return columnExistsCache.get(cacheKey);
    }

    const [rows] = await pool.query(
        `SELECT 1
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = ?
           AND COLUMN_NAME = ?
         LIMIT 1`,
        [tableName, columnName]
    );

    const exists = rows.length > 0;
    columnExistsCache.set(cacheKey, exists);
    return exists;
}

exports.getDashboard = async (req, res) => {
    try {
        // For now, let's just show a list of fellow admins on the dashboard
        const [admins] = await pool.query("SELECT id, email, created_at FROM users WHERE role = 'admin'");
        res.status(200).json({ admins });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.inviteAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        // Check if the email is already registered
        const [existing] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existing.length > 0) {
            return res.status(400).json({ message: "Email already in use!" });
        }

        // Hash the password and insert the new admin
        const hashedPassword = bcrypt.hashSync(password, 8);
        await pool.query('INSERT INTO users (email, password, role) VALUES (?, ?, ?)', [email, hashedPassword, 'admin']);
        
        res.status(201).json({ message: "Admin invited successfully!" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ============ MENU MANAGEMENT ============

exports.getCategories = async (req, res) => {
    try {
        const [categories] = await pool.query(
            'SELECT id, name, description, image_url, display_order, is_active, created_at FROM menu_categories WHERE is_active = 1 ORDER BY display_order, name'
        );
        res.status(200).json({ success: true, categories });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createCategory = async (req, res) => {
    try {
        const { name, description, image_url, display_order } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ success: false, message: 'Category name is required' });
        }

        const normalizedName = name.trim();
        const [existing] = await pool.query('SELECT id FROM menu_categories WHERE name = ?', [normalizedName]);

        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'Category already exists' });
        }

        const parsedDisplayOrder = Number.parseInt(display_order, 10);
        const finalDisplayOrder = Number.isNaN(parsedDisplayOrder) ? 0 : parsedDisplayOrder;

        const [result] = await pool.query(
            'INSERT INTO menu_categories (name, description, image_url, display_order, is_active) VALUES (?, ?, ?, ?, 1)',
            [normalizedName, description || null, image_url || null, finalDisplayOrder]
        );

        res.status(201).json({
            success: true,
            message: 'Category created successfully',
            id: result.insertId,
            category: {
                id: result.insertId,
                name: normalizedName,
                description: description || null,
                image_url: image_url || null,
                display_order: finalDisplayOrder,
                is_active: true
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

function parseBranchId(value, fallback = 1) {
    if (value === undefined || value === null || value === '') {
        return fallback;
    }
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

exports.getMenuItems = async (req, res) => {
    try {
        const hasBranchQuery = req.query.branchId !== undefined && req.query.branchId !== '';
        if (!hasBranchQuery) {
            const [items] = await pool.query('SELECT * FROM menu_items ORDER BY category, name');
            return res.status(200).json({ success: true, items });
        }

        const branchId = parseBranchId(req.query.branchId, 1);
        const [items] = await pool.query(
            `SELECT mi.*,
                    bmo.price_override AS branch_price_override,
                    bmo.cost_override AS branch_cost_override,
                    bmo.is_available AS branch_available_override
             FROM menu_items mi
             LEFT JOIN branch_menu_overrides bmo
               ON bmo.menu_item_id = mi.id AND bmo.branch_id = ?
             ORDER BY mi.category, mi.name`,
            [branchId]
        );

        const mapped = items.map((item) => {
            const basePrice = item.price;
            const baseCostPrice = item.cost_price;
            const baseAvailable = item.available !== undefined ? item.available : item.is_available;
            const hasPriceOverride = item.branch_price_override !== null && item.branch_price_override !== undefined;
            const hasCostOverride = item.branch_cost_override !== null && item.branch_cost_override !== undefined;
            const hasAvailableOverride = item.branch_available_override !== null && item.branch_available_override !== undefined;
            const effectiveAvailable = hasAvailableOverride ? Boolean(item.branch_available_override) : baseAvailable;

            return {
                ...item,
                base_price: basePrice,
                base_cost_price: baseCostPrice,
                base_available: baseAvailable,
                branch_price_override: hasPriceOverride ? Number(item.branch_price_override) : null,
                branch_cost_override: hasCostOverride ? Number(item.branch_cost_override) : null,
                branch_available_override: hasAvailableOverride ? Boolean(item.branch_available_override) : null,
                price: hasPriceOverride ? Number(item.branch_price_override) : basePrice,
                cost_price: hasCostOverride ? Number(item.branch_cost_override) : baseCostPrice,
                available: effectiveAvailable,
                is_available: effectiveAvailable,
                has_branch_override: hasPriceOverride || hasCostOverride || hasAvailableOverride
            };
        });

        res.status(200).json({ success: true, items: mapped, branchId });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.upsertBranchMenuOverride = async (req, res) => {
    try {
        const menuItemId = Number.parseInt(req.params.itemId, 10);
        if (!Number.isInteger(menuItemId) || menuItemId <= 0) {
            return res.status(400).json({ success: false, message: 'Invalid menu item id' });
        }

        const body = req.body || {};
        const branchId = parseBranchId(body.branchId ?? body.branch_id, 0);
        if (!branchId) {
            return res.status(400).json({ success: false, message: 'Valid branchId is required' });
        }

        const [existingItem] = await pool.query('SELECT id FROM menu_items WHERE id = ?', [menuItemId]);
        if (existingItem.length === 0) {
            return res.status(404).json({ success: false, message: 'Menu item not found' });
        }

        let priceOverride = null;
        if (body.price_override !== undefined && body.price_override !== null && body.price_override !== '') {
            const parsed = Number.parseFloat(body.price_override);
            if (!Number.isFinite(parsed) || parsed < 0) {
                return res.status(400).json({ success: false, message: 'price_override must be a non-negative number' });
            }
            priceOverride = Number(parsed.toFixed(2));
        }

        let costOverride = null;
        if (body.cost_override !== undefined && body.cost_override !== null && body.cost_override !== '') {
            const parsed = Number.parseFloat(body.cost_override);
            if (!Number.isFinite(parsed) || parsed < 0) {
                return res.status(400).json({ success: false, message: 'cost_override must be a non-negative number' });
            }
            costOverride = Number(parsed.toFixed(2));
        }

        let isAvailable = null;
        if (body.is_available !== undefined && body.is_available !== null && body.is_available !== '') {
            isAvailable = normalizeAvailability(body.is_available);
        }

        await pool.query(
            `INSERT INTO branch_menu_overrides (branch_id, menu_item_id, price_override, cost_override, is_available)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                price_override = VALUES(price_override),
                cost_override = VALUES(cost_override),
                is_available = VALUES(is_available)`,
            [branchId, menuItemId, priceOverride, costOverride, isAvailable]
        );

        res.status(200).json({
            success: true,
            message: 'Branch menu override saved',
            override: {
                branch_id: branchId,
                menu_item_id: menuItemId,
                price_override: priceOverride,
                cost_override: costOverride,
                is_available: isAvailable
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteBranchMenuOverride = async (req, res) => {
    try {
        const menuItemId = Number.parseInt(req.params.itemId, 10);
        if (!Number.isInteger(menuItemId) || menuItemId <= 0) {
            return res.status(400).json({ success: false, message: 'Invalid menu item id' });
        }

        const branchId = parseBranchId(req.query.branchId ?? req.body?.branchId ?? req.body?.branch_id, 0);
        if (!branchId) {
            return res.status(400).json({ success: false, message: 'Valid branchId is required' });
        }

        await pool.query(
            'DELETE FROM branch_menu_overrides WHERE branch_id = ? AND menu_item_id = ?',
            [branchId, menuItemId]
        );

        res.status(200).json({ success: true, message: 'Branch menu override removed' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

function normalizeAvailability(value) {
    if (typeof value === 'boolean') {
        return value;
    }

    if (typeof value === 'string') {
        return !['false', '0', 'off', 'no', ''].includes(value.toLowerCase());
    }

    if (typeof value === 'number') {
        return value !== 0;
    }

    return true;
}

function resolveImageUrl(req) {
    if (req.file) {
        return `/uploads/${req.file.filename}`;
    }

    return req.body?.image_url || null;
}

exports.createMenuItem = async (req, res) => {
    try {
        const body = req.body || {};
        const { name, description, price, category } = body;

        if (!name || !price) {
            return res.status(400).json({ success: false, message: 'Name and price are required' });
        }

        let costPrice = 0;
        if (body.cost_price !== undefined && body.cost_price !== '' && body.cost_price !== null) {
            costPrice = Number.parseFloat(body.cost_price);
            if (!Number.isFinite(costPrice) || costPrice < 0) {
                return res.status(400).json({ success: false, message: 'cost_price must be a non-negative number' });
            }
            costPrice = Number(costPrice.toFixed(2));
        }

        const imageUrl = resolveImageUrl(req);
        const isAvailable = normalizeAvailability(body.is_available ?? body.available);
        const hasAvailabilityColumn = await tableHasColumn('menu_items', 'is_available');
        const hasCostPriceColumn = await tableHasColumn('menu_items', 'cost_price');

        const columns = ['name', 'description', 'price', 'category', 'image_url'];
        const insertValues = [name, description || null, price, category || null, imageUrl];

        if (hasAvailabilityColumn) {
            columns.push('is_available');
            insertValues.push(isAvailable);
        }
        if (hasCostPriceColumn) {
            columns.push('cost_price');
            insertValues.push(costPrice);
        }

        const insertSql = `INSERT INTO menu_items (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
        const [result] = await pool.query(insertSql, insertValues);

        res.status(201).json({
            success: true,
            message: 'Menu item created successfully',
            id: result.insertId,
            item: {
                id: result.insertId,
                name,
                description,
                price,
                category,
                image_url: imageUrl,
                is_available: hasAvailabilityColumn ? isAvailable : undefined,
                cost_price: hasCostPriceColumn ? costPrice : undefined
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateMenuItem = async (req, res) => {
    try {
        const { itemId } = req.params;
        const body = req.body || {};
        const [existingRows] = await pool.query('SELECT * FROM menu_items WHERE id = ?', [itemId]);

        if (existingRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Menu item not found' });
        }

        const existingItem = existingRows[0];
        const name = body.name ?? existingItem.name;
        const description = body.description ?? existingItem.description;
        const price = body.price ?? existingItem.price;
        const category = body.category ?? existingItem.category;
        const imageUrl = resolveImageUrl(req) ?? existingItem.image_url;
        const isAvailable = body.is_available === undefined && body.available === undefined
            ? existingItem.is_available
            : normalizeAvailability(body.is_available ?? body.available);

        let costPrice = existingItem.cost_price ?? 0;
        if (body.cost_price !== undefined && body.cost_price !== '' && body.cost_price !== null) {
            const parsedCost = Number.parseFloat(body.cost_price);
            if (!Number.isFinite(parsedCost) || parsedCost < 0) {
                return res.status(400).json({ success: false, message: 'cost_price must be a non-negative number' });
            }
            costPrice = Number(parsedCost.toFixed(2));
        }

        const hasAvailabilityColumn = await tableHasColumn('menu_items', 'is_available');
        const hasCostPriceColumn = await tableHasColumn('menu_items', 'cost_price');

        const setClauses = ['name = ?', 'description = ?', 'price = ?', 'category = ?', 'image_url = ?'];
        const updateValues = [name, description || null, price, category || null, imageUrl];

        if (hasAvailabilityColumn) {
            setClauses.push('is_available = ?');
            updateValues.push(isAvailable);
        }
        if (hasCostPriceColumn) {
            setClauses.push('cost_price = ?');
            updateValues.push(costPrice);
        }
        updateValues.push(itemId);

        const updateSql = `UPDATE menu_items SET ${setClauses.join(', ')} WHERE id = ?`;
        const [result] = await pool.query(updateSql, updateValues);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Menu item not found' });
        }

        res.status(200).json({ success: true, message: 'Menu item updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteMenuItem = async (req, res) => {
    try {
        const { itemId } = req.params;

        const [result] = await pool.query('DELETE FROM menu_items WHERE id = ?', [itemId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Menu item not found' });
        }

        res.status(200).json({ success: true, message: 'Menu item deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============ BRANCH/RESTAURANT MANAGEMENT ============

exports.getBranches = async (req, res) => {
    try {
        const [branches] = await pool.query('SELECT * FROM branches ORDER BY name');
        res.status(200).json({ success: true, branches });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createBranch = async (req, res) => {
    try {
        const { name, address, latitude, longitude, phone } = req.body;

        if (!name || !address) {
            return res.status(400).json({ success: false, message: 'Name and address are required' });
        }

        const [result] = await pool.query(
            'INSERT INTO branches (name, address, latitude, longitude, phone, is_active) VALUES (?, ?, ?, ?, ?, TRUE)',
            [name, address, latitude || null, longitude || null, phone || null]
        );

        res.status(201).json({
            success: true,
            message: 'Branch created successfully',
            id: result.insertId,
            branch: { id: result.insertId, name, address, latitude, longitude, phone, is_active: true }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateBranch = async (req, res) => {
    try {
        const { branchId } = req.params;
        const { name, address, latitude, longitude, phone, is_active } = req.body;

        const [result] = await pool.query(
            'UPDATE branches SET name = ?, address = ?, latitude = ?, longitude = ?, phone = ?, is_active = ? WHERE id = ?',
            [name, address, latitude, longitude, phone, is_active, branchId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Branch not found' });
        }

        res.status(200).json({ success: true, message: 'Branch updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteBranch = async (req, res) => {
    try {
        const { branchId } = req.params;

        const [result] = await pool.query('DELETE FROM branches WHERE id = ?', [branchId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Branch not found' });
        }

        res.status(200).json({ success: true, message: 'Branch deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============ DELIVERY SESSION MANAGEMENT ============

exports.getDeliverySessions = async (req, res) => {
    try {
        const branchId = parseBranchId(req.query.branchId, 1);
        await ensureDailySessionsForDate(pool, toSqlDate(), branchId);
        const hasBranchCol = await tableHasColumn('delivery_sessions', 'branch_id');
        const [sessions] = hasBranchCol
            ? await pool.query(
                'SELECT * FROM delivery_sessions WHERE branch_id = ? ORDER BY date DESC, session_type',
                [branchId]
            )
            : await pool.query(
                'SELECT * FROM delivery_sessions ORDER BY date DESC, session_type'
            );
        res.status(200).json({ success: true, sessions, branchId });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createDeliverySession = async (req, res) => {
    try {
        const { session_type, start_time, end_time, max_orders, date } = req.body;
        const branchId = parseBranchId(req.body.branch_id ?? req.body.branchId, 1);

        if (!session_type || !start_time || !end_time || !max_orders || !date) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }

        const hasBranchCol = await tableHasColumn('delivery_sessions', 'branch_id');
        const [result] = hasBranchCol
            ? await pool.query(
                'INSERT INTO delivery_sessions (branch_id, session_type, start_time, end_time, max_orders, current_orders, date, is_active) VALUES (?, ?, ?, ?, ?, 0, ?, TRUE)',
                [branchId, session_type, start_time, end_time, max_orders, date]
            )
            : await pool.query(
                'INSERT INTO delivery_sessions (session_type, start_time, end_time, max_orders, current_orders, date, is_active) VALUES (?, ?, ?, ?, 0, ?, TRUE)',
                [session_type, start_time, end_time, max_orders, date]
            );

        res.status(201).json({
            success: true,
            message: 'Delivery session created successfully',
            id: result.insertId
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateDeliverySession = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { session_type, start_time, end_time, max_orders, current_orders, is_active } = req.body;

        const [result] = await pool.query(
            'UPDATE delivery_sessions SET session_type = ?, start_time = ?, end_time = ?, max_orders = ?, current_orders = ?, is_active = ? WHERE id = ?',
            [session_type, start_time, end_time, max_orders, current_orders, is_active, sessionId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Session not found' });
        }

        res.status(200).json({ success: true, message: 'Session updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.toggleSessionStatus = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const { is_active } = req.body;

        const [result] = await pool.query(
            'UPDATE delivery_sessions SET is_active = ? WHERE id = ?',
            [is_active, sessionId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Session not found' });
        }

        res.status(200).json({
            success: true,
            message: `Session ${is_active ? 'opened' : 'closed'} successfully`
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.resetSessionCapacity = async (req, res) => {
    try {
        const { sessionId } = req.params;

        const [result] = await pool.query(
            'UPDATE delivery_sessions SET current_orders = 0 WHERE id = ?',
            [sessionId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Session not found' });
        }

        res.status(200).json({ success: true, message: 'Session capacity reset successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getDailySessionTemplates = async (req, res) => {
    try {
        const branchId = parseBranchId(req.query.branchId, 1);
        const templates = await getDailySessionTemplates(pool, branchId);
        res.status(200).json({ success: true, templates, branchId });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateDailySessionTemplate = async (req, res) => {
    try {
        const { sessionType } = req.params;
        const { start_time, end_time, max_orders } = req.body;
        const branchId = parseBranchId(req.body.branch_id ?? req.body.branchId ?? req.query.branchId, 1);

        if (!['morning', 'evening'].includes(sessionType)) {
            return res.status(400).json({ success: false, message: 'Invalid session type' });
        }

        if (!start_time || !end_time || !max_orders) {
            return res.status(400).json({ success: false, message: 'start_time, end_time and max_orders are required' });
        }

        await upsertDailySessionTemplate(pool, sessionType, {
            start_time,
            end_time,
            max_orders
        }, branchId);

        await ensureDailySessionsForDate(pool, toSqlDate(), branchId);

        res.status(200).json({ success: true, message: 'Daily session template updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.ensureTodaySessions = async (req, res) => {
    try {
        const branchId = parseBranchId(req.body?.branch_id ?? req.body?.branchId ?? req.query.branchId, 1);
        await ensureDailySessionsForDate(pool, toSqlDate(), branchId);
        res.status(200).json({ success: true, message: 'Daily sessions ensured for today', branchId });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// ============ POS TABLE FLOOR MANAGEMENT ============

const POS_TABLE_ID_REGEX = /^[A-Za-z0-9_-]{1,20}$/;
const POS_TABLE_STATUSES = new Set(['available', 'occupied', 'reserved', 'cleaning']);
const POS_TABLE_SHAPES = new Set(['rect', 'round', 'booth']);

function clampPct(value, fallback, min = 0, max = 100) {
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Number(Math.min(max, Math.max(min, parsed)).toFixed(2));
}

exports.getPosTables = async (req, res) => {
    try {
        const branchId = parseBranchId(req.query.branchId, 1);
        const [tables] = await pool.query(
            'SELECT * FROM pos_tables WHERE branch_id = ? ORDER BY display_order ASC, id ASC',
            [branchId]
        );
        const [elements] = await pool.query(
            'SELECT * FROM pos_floor_elements WHERE branch_id = ? ORDER BY id ASC',
            [branchId]
        );
        const [activeOrders] = await pool.query(
            `SELECT id, order_number, table_number, customer_name, customer_phone, dine_in_pax,
                    status, payment_status, payment_method, subtotal,
                    COALESCE(discount_amount, 0) AS discount_amount, discount_label, total, created_at
             FROM orders
             WHERE order_type = 'dine_in'
               AND table_number IS NOT NULL
               AND status NOT IN ('completed', 'cancelled')
             ORDER BY created_at DESC`
        );

        const itemsByOrderId = new Map();
        if (activeOrders.length > 0) {
            const orderIds = activeOrders.map((o) => o.id);
            const [items] = await pool.query(
                `SELECT oi.id, oi.order_id, oi.menu_item_id, oi.quantity, oi.price, oi.remarks,
                        mi.name, mi.category, mi.image_url
                 FROM order_items oi
                 JOIN menu_items mi ON oi.menu_item_id = mi.id
                 WHERE oi.order_id IN (?)`,
                [orderIds]
            );
            for (const item of items) {
                if (!itemsByOrderId.has(item.order_id)) {
                    itemsByOrderId.set(item.order_id, []);
                }
                itemsByOrderId.get(item.order_id).push(item);
            }
        }

        const activeOrderByTable = new Map();
        for (const order of activeOrders) {
            if (!activeOrderByTable.has(order.table_number)) {
                activeOrderByTable.set(order.table_number, {
                    ...order,
                    items: itemsByOrderId.get(order.id) || []
                });
            }
        }

        const enriched = tables.map((table) => {
            const activeOrder = activeOrderByTable.get(table.id) || null;
            return {
                ...table,
                activeOrder,
                effectiveStatus: activeOrder ? 'occupied' : table.status
            };
        });

        res.status(200).json({ success: true, tables: enriched, elements, branchId });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.upsertPosTable = async (req, res) => {
    try {
        const body = req.body || {};
        const id = String(req.params.tableId || body.id || '').trim();
        if (!POS_TABLE_ID_REGEX.test(id)) {
            return res.status(400).json({ success: false, message: 'Table id must be 1-20 alphanumeric, underscore, or hyphen characters' });
        }

        const branchId = parseBranchId(body.branch_id ?? body.branchId, 1);
        const zone = body.zone === undefined ? 'Main Dining' : String(body.zone).trim();
        if (!zone || zone.length > 60) {
            return res.status(400).json({ success: false, message: 'zone must be 1-60 characters' });
        }

        const capacity = body.capacity === undefined ? 4 : Number.parseInt(body.capacity, 10);
        if (!Number.isInteger(capacity) || capacity < 1 || capacity > 40) {
            return res.status(400).json({ success: false, message: 'capacity must be an integer between 1 and 40' });
        }

        const status = body.status === undefined ? 'available' : String(body.status).trim();
        if (!POS_TABLE_STATUSES.has(status)) {
            return res.status(400).json({ success: false, message: 'Invalid table status' });
        }

        let reservedNote = null;
        if (body.reserved_note !== undefined && body.reserved_note !== null && String(body.reserved_note).trim() !== '') {
            reservedNote = String(body.reserved_note).trim();
            if (reservedNote.length > 120) {
                return res.status(400).json({ success: false, message: 'reserved_note cannot exceed 120 characters' });
            }
        }

        const displayOrder = body.display_order === undefined ? 0 : Number.parseInt(body.display_order, 10);
        const safeDisplayOrder = Number.isInteger(displayOrder) ? displayOrder : 0;
        const posX = clampPct(body.pos_x, 10, 0, 95);
        const posY = clampPct(body.pos_y, 10, 0, 95);
        const widthPct = clampPct(body.width_pct, 12, 4, 60);
        const heightPct = clampPct(body.height_pct, 14, 4, 60);
        const rawShape = body.shape === undefined ? 'rect' : String(body.shape).trim();
        const shape = POS_TABLE_SHAPES.has(rawShape) ? rawShape : 'rect';
        const rotationParsed = Number.parseInt(body.rotation, 10);
        const rotation = Number.isInteger(rotationParsed) ? rotationParsed : 0;

        await pool.query(
            `INSERT INTO pos_tables (id, branch_id, zone, capacity, status, reserved_note, display_order, pos_x, pos_y, width_pct, height_pct, shape, rotation)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                branch_id = VALUES(branch_id),
                zone = VALUES(zone),
                capacity = VALUES(capacity),
                status = VALUES(status),
                reserved_note = VALUES(reserved_note),
                display_order = VALUES(display_order),
                pos_x = VALUES(pos_x),
                pos_y = VALUES(pos_y),
                width_pct = VALUES(width_pct),
                height_pct = VALUES(height_pct),
                shape = VALUES(shape),
                rotation = VALUES(rotation)`,
            [id, branchId, zone, capacity, status, reservedNote, safeDisplayOrder, posX, posY, widthPct, heightPct, shape, rotation]
        );

        const [rows] = await pool.query('SELECT * FROM pos_tables WHERE id = ?', [id]);
        const statusCode = req.params.tableId ? 200 : 201;
        res.status(statusCode).json({ success: true, table: rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.saveFloorLayout = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const body = req.body || {};
        const branchId = parseBranchId(body.branchId ?? body.branch_id, 1);
        const zoneFilter = body.zone ? String(body.zone).trim() : null;
        const tables = Array.isArray(body.tables) ? body.tables : [];
        const elements = Array.isArray(body.elements) ? body.elements : [];

        await connection.beginTransaction();

        for (const t of tables) {
            if (!t || !POS_TABLE_ID_REGEX.test(String(t.id || '').trim())) continue;
            const tableId = String(t.id).trim();
            const posX = clampPct(t.pos_x, 10, 0, 95);
            const posY = clampPct(t.pos_y, 10, 0, 95);
            const widthPct = clampPct(t.width_pct, 12, 4, 60);
            const heightPct = clampPct(t.height_pct, 14, 4, 60);
            const shape = POS_TABLE_SHAPES.has(String(t.shape || 'rect')) ? String(t.shape || 'rect') : 'rect';
            const rotation = Number.isInteger(Number.parseInt(t.rotation, 10)) ? Number.parseInt(t.rotation, 10) : 0;
            const zone = t.zone ? String(t.zone).trim().slice(0, 60) : zoneFilter;

            if (zone) {
                await connection.query(
                    `UPDATE pos_tables
                     SET pos_x = ?, pos_y = ?, width_pct = ?, height_pct = ?, shape = ?, rotation = ?, zone = ?
                     WHERE id = ? AND branch_id = ?`,
                    [posX, posY, widthPct, heightPct, shape, rotation, zone, tableId, branchId]
                );
            } else {
                await connection.query(
                    `UPDATE pos_tables
                     SET pos_x = ?, pos_y = ?, width_pct = ?, height_pct = ?, shape = ?, rotation = ?
                     WHERE id = ? AND branch_id = ?`,
                    [posX, posY, widthPct, heightPct, shape, rotation, tableId, branchId]
                );
            }
        }

        if (zoneFilter) {
            await connection.query(
                'DELETE FROM pos_floor_elements WHERE branch_id = ? AND zone = ?',
                [branchId, zoneFilter]
            );
        } else {
            await connection.query(
                'DELETE FROM pos_floor_elements WHERE branch_id = ?',
                [branchId]
            );
        }

        if (elements.length > 0) {
            const values = elements.map((el) => [
                branchId,
                String(el.zone || zoneFilter || 'Main Dining').trim().slice(0, 60),
                String(el.element_type || 'counter').trim().slice(0, 24),
                String(el.label || '').trim().slice(0, 80),
                clampPct(el.pos_x, 10, 0, 95),
                clampPct(el.pos_y, 10, 0, 95),
                clampPct(el.width_pct, 18, 2, 100),
                clampPct(el.height_pct, 10, 2, 100),
                Number.isInteger(Number.parseInt(el.rotation, 10)) ? Number.parseInt(el.rotation, 10) : 0
            ]);
            await connection.query(
                `INSERT INTO pos_floor_elements
                 (branch_id, zone, element_type, label, pos_x, pos_y, width_pct, height_pct, rotation)
                 VALUES ?`,
                [values]
            );
        }

        await connection.commit();

        const [savedTables] = await pool.query(
            'SELECT * FROM pos_tables WHERE branch_id = ? ORDER BY display_order ASC, id ASC',
            [branchId]
        );
        const [savedElements] = await pool.query(
            'SELECT * FROM pos_floor_elements WHERE branch_id = ? ORDER BY id ASC',
            [branchId]
        );

        res.status(200).json({
            success: true,
            message: 'Floor layout saved',
            tables: savedTables,
            elements: savedElements
        });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

exports.deletePosTable = async (req, res) => {
    try {
        const { tableId } = req.params;
        const [result] = await pool.query('DELETE FROM pos_tables WHERE id = ?', [tableId]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Table not found' });
        }
        res.status(200).json({ success: true, message: 'Table deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};