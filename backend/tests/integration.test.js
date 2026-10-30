const test = require('node:test');
const assert = require('node:assert/strict');
const base = process.env.TEST_API_BASE || 'http://127.0.0.1:5000';
const request = async (path, options = {}) => {
    const response = await fetch(`${base}${path}`, options);
    const text = await response.text();
    let body; try { body = JSON.parse(text); } catch { body = text; }
    return { response, body };
};
const json = data => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });

test('local demo order, authorization, receipt and story workflows', async () => {
    assert.ok(process.env.DEMO_ADMIN_PASSWORD, 'Set DEMO_ADMIN_PASSWORD for integration tests');
    assert.equal((await request('/api/payment/billplz/callback', json({ id: 'fake', paid: true }))).response.status, 401);
    const login = await request('/api/auth/login', json({ email: 'demo-admin@example.test', password: process.env.DEMO_ADMIN_PASSWORD }));
    assert.equal(login.response.status, 200);
    const auth = { Authorization: `Bearer ${login.body.accessToken}` };
    const before = await request('/api/dashboard/config');
    assert.equal(before.response.status, 200);
    const originalLanding = before.body.landing || {};
    const landingOptions = { ...originalLanding, heroTitle: 'Integration example', showMenuSection: false, slideSeconds: 8 };
    try {
        assert.equal((await request('/api/dashboard/landing', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(landingOptions) })).response.status, 403);
        assert.equal((await request('/api/dashboard/landing', { method: 'PUT', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ slideSeconds: 1 }) })).response.status, 400);
        assert.equal((await request('/api/dashboard/landing', { method: 'PUT', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(landingOptions) })).response.status, 200);
        const saved = await request('/api/dashboard/config');
        assert.equal(saved.body.landing.heroTitle, 'Integration example');
        assert.equal(saved.body.landing.showMenuSection, false);
    } finally {
        await request('/api/dashboard/landing', { method: 'PUT', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify(originalLanding) });
    }

    const menu = await request('/api/orders/menu');
    const branches = await request('/api/orders/branches');
    const item = menu.body.items.find(item => item.name === 'DEMO Nasi Lemak');
    const branch = branches.body.branches.find(branch => branch.name === 'DEMO Kuala Lumpur');
    assert.ok(item && branch);
    const payload = { orderType: 'pickup', customerName: 'Integration test', customerPhone: '60123456789', customerEmail: 'integration@example.test', branchId: branch.id, paymentMethod: 'qr_code', items: [{ menu_item_id: item.id, quantity: 1 }] };
    const invalid = await request('/api/orders/create', json({ ...payload, items: [{ menu_item_id: item.id, quantity: -1 }] }));
    assert.equal(invalid.response.status, 400);
    const created = await request('/api/orders/create', json(payload));
    assert.equal(created.response.status, 201);
    const { orderId, trackingToken } = created.body;
    try {
        const tracking = await request(`/api/orders/track/${trackingToken}`);
        assert.equal(tracking.response.status, 200);
        assert.equal((await request('/api/orders/track/by-phone', json({ phone: payload.customerPhone }))).response.status, 404);
        const form = () => { const f = new FormData(); f.append('receipt', new Blob([Buffer.from('89504e470d0a1a0a00000000', 'hex')], { type: 'image/png' }), 'receipt.png'); return f; };
        assert.equal((await request(`/api/payment/orders/${orderId}/receipt`, { method: 'POST', body: form() })).response.status, 403);
        const fakeImage = new FormData(); fakeImage.append('receipt', new Blob(['not an image'], { type: 'image/png' }), 'receipt.png');
        assert.equal((await request(`/api/payment/orders/${orderId}/receipt`, { method: 'POST', headers: { 'X-Order-Token': trackingToken }, body: fakeImage })).response.status, 400);
        assert.equal((await request(`/api/payment/orders/${orderId}/receipt`, { method: 'POST', headers: { 'X-Order-Token': trackingToken }, body: form() })).response.status, 200);
        assert.equal((await request(`/api/payment/orders/${orderId}/receipt`)).response.status, 403);
        assert.equal((await request(`/api/payment/orders/${orderId}/receipt`, { headers: auth })).response.status, 200);
        assert.equal((await request(`/api/payment/orders/${orderId}/verify-payment`, { method: 'PUT', headers: auth })).response.status, 200);
        assert.equal((await request(`/api/payment/orders/${orderId}/verify-payment`, { method: 'PUT', headers: auth })).response.status, 409);
        const story = await request('/api/dashboard/story?type=full', { headers: auth });
        assert.ok(story.body.story.some(s => s.title === 'DEMO Our kitchen'));
    } finally { await request(`/api/admin/orders/${orderId}`, { method: 'DELETE', headers: auth }); }
});
