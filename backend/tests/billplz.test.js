const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
process.env.DATABASE_URL = 'mysql://test:test@localhost/maleq_test';
const { validSignature } = require('../controllers/billplzController');

test('accepts signed callbacks and rejects tampered or invalid signatures', () => {
    const payload = { id: 'bill123', collection_id: 'collection', paid: 'true', state: 'paid', amount: '100', paid_amount: '100' };
    const source = Object.keys(payload).sort().map(key => key + payload[key]).join('|');
    const signature = crypto.createHmac('sha256', 'test-key').update(source).digest('hex');
    assert.equal(validSignature({ ...payload, x_signature: signature }, 'test-key'), true);
    assert.equal(validSignature({ ...payload, amount: '1', x_signature: signature }, 'test-key'), false);
    assert.equal(validSignature({ ...payload, x_signature: 'broken' }, 'test-key'), false);
    assert.equal(validSignature({ ...payload, x_signature: signature }, ''), false);
});
