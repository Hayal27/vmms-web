const express = require('express');
const router = express.Router();
const MenuController = require('../controllers/menuController');
const { verifyToken } = require('../middleware/authMiddleware');

// Menu Routes - Core menu API endpoints

// Main Menu Routes (used by frontend sidebar)
router.get('/user-permissions/:roleId', verifyToken, MenuController.getUserPermissions);

// Menu Permissions Management Routes
router.get('/roles', verifyToken, MenuController.getRoles);
router.get('/permission-matrix', verifyToken, MenuController.getPermissionMatrix);
router.put('/role-permissions/:roleId', verifyToken, MenuController.updateRolePermissions);

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'Menu API',
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '2.0.0'
  });
});

module.exports = router;
