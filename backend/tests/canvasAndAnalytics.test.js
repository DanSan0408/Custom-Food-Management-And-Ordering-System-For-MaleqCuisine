const test = require('node:test');
const assert = require('node:assert/strict');

const { validateCanvasPayload } = require('../controllers/dashboardConfigController');
const { computeOrderFinancials } = require('../controllers/orderController');
const { classifyMenuEngineering, buildPnLSummary } = require('../controllers/analyticsController');

test('validateCanvasPayload accepts valid legacy fields, brandTokens, and canvas documents', () => {
    const payload = {
        heroTitle: 'Maleq Cuisine',
        showHero: true,
        slideSeconds: 6,
        brandTokens: {
            bg: '#faf8f5',
            accent: '#b45309',
            radius: 12,
            maxWidth: 1280
        },
        homeCanvas: {
            version: 1,
            useCanvas: true,
            sections: [
                {
                    id: 'sec-hero',
                    name: 'Hero',
                    visible: true,
                    bgType: 'solid',
                    bgColor: '#111111',
                    overlayOpacity: 0.4,
                    textTone: 'light',
                    paddingY: 64,
                    minHeight: 420,
                    fullBleed: true,
                    rowHeight: 48,
                    compactMode: 'vertical',
                    blocks: [
                        {
                            id: 'blk-1',
                            type: 'heading_text',
                            x: 0,
                            y: 0,
                            w: 6,
                            h: 4,
                            props: { title: 'Welcome' }
                        },
                        {
                            id: 'blk-2',
                            type: 'live_menu',
                            x: 6,
                            y: 0,
                            w: 6,
                            h: 6,
                            props: { limit: 6 }
                        }
                    ]
                }
            ]
        }
    };

    assert.deepEqual(validateCanvasPayload(payload), { ok: true });
});

test('validateCanvasPayload preserves legacy rejections and enforces canvas constraints', () => {
    assert.equal(validateCanvasPayload({ slideSeconds: 1 }).ok, false);
    assert.equal(validateCanvasPayload({ unknownKey: 'nope' }).ok, false);
    assert.equal(validateCanvasPayload({ brandTokens: { badToken: '#fff' } }).ok, false);
    assert.equal(validateCanvasPayload({ brandTokens: { maxWidth: 9999 } }).ok, false);

    // Block exceeds 12 columns (x + w > 12)
    const overflowResult = validateCanvasPayload({
        homeCanvas: {
            version: 1,
            useCanvas: true,
            sections: [{
                id: 's1',
                name: 'S1',
                visible: true,
                blocks: [{ id: 'b1', type: 'button', x: 8, y: 0, w: 5, h: 2, props: {} }]
            }]
        }
    });
    assert.equal(overflowResult.ok, false);

    // Invalid block type
    const badTypeResult = validateCanvasPayload({
        storyCanvas: {
            version: 1,
            useCanvas: true,
            sections: [{
                id: 's1',
                name: 'S1',
                visible: true,
                blocks: [{ id: 'b1', type: 'script_inject', x: 0, y: 0, w: 4, h: 2, props: {} }]
            }]
        }
    });
    assert.equal(badTypeResult.ok, false);

    // Payload size > 250KB
    const hugeBlocks = Array.from({ length: 10 }, (_, idx) => ({
        id: `b${idx}`,
        type: 'heading_text',
        x: 0,
        y: idx,
        w: 12,
        h: 2,
        props: { body: 'x'.repeat(30000) }
    }));
    const hugeResult = validateCanvasPayload({
        homeCanvas: {
            version: 1,
            useCanvas: true,
            sections: [{ id: 's1', name: 'S1', visible: true, blocks: hugeBlocks }]
        }
    });
    assert.equal(hugeResult.ok, false);
});

test('computeOrderFinancials computes subtotal, discount, total, and COGS with admin guard', () => {
    const items = [
        { price: 18.5, unit_cost: 6.2, quantity: 2 },
        { price: 8.0, unit_cost: 2.5, quantity: 1 }
    ];

    // Non-admin discount is ignored
    const customerRes = computeOrderFinancials({ items, discountAmount: 5, isAdmin: false });
    assert.deepEqual(customerRes, {
        subtotal: 45,
        appliedDiscount: 0,
        total: 45,
        totalCogs: 14.9
    });

    // Admin discount is applied
    const adminRes = computeOrderFinancials({ items, discountAmount: 5, isAdmin: true });
    assert.deepEqual(adminRes, {
        subtotal: 45,
        appliedDiscount: 5,
        total: 40,
        totalCogs: 14.9
    });

    // Invalid admin discounts throw
    assert.throws(() => computeOrderFinancials({ items, discountAmount: -1, isAdmin: true }));
    assert.throws(() => computeOrderFinancials({ items, discountAmount: 50, isAdmin: true }));
});

test('classifyMenuEngineering classifies star, plowhorse, puzzle, and low dishes', () => {
    const classified = classifyMenuEngineering([
        { menuItemId: 1, name: 'Nasi Lemak', unitsSold: 100, revenue: 1500, cogs: 450, profit: 1050, marginPct: 70 },
        { menuItemId: 2, name: 'Teh Tarik', unitsSold: 120, revenue: 600, cogs: 420, profit: 180, marginPct: 30 },
        { menuItemId: 3, name: 'Wagyu Satay', unitsSold: 20, revenue: 800, cogs: 200, profit: 600, marginPct: 75 },
        { menuItemId: 4, name: 'Plain Toast', unitsSold: 10, revenue: 50, cogs: 35, profit: 15, marginPct: 30 }
    ]);

    const byId = Object.fromEntries(classified.map((d) => [d.menuItemId, d.classification]));
    assert.equal(byId[1], 'star');
    assert.equal(byId[2], 'plowhorse');
    assert.equal(byId[3], 'puzzle');
    assert.equal(byId[4], 'low');
    assert.equal(classified[0].menuItemId, 1);
});

test('buildPnLSummary aggregates orders, COGS, expenses, and daily P&L series', () => {
    const result = buildPnLSummary({
        from: '2026-12-01',
        to: '2026-12-02',
        orders: [
            {
                id: 1,
                order_type: 'dine_in',
                payment_method: 'cash',
                payment_status: 'paid',
                subtotal: 100,
                discount_amount: 10,
                total: 90,
                created_at: '2026-12-01 12:00:00'
            },
            {
                id: 2,
                order_type: 'delivery',
                payment_method: 'qr_code',
                payment_status: 'pending',
                subtotal: 60,
                discount_amount: 0,
                total: 60,
                created_at: '2026-12-02 18:30:00'
            }
        ],
        orderItems: [
            {
                order_id: 1,
                menu_item_id: 10,
                name: 'Rendang',
                category: 'Mains',
                quantity: 2,
                price: 50,
                effective_unit_cost: 15,
                current_price: 50,
                current_cost: 15
            },
            {
                order_id: 2,
                menu_item_id: 11,
                name: 'Laksa',
                category: 'Mains',
                quantity: 3,
                price: 20,
                effective_unit_cost: 8,
                current_price: 20,
                current_cost: 8
            }
        ],
        expenses: [
            { id: 1, category: 'labor', title: 'Shift Wages', amount: 40, expense_date: '2026-12-01' }
        ]
    });

    assert.equal(result.summary.orderCount, 2);
    assert.equal(result.summary.paidOrderCount, 1);
    assert.equal(result.summary.unpaidRevenue, 60);
    assert.equal(result.summary.grossSales, 160);
    assert.equal(result.summary.totalDiscounts, 10);
    assert.equal(result.summary.netRevenue, 150);
    assert.equal(result.summary.totalCogs, 54);
    assert.equal(result.summary.grossProfit, 96);
    assert.equal(result.summary.totalExpenses, 40);
    assert.equal(result.summary.netProfit, 56);
    assert.equal(result.summary.avgOrderValue, 75);
    assert.equal(result.dailySeries.length, 2);
    assert.equal(result.dailySeries[0].netProfit, 20); // 90 rev - 30 cogs - 40 exp
    assert.equal(result.dailySeries[1].netProfit, 36); // 60 rev - 24 cogs - 0 exp
    assert.equal(result.byChannel.length, 2);
    assert.equal(result.byPayment.length, 2);
    assert.equal(result.menuEngineering.length, 2);
});
