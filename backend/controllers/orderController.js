const crypto = require('crypto');
const pool = require('../config/db');
const { toSqlDate, ensureDailySessionsForDate } = require('../utils/deliverySessions');

const columnExistsCache = new Map();

const ORDER_STATUS_ORDER = ['pending', 'preparing', 'ready', 'completed'];

function normalizeOrderType(orderType) {
    if (!orderType) {
        return orderType;
    }

    const normalized = String(orderType).trim().toLowerCase().replace(/[-\s]+/g, '_');

    if (normalized === 'dine_in' || normalized === 'pickup' || normalized === 'delivery') {
        return normalized;
    }

    return normalized;
}

function getReadyStatusLabel(orderType) {
    if (orderType === 'delivery') {
        return 'On the way';
    }

    if (orderType === 'pickup') {
        return 'Ready to be picked up';
    }

    return 'Ready for dine in';
}

function getCompletionLabel(orderType) {
    if (orderType === 'delivery') {
        return 'Delivered';
    }
    if (orderType === 'pickup') {
        return 'Order picked up';
    }

    return 'Order served';
}

function normalizeOrderStatus(status) {
    if (!status) {
        return 'pending';
    }

    const normalized = String(status).trim().toLowerCase().replace(/[-\s]+/g, '_');

    if (['new', 'ordered', 'received', 'pending'].includes(normalized)) {
        return 'pending';
    }

    if (['confirmed', 'preparing'].includes(normalized)) {
        return 'preparing';
    }

    if (['ready', 'on_the_way'].includes(normalized)) {
        return 'ready';
    }

    if (['finished', 'served', 'delivered', 'picked_up', 'completed'].includes(normalized)) {
        return 'completed';
    }

    return normalized;
}

function getStatusLabel(orderType, status) {
    if (status === 'pending') {
        return 'Ordered';
    }

    if (status === 'preparing') {
        return 'Preparing';
    }

    if (status === 'ready') {
        return getReadyStatusLabel(orderType);
    }

    if (status === 'completed') {
        return getCompletionLabel(orderType);
    }

    return status;
}

function getAdminActionLabel(orderType, status) {
    if (status === 'pending') {
        return 'Ordered';
    }

    if (status === 'preparing') {
        if (orderType === 'delivery') {
            return 'Preparing';
        }

        if (orderType === 'pickup') {
            return 'Preparing';
        }

        return 'Preparing';
    }

    if (status === 'ready' && orderType === 'dine_in') {
        return 'Ready for dine in';
    }

    return null;
}

function getCustomerActionLabel(orderType, status) {
    if (status !== 'ready') {
        return null;
    }

    if (orderType === 'pickup') {
        return 'Order picked up';
    }

    if (orderType === 'delivery') {
        return 'Order received';
    }

    return null;
}

function decorateOrder(order, items = []) {
    const normalizedStatus = normalizeOrderStatus(order.status);
    const normalizedOrderType = normalizeOrderType(order.order_type);
    const statusIndex = ORDER_STATUS_ORDER.indexOf(normalizedStatus);
    const currentStep = statusIndex === -1 ? 0 : statusIndex;
    const pendingLabel = getStatusLabel(normalizedOrderType, 'pending');
    const preparingLabel = getStatusLabel(normalizedOrderType, 'preparing');
    const readyLabel = getStatusLabel(normalizedOrderType, 'ready');
    const completedLabel = getStatusLabel(normalizedOrderType, 'completed');

    let fallbackOrderNumber = order.order_number;
    if (!fallbackOrderNumber) {
        let prefix = 'O';
        if (normalizedOrderType === 'delivery') prefix = 'D';
        else if (normalizedOrderType === 'pickup') prefix = 'P';
        else if (normalizedOrderType === 'dine_in') prefix = 'A';
        const num = ((order.id - 1) % 999) + 1;
        fallbackOrderNumber = `${prefix}${String(num).padStart(3, '0')}`;
    }

    return {
        ...order,
        order_number: fallbackOrderNumber,
        displayOrderNumber: fallbackOrderNumber,
        order_type: normalizedOrderType,
        status: normalizedStatus,
        items,
        statusLabel: getStatusLabel(normalizedOrderType, normalizedStatus),
        readyLabel: getReadyStatusLabel(normalizedOrderType),
        completionLabel: getCompletionLabel(normalizedOrderType),
        adminActionLabel: getAdminActionLabel(normalizedOrderType, normalizedStatus),
        customerActionLabel: getCustomerActionLabel(normalizedOrderType, normalizedStatus),
        canCustomerConfirm: ['pickup', 'delivery'].includes(normalizedOrderType) && normalizedStatus === 'ready',
        canAdminComplete: normalizedOrderType === 'dine_in' && normalizedStatus === 'ready',
        currentStep,
        statusTimeline: ORDER_STATUS_ORDER.map((step, index) => ({
            key: step,
            label:
                step === 'pending'
                    ? pendingLabel
                    : step === 'preparing'
                        ? preparingLabel
                        : step === 'ready'
                            ? readyLabel
                            : completedLabel,
            active: index <= currentStep,
            completed: index < currentStep,
            current: index === currentStep
        }))
    };
}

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

async function loadOrdersWithItems(rows) {
    return Promise.all(
        rows.map(async (order) => {
            const [items] = await pool.query(
                `SELECT oi.id, oi.quantity, oi.price, oi.remarks, mi.name, mi.description, mi.image_url
                 FROM order_items oi
                 JOIN menu_items mi ON oi.menu_item_id = mi.id
                 WHERE oi.order_id = ?`,
                [order.id]
            );

            return decorateOrder(order, items);
        })
    );
}

function normalizePhoneValue(value) {
    return String(value || '').replace(/[^0-9]/g, '');
}

function computeOrderFinancials({ items, discountAmount = 0, isAdmin = false }) {
    const safeItems = Array.isArray(items) ? items : [];
    const subtotal = Number(
        safeItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0).toFixed(2)
    );
    const totalCogs = Number(
        safeItems.reduce((sum, item) => sum + Number(item.unit_cost || 0) * Number(item.quantity || 0), 0).toFixed(2)
    );

    let appliedDiscount = 0;
    if (isAdmin && discountAmount !== undefined && discountAmount !== null && discountAmount !== '') {
        const parsed = Number(discountAmount);
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > subtotal) {
            throw new Error('Invalid discount amount');
        }
        appliedDiscount = Number(parsed.toFixed(2));
    }

    const total = Number(Math.max(0, subtotal - appliedDiscount).toFixed(2));
    return { subtotal, appliedDiscount, total, totalCogs };
}

exports.computeOrderFinancials = computeOrderFinancials;

// Get all menu items
exports.getMenuItems = async (req, res) => {
    try {
        const hasIsAvailable = await tableHasColumn('menu_items', 'is_available');
        const query = hasIsAvailable
            ? `SELECT mi.*
               FROM menu_items mi
               LEFT JOIN menu_categories mc ON mc.name = mi.category
               WHERE mi.is_available = TRUE
               ORDER BY COALESCE(mc.display_order, 9999), COALESCE(mi.category, ''), mi.name`
            : `SELECT mi.*
               FROM menu_items mi
               LEFT JOIN menu_categories mc ON mc.name = mi.category
               ORDER BY COALESCE(mc.display_order, 9999), COALESCE(mi.category, ''), mi.name`;

        const [items] = await pool.query(query);
        res.status(200).json({ success: true, items });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getCategories = async (req, res) => {
    try {
        const [categories] = await pool.query(
            'SELECT id, name, description, image_url, display_order FROM menu_categories WHERE is_active = 1 ORDER BY display_order, name'
        );
        res.status(200).json({ success: true, categories });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get delivery sessions
exports.getDeliverySessions = async (req, res) => {
    try {
        const today = toSqlDate();
        await ensureDailySessionsForDate(pool, today);
        const [sessions] = await pool.query(
            'SELECT * FROM delivery_sessions WHERE date >= ? AND is_active = TRUE ORDER BY date, session_type',
            [today]
        );
        res.status(200).json({ success: true, sessions });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get branches
exports.getBranches = async (req, res) => {
    try {
        const [branches] = await pool.query('SELECT * FROM branches WHERE is_active = TRUE');
        res.status(200).json({ success: true, branches });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Check delivery session availability
exports.checkSessionAvailability = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const [sessions] = await pool.query(
            'SELECT id, session_type, max_orders, current_orders FROM delivery_sessions WHERE id = ?',
            [sessionId]
        );

        if (sessions.length === 0) {
            return res.status(404).json({ success: false, message: 'Session not found' });
        }

        const session = sessions[0];
        const isAvailable = session.current_orders < session.max_orders;
        
        res.status(200).json({
            success: true,
            isAvailable,
            spotsRemaining: session.max_orders - session.current_orders,
            session
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Create order
exports.createOrder = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const {
            orderType,
            customerName,
            customerPhone,
            customerEmail,
            items, // array of { menu_item_id, quantity }
            deliverySessionId,
            deliveryAddress,
            branchId,
            tableNumber,
            dineInTime,
            dineInPax,
            paymentMethod
        } = req.body;

        const userId = req.userId || null;

        // Validation
        if (!orderType || !customerName || !customerPhone || !items || items.length === 0) {
            throw new Error('Missing required fields');
        }

        if (!['delivery', 'pickup', 'dine_in'].includes(orderType)) {
            throw new Error('Invalid order type');
        }

        if (orderType === 'delivery' && (!deliverySessionId || !deliveryAddress)) {
            throw new Error('Delivery session and address required for delivery orders');
        }

        if (orderType === 'pickup' && !branchId) {
            throw new Error('Branch ID required for pickup orders');
        }

        if (orderType === 'dine_in' && (!dineInTime || !dineInPax)) {
            throw new Error('Booking time and number of guests (pax) are required for dine-in orders');
        }

        if (!Array.isArray(items) || items.length > 50 || items.some(item => !Number.isSafeInteger(Number(item.menu_item_id)) || Number(item.menu_item_id) <= 0 || !Number.isSafeInteger(Number(item.quantity)) || Number(item.quantity) < 1 || Number(item.quantity) > 100 || (item.remarks && (typeof item.remarks !== 'string' || item.remarks.length > 255)))) {
            throw new Error('Invalid order items');
        }
        if (typeof customerName !== 'string' || customerName.trim().length > 100 || typeof customerPhone !== 'string' || customerPhone.trim().length > 20 || (paymentMethod && !['gateway', 'qr_code', 'cash'].includes(paymentMethod))) throw new Error('Invalid customer details or payment method');

        // Check delivery session availability if delivery
        if (orderType === 'delivery') {
            const [result] = await connection.query(
                'UPDATE delivery_sessions SET current_orders = current_orders + 1 WHERE id = ? AND is_active = TRUE AND date >= CURDATE() AND current_orders < max_orders',
                [deliverySessionId]
            );
            if (result.affectedRows !== 1) throw new Error('Delivery session is unavailable or full');
        }

        // Calculate totals
        const isAdmin = req.userRole === 'admin' || req.userRole === 'superadmin';
        const orderItemsData = [];
        const hasIsAvailable = await tableHasColumn('menu_items', 'is_available');
        const hasCostPriceColumn = await tableHasColumn('menu_items', 'cost_price');
        const hasTrackingTokenColumn = await tableHasColumn('orders', 'tracking_token');
        const trackingToken = hasTrackingTokenColumn ? crypto.randomUUID().replace(/-/g, '') : null;

        const hasOrderNumberColumn = await tableHasColumn('orders', 'order_number');
        const hasDineInTimeColumn = await tableHasColumn('orders', 'dine_in_time');
        const hasDineInPaxColumn = await tableHasColumn('orders', 'dine_in_pax');
        const hasDiscountAmountColumn = await tableHasColumn('orders', 'discount_amount');
        const hasDiscountLabelColumn = await tableHasColumn('orders', 'discount_label');
        const hasUnitCostColumn = await tableHasColumn('order_items', 'unit_cost');
        let orderNumber = null;
        if (hasOrderNumberColumn) {
            const [maxResult] = await connection.query(
                "SELECT order_number FROM orders WHERE order_type = ? AND order_number IS NOT NULL ORDER BY id DESC LIMIT 1",
                [orderType]
            );

            let nextNum = 1;
            if (maxResult.length > 0 && maxResult[0].order_number) {
                const match = maxResult[0].order_number.match(/\d+$/);
                if (match) {
                    nextNum = parseInt(match[0], 10) + 1;
                if (nextNum > 999) nextNum = 1;
                }
            }

            let orderPrefix = orderType === 'delivery' ? 'D' : orderType === 'pickup' ? 'P' : orderType === 'dine_in' ? 'A' : 'O';
            orderNumber = `${orderPrefix}${String(nextNum).padStart(3, '0')}`;
        }

        const menuSelectCols = hasCostPriceColumn ? 'id, price, cost_price' : 'id, price';
        for (const item of items) {
            const [menuItems] = hasIsAvailable
                ? await connection.query(
                    `SELECT ${menuSelectCols} FROM menu_items WHERE id = ? AND is_available = TRUE`,
                    [item.menu_item_id]
                )
                : await connection.query(
                    `SELECT ${menuSelectCols} FROM menu_items WHERE id = ?`,
                    [item.menu_item_id]
                );

            if (menuItems.length === 0) {
                throw new Error(`Menu item ${item.menu_item_id} not found or unavailable`);
            }

            const price = Number(menuItems[0].price);
            const unitCost = hasCostPriceColumn ? Number(menuItems[0].cost_price || 0) : 0;

            orderItemsData.push({
                menu_item_id: item.menu_item_id,
                quantity: Number(item.quantity),
                price,
                unit_cost: unitCost,
                remarks: item.remarks || null
            });
        }

        const { subtotal, appliedDiscount, total } = computeOrderFinancials({
            items: orderItemsData,
            discountAmount: req.body.discountAmount,
            isAdmin
        });
        const discountLabel = isAdmin && req.body.discountLabel ? String(req.body.discountLabel).slice(0, 80) : null;
        const paymentStatusValue = isAdmin && req.body.markPaid === true ? 'paid' : 'pending';

        // Create order
        const orderColumns = [
            'user_id',
            'order_type',
            'customer_name',
            'customer_phone',
            'customer_email',
            'delivery_address',
            'delivery_session_id',
            'branch_id',
            'table_number',
            'subtotal',
            'total'
        ];
        const orderValues = [
            userId,
            orderType,
            customerName,
            customerPhone,
            customerEmail || null,
            deliveryAddress || null,
            deliverySessionId || null,
            branchId || null,
            tableNumber || null,
            subtotal,
            total
        ];

        if (hasDineInTimeColumn) {
            orderColumns.push('dine_in_time');
            orderValues.push(orderType === 'dine_in' ? dineInTime || null : null);
        }

        const hasPaymentMethodColumn = await tableHasColumn('orders', 'payment_method');
        const hasPaymentStatusColumn = await tableHasColumn('orders', 'payment_status');

        if (hasDineInPaxColumn) {
            orderColumns.push('dine_in_pax');
            orderValues.push(orderType === 'dine_in' ? parseInt(dineInPax, 10) || null : null);
        }

        if (hasPaymentMethodColumn && paymentMethod) {
            orderColumns.push('payment_method');
            orderValues.push(paymentMethod);
        }

        if (hasPaymentStatusColumn) {
            orderColumns.push('payment_status');
            orderValues.push(paymentStatusValue);
        }

        if (hasDiscountAmountColumn) {
            orderColumns.push('discount_amount');
            orderValues.push(appliedDiscount);
        }

        if (hasDiscountLabelColumn) {
            orderColumns.push('discount_label');
            orderValues.push(discountLabel);
        }

        if (hasTrackingTokenColumn) {
            orderColumns.splice(2, 0, 'tracking_token');
            orderValues.splice(2, 0, trackingToken);
        }

        if (hasOrderNumberColumn) {
            orderColumns.unshift('order_number');
            orderValues.unshift(orderNumber);
        }

        const [orderResult] = await connection.query(
            `INSERT INTO orders (${orderColumns.join(', ')}) VALUES (${orderColumns.map(() => '?').join(', ')})`,
            orderValues
        );

        const orderId = orderResult.insertId;

        // Insert order items
        for (const item of orderItemsData) {
            if (hasUnitCostColumn) {
                await connection.query(
                    'INSERT INTO order_items (order_id, menu_item_id, quantity, price, unit_cost, remarks) VALUES (?, ?, ?, ?, ?, ?)',
                    [orderId, item.menu_item_id, item.quantity, item.price, item.unit_cost, item.remarks]
                );
            } else {
                await connection.query(
                    'INSERT INTO order_items (order_id, menu_item_id, quantity, price, remarks) VALUES (?, ?, ?, ?, ?)',
                    [orderId, item.menu_item_id, item.quantity, item.price, item.remarks]
                );
            }
        }

        if (orderType === 'dine_in' && tableNumber) {
            await connection.query("UPDATE pos_tables SET status = 'occupied' WHERE id = ?", [tableNumber]).catch(() => {});
        }

        await connection.commit();

        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            orderId,
            orderNumber,
            trackingToken,
            order: {
                id: orderId,
                order_number: orderNumber,
                orderType,
                customerName,
                customerPhone,
                customerEmail,
                subtotal,
                discount_amount: appliedDiscount,
                discount_label: discountLabel,
                total,
                payment_status: paymentStatusValue,
                status: 'pending',
                statusLabel: getStatusLabel(orderType, 'pending')
            }
        });
    } catch (error) {
        await connection.rollback();
        res.status(400).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

// Get user orders
exports.getUserOrders = async (req, res) => {
    try {
        const userId = req.userId;
        const [orders] = await pool.query(
            'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
            [userId]
        );

        // Get items for each order
        const ordersWithItems = await loadOrdersWithItems(orders);

        res.status(200).json({ success: true, orders: ordersWithItems });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get order details
exports.getOrderDetails = async (req, res) => {
    try {
        const { orderId } = req.params;
        const userId = req.userId;

        const [orders] = await pool.query(
            'SELECT * FROM orders WHERE id = ? AND user_id = ?',
            [orderId, userId]
        );

        if (orders.length === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const order = orders[0];
        res.status(200).json({
            success: true,
            order: decorateOrder(order, await (async () => {
                const [items] = await pool.query(
                    `SELECT oi.id, oi.quantity, oi.price, oi.remarks, mi.name, mi.description, mi.image_url
                     FROM order_items oi
                     JOIN menu_items mi ON oi.menu_item_id = mi.id
                     WHERE oi.order_id = ?`,
                    [orderId]
                );
                return items;
            })())
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Get live tracking data for public customer tracking
exports.getOrderTracking = async (req, res) => {
    try {
        const { trackingToken } = req.params;
        const hasTrackingTokenColumn = await tableHasColumn('orders', 'tracking_token');

        if (!hasTrackingTokenColumn) {
            return res.status(503).json({ success: false, message: 'Order tracking is not available yet' });
        }

        const [orders] = await pool.query(
            'SELECT * FROM orders WHERE tracking_token = ?',
            [trackingToken]
        );

        if (orders.length === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const order = orders[0];
        res.status(200).json({
            success: true,
            order: decorateOrder(order, await (async () => {
                const [items] = await pool.query(
                    `SELECT oi.id, oi.quantity, oi.price, oi.remarks, mi.name, mi.description, mi.image_url
                     FROM order_items oi
                     JOIN menu_items mi ON oi.menu_item_id = mi.id
                     WHERE oi.order_id = ?`,
                    [order.id]
                );
                return items;
            })())
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.lookupOrderTracking = async (req, res) => {
    try {
        const { orderId, customerPhone, customerEmail } = req.body || {};

        if (!orderId || (!customerPhone && !customerEmail)) {
            return res.status(400).json({ success: false, message: 'Order number and phone or email are required' });
        }

        const normalizedPhone = customerPhone ? String(customerPhone).trim() : null;
        const normalizedEmail = customerEmail ? String(customerEmail).trim().toLowerCase() : null;

        const [orders] = await pool.query(
            `SELECT * FROM orders
             WHERE id = ?
               AND (
                   (? IS NOT NULL AND customer_phone = ?)
                   OR (? IS NOT NULL AND LOWER(customer_email) = ?)
               )
             LIMIT 1`,
            [
                orderId,
                normalizedPhone,
                normalizedPhone,
                normalizedEmail,
                normalizedEmail
            ]
        );

        if (orders.length === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const order = orders[0];
        const [items] = await pool.query(
            `SELECT oi.id, oi.quantity, oi.price, oi.remarks, mi.name, mi.description, mi.image_url
             FROM order_items oi
             JOIN menu_items mi ON oi.menu_item_id = mi.id
             WHERE oi.order_id = ?`,
            [order.id]
        );

        res.status(200).json({
            success: true,
            order: decorateOrder(order, items)
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.confirmTrackedOrder = async (req, res) => {
    try {
        const { trackingToken } = req.params;
        const { action } = req.body || {};

        const [orders] = await pool.query(
            'SELECT * FROM orders WHERE tracking_token = ?',
            [trackingToken]
        );

        if (orders.length === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const order = orders[0];
        const expectedAction = order.order_type === 'pickup' ? 'picked_up' : 'received';

        if (!['pickup', 'delivery'].includes(order.order_type)) {
            return res.status(400).json({ success: false, message: 'This order must be confirmed by the admin' });
        }

        if (order.status !== 'ready') {
            return res.status(400).json({ success: false, message: 'This order is not ready yet' });
        }

        if (action && action !== expectedAction) {
            return res.status(400).json({ success: false, message: 'Invalid confirmation action' });
        }

        await pool.query(
            'UPDATE orders SET status = ? WHERE id = ?',
            ['completed', order.id]
        );

        const [updatedOrders] = await pool.query('SELECT * FROM orders WHERE id = ?', [order.id]);
        res.status(200).json({
            success: true,
            message: 'Order confirmed successfully',
            order: decorateOrder(updatedOrders[0], await (async () => {
                const [items] = await pool.query(
                    `SELECT oi.id, oi.quantity, oi.price, oi.remarks, mi.name, mi.description, mi.image_url
                     FROM order_items oi
                     JOIN menu_items mi ON oi.menu_item_id = mi.id
                     WHERE oi.order_id = ?`,
                    [order.id]
                );
                return items;
            })())
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAdminOrders = async (req, res) => {
    try {
        const [orders] = await pool.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100');

        const ordersWithItems = await loadOrdersWithItems(orders);

        res.status(200).json({ success: true, orders: ordersWithItems });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getOrdersByPhone = async (req, res) => {
    try {
        const { phone } = req.body || {};

        if (!phone) {
            return res.status(400).json({ success: false, message: 'Phone number is required' });
        }

        const normalizedPhone = normalizePhoneValue(phone);

        const [orders] = await pool.query(
            `SELECT * FROM orders
             WHERE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(customer_phone, ' ', ''), '-', ''), '+', ''), '(', ''), ')', '') = ?
             ORDER BY created_at DESC`,
            [normalizedPhone]
        );

        const ordersWithItems = await loadOrdersWithItems(orders);

        res.status(200).json({ success: true, orders: ordersWithItems });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status } = req.body || {};

        if (!ORDER_STATUS_ORDER.includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid order status' });
        }

        const [orders] = await pool.query('SELECT * FROM orders WHERE id = ?', [orderId]);

        if (orders.length === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const order = orders[0];
        const normalizedOrderType = normalizeOrderType(order.order_type);
        const currentIndex = ORDER_STATUS_ORDER.indexOf(normalizeOrderStatus(order.status));
        const nextIndex = ORDER_STATUS_ORDER.indexOf(status);

        if (nextIndex < currentIndex) {
            return res.status(400).json({ success: false, message: 'Order status cannot move backwards' });
        }

        if (status === 'completed' && normalizedOrderType !== 'dine_in') {
            return res.status(400).json({ success: false, message: 'Only dine-in orders can be completed by the admin' });
        }

        if (status === 'completed' && normalizedOrderType === 'dine_in' && order.status !== 'ready') {
            return res.status(400).json({ success: false, message: 'Dine-in orders can only be marked served after they are ready' });
        }

        if (status === 'ready' && order.status === 'pending') {
            return res.status(400).json({ success: false, message: 'Move the order to preparing before marking it ready' });
        }

        await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);

        const [updatedOrders] = await pool.query('SELECT * FROM orders WHERE id = ?', [orderId]);
        const [items] = await pool.query(
            `SELECT oi.id, oi.quantity, oi.price, mi.name, mi.description, mi.image_url
             FROM order_items oi
             JOIN menu_items mi ON oi.menu_item_id = mi.id
             WHERE oi.order_id = ?`,
            [orderId]
        );

        res.status(200).json({
            success: true,
            message: 'Order status updated successfully',
            order: decorateOrder(updatedOrders[0], items)
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteOrder = async (req, res) => {
    try {
        const { orderId } = req.params;

        const [result] = await pool.query('DELETE FROM orders WHERE id = ?', [orderId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.status(200).json({ success: true, message: 'Order deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.appendOrderItems = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { orderId } = req.params;
        const { items } = req.body || {};

        if (!Array.isArray(items) || items.length === 0 || items.length > 50 || items.some((item) => (
            !Number.isSafeInteger(Number(item.menu_item_id)) ||
            Number(item.menu_item_id) <= 0 ||
            !Number.isSafeInteger(Number(item.quantity)) ||
            Number(item.quantity) < 1 ||
            Number(item.quantity) > 100 ||
            (item.remarks && (typeof item.remarks !== 'string' || item.remarks.length > 255))
        ))) {
            return res.status(400).json({ success: false, message: 'Invalid order items' });
        }

        await connection.beginTransaction();

        const [orders] = await connection.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [orderId]);
        if (orders.length === 0) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const order = orders[0];
        if (['completed', 'cancelled'].includes(order.status)) {
            await connection.rollback();
            return res.status(400).json({ success: false, message: 'Cannot add items to a completed or cancelled order' });
        }

        const hasCostPriceColumn = await tableHasColumn('menu_items', 'cost_price');
        const hasUnitCostColumn = await tableHasColumn('order_items', 'unit_cost');
        const menuSelectCols = hasCostPriceColumn ? 'id, price, cost_price' : 'id, price';

        for (const item of items) {
            const [menuItems] = await connection.query(
                `SELECT ${menuSelectCols} FROM menu_items WHERE id = ?`,
                [item.menu_item_id]
            );
            if (menuItems.length === 0) {
                await connection.rollback();
                return res.status(400).json({ success: false, message: `Menu item ${item.menu_item_id} not found` });
            }

            const price = Number(menuItems[0].price);
            const unitCost = hasCostPriceColumn ? Number(menuItems[0].cost_price || 0) : 0;

            if (hasUnitCostColumn) {
                await connection.query(
                    'INSERT INTO order_items (order_id, menu_item_id, quantity, price, unit_cost, remarks) VALUES (?, ?, ?, ?, ?, ?)',
                    [order.id, item.menu_item_id, Number(item.quantity), price, unitCost, item.remarks || null]
                );
            } else {
                await connection.query(
                    'INSERT INTO order_items (order_id, menu_item_id, quantity, price, remarks) VALUES (?, ?, ?, ?, ?)',
                    [order.id, item.menu_item_id, Number(item.quantity), price, item.remarks || null]
                );
            }
        }

        const [sumRows] = await connection.query(
            'SELECT COALESCE(SUM(price * quantity), 0) AS subtotal FROM order_items WHERE order_id = ?',
            [order.id]
        );
        const subtotal = Number(Number(sumRows[0]?.subtotal || 0).toFixed(2));
        const existingDiscount = Number(order.discount_amount || 0);
        const total = Number(Math.max(0, subtotal - existingDiscount).toFixed(2));
        const nextStatus = order.status === 'ready' ? 'preparing' : order.status;

        await connection.query(
            'UPDATE orders SET subtotal = ?, total = ?, status = ? WHERE id = ?',
            [subtotal, total, nextStatus, order.id]
        );

        await connection.commit();

        const [updatedOrders] = await pool.query('SELECT * FROM orders WHERE id = ?', [order.id]);
        const [orderItems] = await pool.query(
            `SELECT oi.id, oi.quantity, oi.price, oi.remarks, mi.name, mi.description, mi.image_url
             FROM order_items oi
             JOIN menu_items mi ON oi.menu_item_id = mi.id
             WHERE oi.order_id = ?`,
            [order.id]
        );

        res.status(200).json({
            success: true,
            order: decorateOrder(updatedOrders[0], orderItems)
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};

exports.settleOrder = async (req, res) => {
    const connection = await pool.getConnection();
    try {
        const { orderId } = req.params;
        const {
            paymentMethod = 'cash',
            discountAmount,
            discountLabel,
            completeOrder = true
        } = req.body || {};

        if (!['cash', 'qr_code', 'gateway'].includes(paymentMethod)) {
            return res.status(400).json({ success: false, message: 'Invalid payment method' });
        }

        await connection.beginTransaction();

        const [orders] = await connection.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [orderId]);
        if (orders.length === 0) {
            await connection.rollback();
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const order = orders[0];
        const subtotal = Number(Number(order.subtotal || 0).toFixed(2));
        let appliedDiscount = Number(Number(order.discount_amount || 0).toFixed(2));

        if (discountAmount !== undefined && discountAmount !== null && discountAmount !== '') {
            const parsedDiscount = Number(discountAmount);
            if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0 || parsedDiscount > subtotal) {
                await connection.rollback();
                return res.status(400).json({ success: false, message: 'Invalid discount amount' });
            }
            appliedDiscount = Number(parsedDiscount.toFixed(2));
        }

        const finalDiscountLabel = discountLabel !== undefined
            ? (discountLabel ? String(discountLabel).slice(0, 80) : null)
            : (order.discount_label || null);
        const total = Number(Math.max(0, subtotal - appliedDiscount).toFixed(2));
        const nextStatus = completeOrder ? 'completed' : order.status;

        await connection.query(
            `UPDATE orders
             SET payment_method = ?,
                 payment_status = 'paid',
                 discount_amount = ?,
                 discount_label = ?,
                 total = ?,
                 status = ?
             WHERE id = ?`,
            [paymentMethod, appliedDiscount, finalDiscountLabel, total, nextStatus, order.id]
        );

        if (completeOrder && order.table_number) {
            await connection.query("UPDATE pos_tables SET status = 'available' WHERE id = ?", [order.table_number]).catch(() => {});
        }

        await connection.commit();

        res.status(200).json({
            success: true,
            orderId: order.id,
            total,
            discount_amount: appliedDiscount,
            payment_status: 'paid',
            status: nextStatus
        });
    } catch (error) {
        await connection.rollback().catch(() => {});
        res.status(500).json({ success: false, message: error.message });
    } finally {
        connection.release();
    }
};
