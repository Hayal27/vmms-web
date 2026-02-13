// Gate Pass Routes - RESTful API endpoints for gate pass validation and logging

const express = require('express');
const router = express.Router();
const GatePassController = require('../controllers/gatePassController');
const { verifyToken } = require('../middleware/authMiddleware');

// Gate Pass Management Routes

router.post('/validate', verifyToken, GatePassController.validateGatePass);
router.get('/logs', verifyToken, GatePassController.getAllGateLogs);
router.get('/stats', verifyToken, GatePassController.getGatePassStats);

module.exports = router;
