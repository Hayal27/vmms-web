const express = require('express');
const router = express.Router();
const DynamicConfigController = require('../controllers/dynamicConfigController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// All routes require authentication for security
router.use(verifyToken);

// Get complete system configuration
router.get('/system', DynamicConfigController.getSystemConfig);

// Get role-specific configuration
router.get('/role/:role_id', DynamicConfigController.getRoleConfig);

// Get menu configuration
router.get('/menu', DynamicConfigController.getMenuConfig);

// Update system settings (admin only)
router.put('/setting', requireRole(['Admin']), DynamicConfigController.updateSystemSetting);

// Toggle feature flags (admin only)
router.put('/feature/:feature_name', requireRole(['Admin']), DynamicConfigController.toggleFeatureFlag);

module.exports = router;
