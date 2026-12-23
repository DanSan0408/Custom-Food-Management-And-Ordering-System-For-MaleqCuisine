const express = require('express');
const router = express.Router();
const iamController = require('../controllers/iamController');
const { requirePermission } = require('../middleware/authMiddleware');

router.get('/permissions', requirePermission('iam:view', 'iam:manage'), iamController.getPermissions);

router.get('/groups', requirePermission('iam:view', 'iam:manage'), iamController.getGroups);
router.post('/groups', requirePermission('iam:manage'), iamController.createGroup);
router.put('/groups/:groupId', requirePermission('iam:manage'), iamController.updateGroup);
router.delete('/groups/:groupId', requirePermission('iam:manage'), iamController.deleteGroup);

router.get('/staff', requirePermission('iam:view', 'iam:manage'), iamController.getStaff);
router.post('/staff', requirePermission('iam:manage'), iamController.createStaff);
router.put('/staff/:userId', requirePermission('iam:manage'), iamController.updateStaff);
router.delete('/staff/:userId', requirePermission('iam:manage'), iamController.deleteStaff);

module.exports = router;
