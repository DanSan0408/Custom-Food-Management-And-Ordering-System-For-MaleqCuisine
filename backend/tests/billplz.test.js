const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
process.env.DATABASE_URL = 'mysql://test:test@localhost/maleq_test';
const { validSignature, normalizeMalaysiaMobile, buildRedirectUrl } = require('../controllers/billplzController');

test('accepts signed callbacks and rejects tampered or invalid signatures', () => {
    const payload = { id: 'bill123', collection_id: 'collection', paid: 'true', state: 'paid', amount: '100', paid_amount: '100' };
    const source = Object.keys(payload).sort().map(key => key + payload[key]).join('|');
    const signature = crypto.createHmac('sha256', 'test-key').update(source).digest('hex');
    assert.equal(validSignature({ ...payload, x_signature: signature }, 'test-key'), true);
    assert.equal(validSignature({ ...payload, amount: '1', x_signature: signature }, 'test-key'), false);
    assert.equal(validSignature({ ...payload, x_signature: 'broken' }, 'test-key'), false);
    assert.equal(validSignature({ ...payload, x_signature: signature }, ''), false);
});

test('normalizes Malaysian mobile numbers for Billplz', () => {
    assert.equal(normalizeMalaysiaMobile('012-345 6789'), '60123456789');
    assert.equal(normalizeMalaysiaMobile('+60123456789'), '60123456789');
    assert.equal(normalizeMalaysiaMobile('01112345678'), '601112345678');
    assert.equal(normalizeMalaysiaMobile('12345'), null);
});

test('builds per-order redirect URLs', () => {
    assert.equal(buildRedirectUrl('https://app.example.com/track-order', 'abc123'), 'https://app.example.com/track-order/abc123');
    assert.equal(buildRedirectUrl('https://app.example.com/track-order/{trackingToken}', 'abc123'), 'https://app.example.com/track-order/abc123');
    assert.equal(buildRedirectUrl('https://app.example.com/return', 'abc123'), 'https://app.example.com/return?trackingToken=abc123');
});
