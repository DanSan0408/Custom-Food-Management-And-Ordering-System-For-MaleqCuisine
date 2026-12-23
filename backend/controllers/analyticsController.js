const pool = require('../config/db');

const EXPENSE_CATEGORIES = new Set([
    'ingredients', 'labor', 'rent_utilities', 'packaging', 'marketing', 'other'
]);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function round2(val) {
    return Number((Number(val) || 0).toFixed(2));
}

function toIsoDate(value) {
    if (!value) return null;
    if (typeof value === 'string' && DATE_REGEX.test(value.slice(0, 10))) {
        return value.slice(0, 10);
    }
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function enumerateDates(from, to) {
    const dates = [];
    const start = new Date(`${from}T00:00:00Z`);
    const end = new Date(`${to}T00:00:00Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
        return dates;
    }
    const cursor = new Date(start);
    let guard = 0;
    while (cursor <= end && guard < 400) {
        dates.push(cursor.toISOString().slice(0, 10));
        cursor.setUTCDate(cursor.getUTCDate() + 1);
        guard += 1;
    }
    return dates;
}

function classifyMenuEngineering(dishes) {
    if (!Array.isArray(dishes) || dishes.length === 0) {
        return [];
    }

    const totalUnits = dishes.reduce((sum, d) => sum + Number(d.unitsSold || 0), 0);
    const totalMarginPct = dishes.reduce((sum, d) => sum + Number(d.marginPct || 0), 0);
    const avgUnits = totalUnits / dishes.length;
    const avgMarginPct = totalMarginPct / dishes.length;

    return dishes
        .map((dish) => {
            const highPop = Number(dish.unitsSold || 0) >= avgUnits;
            const highMargin = Number(dish.marginPct || 0) >= avgMarginPct;
            let classification = 'low';
            if (highPop && highMargin) classification = 'star';
            else if (highPop && !highMargin) classification = 'plowhorse';
            else if (!highPop && highMargin) classification = 'puzzle';

            return {
                ...dish,
                classification
            };
        })
        .sort((a, b) => (b.profit - a.profit) || (b.revenue - a.revenue));
}

function buildPnLSummary({ orders = [], orderItems = [], expenses = [], from, to }) {
    const orderDateById = new Map();
    const dailyMap = new Map();

    for (const date of enumerateDates(from, to)) {
        dailyMap.set(date, {
            date,
            orders: 0,
            revenue: 0,
            cogs: 0,
            grossProfit: 0,
            expenses: 0,
            netProfit: 0
        });
    }

    const ensureDay = (dateKey) => {
        if (!dateKey) return null;
        if (!dailyMap.has(dateKey)) {
            dailyMap.set(dateKey, {
                date: dateKey,
                orders: 0,
                revenue: 0,
                cogs: 0,
                grossProfit: 0,
                expenses: 0,
                netProfit: 0
            });
        }
        return dailyMap.get(dateKey);
    };

    let orderCount = 0;
    let paidOrderCount = 0;
    let unpaidRevenue = 0;
    let grossSales = 0;
    let totalDiscounts = 0;
    let netRevenue = 0;

    const channelMap = new Map();
    const paymentMap = new Map();

    for (const order of orders) {
        orderCount += 1;
        const discount = Number(order.discount_amount || 0);
        const total = Number(order.total || 0);
        const subtotal = order.subtotal !== undefined && order.subtotal !== null
            ? Number(order.subtotal)
            : total + discount;

        grossSales += subtotal;
        totalDiscounts += discount;
        netRevenue += total;

        if (order.payment_status === 'paid') {
            paidOrderCount += 1;
        } else {
            unpaidRevenue += total;
        }

        const channel = order.order_type || 'unknown';
        const ch = channelMap.get(channel) || { channel, count: 0, revenue: 0 };
        ch.count += 1;
        ch.revenue = round2(ch.revenue + total);
        channelMap.set(channel, ch);

        const method = order.payment_method || 'cash';
        const pm = paymentMap.get(method) || { method, count: 0, revenue: 0 };
        pm.count += 1;
        pm.revenue = round2(pm.revenue + total);
        paymentMap.set(method, pm);

        const dateKey = toIsoDate(order.created_at);
        orderDateById.set(order.id, dateKey);
        const day = ensureDay(dateKey);
        if (day) {
            day.orders += 1;
            day.revenue = round2(day.revenue + total);
        }
    }

    let totalCogs = 0;
    const dishMap = new Map();

    for (const item of orderItems) {
        const qty = Number(item.quantity || 0);
        const price = Number(item.price || 0);
        const unitCost = Number(item.effective_unit_cost ?? item.unit_cost ?? 0);
        const lineRevenue = price * qty;
        const lineCogs = unitCost * qty;
        totalCogs += lineCogs;

        const dateKey = orderDateById.get(item.order_id);
        const day = ensureDay(dateKey);
        if (day) {
            day.cogs = round2(day.cogs + lineCogs);
        }

        const menuItemId = item.menu_item_id;
        if (menuItemId !== undefined && menuItemId !== null) {
            const existing = dishMap.get(menuItemId) || {
                menuItemId,
                name: item.name || `Item #${menuItemId}`,
                category: item.category || 'Uncategorized',
                currentPrice: Number(item.current_price ?? price),
                currentCost: Number(item.current_cost ?? unitCost),
                unitsSold: 0,
                revenue: 0,
                cogs: 0,
                profit: 0,
                marginPct: 0
            };
            existing.unitsSold += qty;
            existing.revenue = round2(existing.revenue + lineRevenue);
            existing.cogs = round2(existing.cogs + lineCogs);
            existing.profit = round2(existing.revenue - existing.cogs);
            existing.marginPct = existing.revenue > 0
                ? round2((existing.profit / existing.revenue) * 100)
                : 0;
            dishMap.set(menuItemId, existing);
        }
    }

    let totalExpenses = 0;
    for (const exp of expenses) {
        const amount = Number(exp.amount || 0);
        totalExpenses += amount;
        const dateKey = toIsoDate(exp.expense_date);
        const day = ensureDay(dateKey);
        if (day) {
            day.expenses = round2(day.expenses + amount);
        }
    }

    const dailySeries = Array.from(dailyMap.values())
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((day) => {
            const grossProfit = round2(day.revenue - day.cogs);
            const netProfit = round2(grossProfit - day.expenses);
            return {
                ...day,
                grossProfit,
                netProfit
            };
        });

    grossSales = round2(grossSales);
    totalDiscounts = round2(totalDiscounts);
    netRevenue = round2(netRevenue);
    unpaidRevenue = round2(unpaidRevenue);
    totalCogs = round2(totalCogs);
    totalExpenses = round2(totalExpenses);

    const grossProfit = round2(netRevenue - totalCogs);
    const netProfit = round2(grossProfit - totalExpenses);
    const foodCostPct = netRevenue > 0 ? round2((totalCogs / netRevenue) * 100) : 0;
    const grossMarginPct = netRevenue > 0 ? round2((grossProfit / netRevenue) * 100) : 0;
    const netMarginPct = netRevenue > 0 ? round2((netProfit / netRevenue) * 100) : 0;
    const avgOrderValue = orderCount > 0 ? round2(netRevenue / orderCount) : 0;

    return {
        summary: {
            orderCount,
            paidOrderCount,
            unpaidRevenue,
            grossSales,
            totalDiscounts,
            netRevenue,
            totalCogs,
            foodCostPct,
            grossProfit,
            grossMarginPct,
            totalExpenses,
            netProfit,
            netMarginPct,
            avgOrderValue
        },
        dailySeries,
        byChannel: Array.from(channelMap.values()),
        byPayment: Array.from(paymentMap.values()),
        menuEngineering: classifyMenuEngineering(Array.from(dishMap.values()))
    };
}

exports.classifyMenuEngineering = classifyMenuEngineering;
exports.buildPnLSummary = buildPnLSummary;

exports.getAnalytics = async (req, res) => {
    try {
        const now = new Date();
        const defaultTo = toIsoDate(now);
        const defaultFromDate = new Date(now);
        defaultFromDate.setDate(defaultFromDate.getDate() - 29);
        const defaultFrom = toIsoDate(defaultFromDate);

        const from = req.query.from && DATE_REGEX.test(String(req.query.from)) ? String(req.query.from) : defaultFrom;
        const to = req.query.to && DATE_REGEX.test(String(req.query.to)) ? String(req.query.to) : defaultTo;
        const branchId = req.query.branchId ? Number.parseInt(req.query.branchId, 10) : null;

        const orderParams = [`${from} 00:00:00`, `${to} 23:59:59`];
        let orderBranchClause = '';
        if (Number.isInteger(branchId) && branchId > 0) {
            orderBranchClause = ' AND branch_id = ?';
            orderParams.push(branchId);
        }

        const [orders] = await pool.query(
            `SELECT id, order_type, payment_method, payment_status, subtotal,
                    COALESCE(discount_amount, 0) AS discount_amount, total, created_at
             FROM orders
             WHERE status != 'cancelled'
               AND created_at >= ?
               AND created_at <= ?${orderBranchClause}
             ORDER BY created_at ASC`,
            orderParams
        );

        let orderItems = [];
        if (orders.length > 0) {
            const orderIds = orders.map((o) => o.id);
            const [items] = await pool.query(
                `SELECT oi.order_id, oi.menu_item_id, oi.quantity, oi.price,
                        COALESCE(NULLIF(oi.unit_cost, 0), mi.cost_price, 0) AS effective_unit_cost,
                        mi.name, mi.category, mi.price AS current_price, COALESCE(mi.cost_price, 0) AS current_cost
                 FROM order_items oi
                 JOIN menu_items mi ON oi.menu_item_id = mi.id
                 WHERE oi.order_id IN (?)`,
                [orderIds]
            );
            orderItems = items;
        }

        const expenseParams = [from, to];
        let expenseBranchClause = '';
        if (Number.isInteger(branchId) && branchId > 0) {
            expenseBranchClause = ' AND branch_id = ?';
            expenseParams.push(branchId);
        }

        const [expenses] = await pool.query(
            `SELECT id, category, title, amount, expense_date, branch_id, notes
             FROM operating_expenses
             WHERE expense_date >= ? AND expense_date <= ?${expenseBranchClause}
             ORDER BY expense_date DESC, id DESC`,
            expenseParams
        );

        const analytics = buildPnLSummary({ orders, orderItems, expenses, from, to });

        res.status(200).json({
            success: true,
            range: { from, to },
            ...analytics
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getExpenses = async (req, res) => {
    try {
        const { from, to, branchId } = req.query;
        const clauses = [];
        const params = [];

        if (from && DATE_REGEX.test(String(from))) {
            clauses.push('expense_date >= ?');
            params.push(String(from));
        }
        if (to && DATE_REGEX.test(String(to))) {
            clauses.push('expense_date <= ?');
            params.push(String(to));
        }
        if (branchId && Number.isInteger(Number.parseInt(branchId, 10))) {
            clauses.push('branch_id = ?');
            params.push(Number.parseInt(branchId, 10));
        }

        const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
        const [expenses] = await pool.query(
            `SELECT * FROM operating_expenses ${whereSql} ORDER BY expense_date DESC, id DESC LIMIT 200`,
            params
        );

        res.status(200).json({ success: true, expenses });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.createExpense = async (req, res) => {
    try {
        const body = req.body || {};
        const category = String(body.category || 'other').trim();
        if (!EXPENSE_CATEGORIES.has(category)) {
            return res.status(400).json({ success: false, message: 'Invalid expense category' });
        }

        const title = String(body.title || '').trim();
        if (!title || title.length > 140) {
            return res.status(400).json({ success: false, message: 'Title is required (max 140 chars)' });
        }

        const amount = Number.parseFloat(body.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({ success: false, message: 'Amount must be greater than 0' });
        }

        const expenseDate = String(body.expense_date || '').trim();
        if (!DATE_REGEX.test(expenseDate)) {
            return res.status(400).json({ success: false, message: 'expense_date must be YYYY-MM-DD' });
        }

        const branchId = body.branch_id ? Number.parseInt(body.branch_id, 10) : null;
        const notes = body.notes ? String(body.notes).trim().slice(0, 255) : null;

        const [result] = await pool.query(
            `INSERT INTO operating_expenses (category, title, amount, expense_date, branch_id, notes)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [category, title, round2(amount), expenseDate, Number.isInteger(branchId) ? branchId : null, notes]
        );

        const [rows] = await pool.query('SELECT * FROM operating_expenses WHERE id = ?', [result.insertId]);
        res.status(201).json({ success: true, expense: rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.deleteExpense = async (req, res) => {
    try {
        const { expenseId } = req.params;
        const [result] = await pool.query('DELETE FROM operating_expenses WHERE id = ?', [expenseId]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Expense not found' });
        }
        res.status(200).json({ success: true, message: 'Expense deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
