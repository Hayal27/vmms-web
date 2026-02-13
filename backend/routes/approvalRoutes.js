// Approval Routes - RESTful API endpoints for approval workflow management

const express = require('express');
const router = express.Router();
const ApprovalController = require('../controllers/approvalController');
const { verifyToken } = require('../middleware/authMiddleware');

// Approval Workflow Routes

router.get('/', verifyToken, ApprovalController.getAllApprovals);
router.get('/:id', verifyToken, ApprovalController.getApprovalById);

router.post('/', verifyToken, ApprovalController.createApproval);
router.post('/:id/approve', verifyToken, ApprovalController.approve);
router.post('/:id/reject', verifyToken, ApprovalController.reject);
router.post('/:id/escalate', verifyToken, ApprovalController.escalate);
router.get('/stats', verifyToken, ApprovalController.getApprovalStats);
router.get('/:id/history', verifyToken, ApprovalController.getApprovalHistory);

module.exports = router;
