const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const orderController = require('../controllers/orderController');
const analyticsController = require('../controllers/analyticsController');
const { requirePermission } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Admin management routes
router.get('/dashboard', requirePermission('iam:view', 'pos:view', 'orders:view', 'tables:view', 'menu:view', 'designer:view', 'sessions:view', 'analytics:view', 'payment:view', 'branches:view'), adminController.getDashboard);
router.post('/invite', requirePermission('iam:manage'), adminController.inviteAdmin);
router.get('/orders', requirePermission('orders:view', 'pos:view', 'tables:view'), orderController.getAdminOrders);
router.patch('/orders/:orderId/status', requirePermission('orders:manage'), orderController.updateOrderStatus);
router.post('/orders/:orderId/items', requirePermission('pos:operate', 'orders:manage'), orderController.appendOrderItems);
router.post('/orders/:orderId/settle', requirePermission('pos:operate', 'orders:manage'), orderController.settleOrder);
router.delete('/orders/:orderId', requirePermission('orders:manage'), orderController.deleteOrder);

// ============ POS TABLE FLOOR MANAGEMENT ============
router.get('/pos/tables', requirePermission('tables:view', 'pos:view'), adminController.getPosTables);
router.post('/pos/tables', requirePermission('tables:manage', 'pos:operate'), adminController.upsertPosTable);
router.put('/pos/tables/:tableId', requirePermission('tables:manage', 'pos:operate'), adminController.upsertPosTable);
router.put('/pos/floor-layout', requirePermission('tables:manage', 'pos:operate'), adminController.saveFloorLayout);
router.delete('/pos/tables/:tableId', requirePermission('tables:manage', 'pos:operate'), adminController.deletePosTable);

// ============ ANALYTICS & OPERATING EXPENSES ============
router.get('/analytics', requirePermission('analytics:view'), analyticsController.getAnalytics);
router.get('/expenses', requirePermission('analytics:view'), analyticsController.getExpenses);
router.post('/expenses', requirePermission('expenses:manage'), analyticsController.createExpense);
router.delete('/expenses/:expenseId', requirePermission('expenses:manage'), analyticsController.deleteExpense);

// ============ MENU MANAGEMENT ============
router.get('/categories', requirePermission('menu:view', 'pos:view'), adminController.getCategories);
router.post('/categories', requirePermission('menu:manage'), adminController.createCategory);
router.get('/menu', requirePermission('menu:view', 'pos:view'), adminController.getMenuItems);
router.post('/menu', requirePermission('menu:manage'), upload.single('image'), adminController.createMenuItem);
router.put('/menu/:itemId', requirePermission('menu:manage'), upload.single('image'), adminController.updateMenuItem);
router.put('/menu/:itemId/branch-override', requirePermission('menu:manage'), adminController.upsertBranchMenuOverride);
router.delete('/menu/:itemId/branch-override', requirePermission('menu:manage'), adminController.deleteBranchMenuOverride);
router.delete('/menu/:itemId', requirePermission('menu:manage'), adminController.deleteMenuItem);

// ============ BRANCH/RESTAURANT MANAGEMENT ============
router.get('/branches', requirePermission('branches:view', 'pos:view'), adminController.getBranches);
router.post('/branches', requirePermission('branches:manage'), adminController.createBranch);
router.put('/branches/:branchId', requirePermission('branches:manage'), adminController.updateBranch);
router.delete('/branches/:branchId', requirePermission('branches:manage'), adminController.deleteBranch);

// ============ DELIVERY SESSION MANAGEMENT ============
router.get('/sessions', requirePermission('sessions:view'), adminController.getDeliverySessions);
router.post('/sessions', requirePermission('sessions:manage'), adminController.createDeliverySession);
router.put('/sessions/:sessionId', requirePermission('sessions:manage'), adminController.updateDeliverySession);
router.patch('/sessions/:sessionId/toggle', requirePermission('sessions:manage'), adminController.toggleSessionStatus);
router.patch('/sessions/:sessionId/reset-capacity', requirePermission('sessions:manage'), adminController.resetSessionCapacity);
router.get('/sessions/templates', requirePermission('sessions:view'), adminController.getDailySessionTemplates);
router.put('/sessions/templates/:sessionType', requirePermission('sessions:manage'), adminController.updateDailySessionTemplate);
router.post('/sessions/ensure-daily', requirePermission('sessions:manage'), adminController.ensureTodaySessions);
router.post('/sessions/ensure-today', requirePermission('sessions:manage'), adminController.ensureTodaySessions);

module.exports = router;