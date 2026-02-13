const express = require('express');
const router = express.Router();
const SystemConfigController = require('../controllers/systemConfigController');

const { verifyToken } = require('../middleware/authMiddleware');

// System Configuration Routes
router.get('/settings', verifyToken, SystemConfigController.getSettings);
router.put('/settings/:id', verifyToken, SystemConfigController.updateSetting);

// Feature Flags Routes
router.get('/feature-flags', verifyToken, SystemConfigController.getFeatureFlags);
router.put('/feature-flags/:id/toggle', verifyToken, SystemConfigController.toggleFeatureFlag);

// System Config for Frontend
router.get('/system', verifyToken, SystemConfigController.getSystemConfig);

// Categories and Audit
router.get('/categories', verifyToken, SystemConfigController.getCategories);
router.get('/audit-log', verifyToken, SystemConfigController.getAuditLog);

module.exports = router;
