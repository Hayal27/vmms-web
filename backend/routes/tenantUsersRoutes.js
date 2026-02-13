// Tenant Users Routes - Centralized tenant users management endpoints

const express = require('express');
const router = express.Router();
const tenantController = require('../controllers/tenantController');
const { verifyToken } = require('../middleware/authMiddleware');

router.get('/', verifyToken, (req, res) => tenantController.getAllTenantUsers(req, res));

module.exports = router;
