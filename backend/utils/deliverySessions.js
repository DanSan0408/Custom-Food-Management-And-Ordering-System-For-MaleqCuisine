const DEFAULT_SESSION_TEMPLATES = [
    { session_type: 'morning', start_time: '11:30', end_time: '13:00', max_orders: 8 },
    { session_type: 'evening', start_time: '14:00', end_time: '16:00', max_orders: 8 }
];

const SESSION_SORT_ORDER = "FIELD(session_type, 'morning', 'evening')";

function toSqlDate(date = new Date()) {
    return date.toISOString().split('T')[0];
}

function normalizeBranchId(branchId) {
    const parsed = Number.parseInt(branchId, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

async function hasBranchIdColumn(poolOrConnection, tableName) {
    try {
        const [cols] = await poolOrConnection.query(`SHOW COLUMNS FROM ${tableName} LIKE 'branch_id'`);
        return Array.isArray(cols) && cols.length > 0;
    } catch (_) {
        return false;
    }
}

async function ensureDailySessionTemplates(poolOrConnection, branchId = 1) {
    const safeBranchId = normalizeBranchId(branchId);
    await poolOrConnection.query(
        `CREATE TABLE IF NOT EXISTS daily_session_templates (
            id INT PRIMARY KEY AUTO_INCREMENT,
            branch_id INT NOT NULL DEFAULT 1,
            session_type ENUM('morning', 'evening') NOT NULL,
            start_time VARCHAR(10) NOT NULL,
            end_time VARCHAR(10) NOT NULL,
            max_orders INT NOT NULL DEFAULT 8,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_branch_session_type (branch_id, session_type)
        )`
    );

    const hasBranch = await hasBranchIdColumn(poolOrConnection, 'daily_session_templates');
    for (const template of DEFAULT_SESSION_TEMPLATES) {
        if (hasBranch) {
            await poolOrConnection.query(
                `INSERT INTO daily_session_templates (branch_id, session_type, start_time, end_time, max_orders)
                 SELECT ?, ?, ?, ?, ?
                 WHERE NOT EXISTS (
                    SELECT 1 FROM daily_session_templates WHERE branch_id = ? AND session_type = ?
                 )`,
                [
                    safeBranchId,
                    template.session_type,
                    template.start_time,
                    template.end_time,
                    template.max_orders,
                    safeBranchId,
                    template.session_type
                ]
            );
        } else {
            await poolOrConnection.query(
                `INSERT INTO daily_session_templates (session_type, start_time, end_time, max_orders)
                 SELECT ?, ?, ?, ?
                 WHERE NOT EXISTS (
                    SELECT 1 FROM daily_session_templates WHERE session_type = ?
                 )`,
                [
                    template.session_type,
                    template.start_time,
                    template.end_time,
                    template.max_orders,
                    template.session_type
                ]
            );
        }
    }
}

async function getDailySessionTemplates(poolOrConnection, branchId = 1) {
    const safeBranchId = normalizeBranchId(branchId);
    await ensureDailySessionTemplates(poolOrConnection, safeBranchId);
    const hasBranch = await hasBranchIdColumn(poolOrConnection, 'daily_session_templates');
    if (hasBranch) {
        const [templates] = await poolOrConnection.query(
            `SELECT id, branch_id, session_type, start_time, end_time, max_orders, created_at, updated_at
             FROM daily_session_templates
             WHERE branch_id = ?
             ORDER BY ${SESSION_SORT_ORDER}`,
            [safeBranchId]
        );
        return templates;
    }
    const [templates] = await poolOrConnection.query(
        `SELECT id, session_type, start_time, end_time, max_orders, created_at, updated_at
         FROM daily_session_templates
         ORDER BY ${SESSION_SORT_ORDER}`
    );
    return templates;
}

async function upsertDailySessionTemplate(poolOrConnection, sessionType, payload, branchId = 1) {
    const safeBranchId = normalizeBranchId(branchId);
    const { start_time, end_time, max_orders } = payload;

    await ensureDailySessionTemplates(poolOrConnection, safeBranchId);
    const hasBranch = await hasBranchIdColumn(poolOrConnection, 'daily_session_templates');
    if (hasBranch) {
        const [existing] = await poolOrConnection.query(
            'SELECT id FROM daily_session_templates WHERE branch_id = ? AND session_type = ? LIMIT 1',
            [safeBranchId, sessionType]
        );
        if (existing.length > 0) {
            await poolOrConnection.query(
                `UPDATE daily_session_templates
                 SET start_time = ?, end_time = ?, max_orders = ?
                 WHERE id = ?`,
                [start_time, end_time, max_orders, existing[0].id]
            );
        } else {
            await poolOrConnection.query(
                `INSERT INTO daily_session_templates (branch_id, session_type, start_time, end_time, max_orders)
                 VALUES (?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    start_time = VALUES(start_time),
                    end_time = VALUES(end_time),
                    max_orders = VALUES(max_orders)`,
                [safeBranchId, sessionType, start_time, end_time, max_orders]
            );
        }
        return;
    }

    await poolOrConnection.query(
        `INSERT INTO daily_session_templates (session_type, start_time, end_time, max_orders)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            start_time = VALUES(start_time),
            end_time = VALUES(end_time),
            max_orders = VALUES(max_orders)`,
        [sessionType, start_time, end_time, max_orders]
    );
}

async function ensureDailySessionsForDate(poolOrConnection, targetDate, branchId = 1) {
    const safeBranchId = normalizeBranchId(branchId);
    await ensureDailySessionTemplates(poolOrConnection, safeBranchId);
    const hasBranchTemplates = await hasBranchIdColumn(poolOrConnection, 'daily_session_templates');
    const hasBranchSessions = await hasBranchIdColumn(poolOrConnection, 'delivery_sessions');

    if (hasBranchSessions) {
        await poolOrConnection.query(
            `INSERT INTO delivery_sessions (
                branch_id,
                session_type,
                start_time,
                end_time,
                max_orders,
                current_orders,
                date,
                is_active
            )
            SELECT ?, t.session_type, t.start_time, t.end_time, t.max_orders, 0, ?, TRUE
            FROM daily_session_templates t
            WHERE ${hasBranchTemplates ? 't.branch_id = ? AND ' : ''}NOT EXISTS (
                SELECT 1
                FROM delivery_sessions ds
                WHERE ds.branch_id = ?
                  AND ds.date = ?
                  AND ds.session_type = t.session_type
            )`,
            hasBranchTemplates
                ? [safeBranchId, targetDate, safeBranchId, safeBranchId, targetDate]
                : [safeBranchId, targetDate, safeBranchId, targetDate]
        );
        return;
    }

    await poolOrConnection.query(
        `INSERT INTO delivery_sessions (
            session_type,
            start_time,
            end_time,
            max_orders,
            current_orders,
            date,
            is_active
        )
        SELECT t.session_type, t.start_time, t.end_time, t.max_orders, 0, ?, TRUE
        FROM daily_session_templates t
        WHERE NOT EXISTS (
            SELECT 1
            FROM delivery_sessions ds
            WHERE ds.date = ?
              AND ds.session_type = t.session_type
        )`,
        [targetDate, targetDate]
    );
}

async function cleanupOldDeliverySessions(poolOrConnection) {
    // Delivery sessions older than 24 hours (1 day) from CURRENT_DATE
    // First, unlink orders to prevent foreign key constraint failures
    await poolOrConnection.query(
        `UPDATE orders 
         SET delivery_session_id = NULL 
         WHERE delivery_session_id IN (
             SELECT id FROM delivery_sessions 
             WHERE date < DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY)
         )`
    );

    // Then delete the old sessions
    await poolOrConnection.query(
        `DELETE FROM delivery_sessions 
         WHERE date < DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY)`
    );
}

module.exports = {
    DEFAULT_SESSION_TEMPLATES,
    toSqlDate,
    ensureDailySessionTemplates,
    getDailySessionTemplates,
    upsertDailySessionTemplate,
    ensureDailySessionsForDate,
    cleanupOldDeliverySessions
};
