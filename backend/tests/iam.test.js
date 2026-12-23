const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-iam-secret';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'mysql://root:pass@localhost:3306/test_db';

const { sanitizePermissions, DEFAULT_GROUPS, ALL_PERMISSION_KEYS } = require('../config/permissions');
const db = require('../config/db');
const { requirePermission } = require('../middleware/authMiddleware');

function createMockRes() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        }
    };
}

function invokeMiddleware(middleware, req) {
    return new Promise((resolve) => {
        const res = createMockRes();
        let nextCalled = false;
        const origJson = res.json.bind(res);
        res.json = (payload) => {
            origJson(payload);
            resolve({ res, nextCalled });
            return res;
        };
        middleware(req, res, (err) => {
            nextCalled = true;
            resolve({ res, nextCalled, err });
        });
    });
}

test('sanitizePermissions returns unique valid keys only', () => {
    const result = sanitizePermissions([
        'pos:view',
        'pos:view',
        'invalid:perm',
        null,
        42,
        'orders:manage'
    ]);
    assert.deepEqual(result, ['pos:view', 'orders:manage']);
    assert.deepEqual(sanitizePermissions('not-an-array'), []);
});

test('DEFAULT_GROUPS defines Cashier / POS, Kitchen Staff, and Store Manager', () => {
    const names = DEFAULT_GROUPS.map((g) => g.name);
    assert.deepEqual(names, ['Cashier / POS', 'Kitchen Staff', 'Store Manager']);

    const storeManager = DEFAULT_GROUPS.find((g) => g.name === 'Store Manager');
    assert.equal(storeManager.permissions.includes('iam:manage'), false);
    assert.equal(storeManager.permissions.includes('payment:settings'), false);
    assert.equal(storeManager.permissions.length, ALL_PERMISSION_KEYS.size - 2);
});

test('requirePermission allows admin with wildcard permission', async () => {
    const origQuery = db.query;
    db.query = async (sql) => {
        if (sql.includes('FROM users')) {
            return [[{ id: 1, email: 'admin@test.com', full_name: 'Admin', role: 'admin', is_active: 1 }]];
        }
        throw new Error(`Unexpected query: ${sql}`);
    };

    try {
        const token = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET);
        const req = { headers: { authorization: `Bearer ${token}` } };
        const { res, nextCalled } = await invokeMiddleware(requirePermission('iam:manage'), req);
        assert.equal(nextCalled, true);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(req.userPermissions, ['*']);
    } finally {
        db.query = origQuery;
    }
});

test('requirePermission allows staff with matching permission', async () => {
    const origQuery = db.query;
    db.query = async (sql) => {
        if (sql.includes('FROM users')) {
            return [[{ id: 2, email: 'cashier@test.com', full_name: 'Cashier', role: 'staff', is_active: 1 }]];
        }
        if (sql.includes('FROM iam_user_groups')) {
            return [[{ id: 1, name: 'Cashier / POS', permissions_json: JSON.stringify(['pos:view', 'pos:operate']) }]];
        }
        throw new Error(`Unexpected query: ${sql}`);
    };

    try {
        const token = jwt.sign({ id: 2, role: 'staff' }, process.env.JWT_SECRET);
        const req = { headers: { authorization: `Bearer ${token}` } };
        const { res, nextCalled } = await invokeMiddleware(requirePermission('pos:view'), req);
        assert.equal(nextCalled, true);
        assert.equal(res.statusCode, 200);
        assert.deepEqual(req.userPermissions, ['pos:view', 'pos:operate']);
    } finally {
        db.query = origQuery;
    }
});

test('requirePermission denies staff missing required permission with 403', async () => {
    const origQuery = db.query;
    db.query = async (sql) => {
        if (sql.includes('FROM users')) {
            return [[{ id: 3, email: 'kitchen@test.com', full_name: 'Chef', role: 'staff', is_active: 1 }]];
        }
        if (sql.includes('FROM iam_user_groups')) {
            return [[{ id: 2, name: 'Kitchen Staff', permissions_json: ['orders:view', 'orders:manage'] }]];
        }
        throw new Error(`Unexpected query: ${sql}`);
    };

    try {
        const token = jwt.sign({ id: 3, role: 'staff' }, process.env.JWT_SECRET);
        const req = { headers: { authorization: `Bearer ${token}` } };
        const { res, nextCalled } = await invokeMiddleware(requirePermission('iam:manage'), req);
        assert.equal(nextCalled, false);
        assert.equal(res.statusCode, 403);
        assert.equal(res.body.message, 'Insufficient permission');
    } finally {
        db.query = origQuery;
    }
});

test('requirePermission denies deactivated staff with 403', async () => {
    const origQuery = db.query;
    db.query = async (sql) => {
        if (sql.includes('FROM users')) {
            return [[{ id: 4, email: 'inactive@test.com', full_name: 'Former Staff', role: 'staff', is_active: 0 }]];
        }
        throw new Error(`Unexpected query: ${sql}`);
    };

    try {
        const token = jwt.sign({ id: 4, role: 'staff' }, process.env.JWT_SECRET);
        const req = { headers: { authorization: `Bearer ${token}` } };
        const { res, nextCalled } = await invokeMiddleware(requirePermission('pos:view'), req);
        assert.equal(nextCalled, false);
        assert.equal(res.statusCode, 403);
        assert.equal(res.body.message, 'Account inactive or not found');
    } finally {
        db.query = origQuery;
    }
});
