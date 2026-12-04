const express = require('express');
const path = require('path');
const multer = require('multer');
const router = express.Router();
const VisitorController = require('../controllers/visitorController');
const VisitorWorkflowController = require('../controllers/visitorWorkflowController');
const VisitorGateController = require('../controllers/visitorGateController');
const { verifyToken } = require('../middleware/authMiddleware');

const lmsAttachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = new Set(['.jpg', '.jpeg', '.png', '.pdf']);
    const allowedMimes = new Set(['image/jpeg', 'image/png', 'application/pdf']);
    if (allowedExts.has(ext) && allowedMimes.has(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new Error('Only JPEG, PNG, and PDF files up to 5MB are allowed.'));
  }
});

// =========================================================================
// TENANT COMPANY VISITOR WORKFLOW ROUTES (Strictly Tenant-Isolated)
// =========================================================================
router.get('/tenant/applications', verifyToken, VisitorWorkflowController.getTenantApplications);
router.get('/tenant/applications/:id', verifyToken, VisitorWorkflowController.getTenantApplicationById);
router.get('/tenant/applications/:id/document', verifyToken, VisitorWorkflowController.getTenantApplicationDocument);
router.put('/tenant/applications/:id/decision', verifyToken, VisitorWorkflowController.decideTenantApplication);

// =========================================================================
// ITPC ADMINISTRATION & LMS SERVICE DESK WORKFLOW ROUTES
// =========================================================================
router.get('/itpc/applications', verifyToken, VisitorWorkflowController.getItpcApplications);
router.get('/itpc/applications/:id', verifyToken, VisitorWorkflowController.getItpcApplicationById);
router.get('/itpc/applications/:id/document', verifyToken, VisitorWorkflowController.getItpcApplicationDocument);
router.put('/itpc/applications/:id/decision', verifyToken, VisitorWorkflowController.decideItpcApplication);
router.post('/itpc/applications/:id/sync-lms', verifyToken, VisitorWorkflowController.syncItpcApplicationLms);

router.get('/itpc/lms/officers', verifyToken, VisitorWorkflowController.getLmsOfficers);
router.get('/itpc/lms/issues', verifyToken, VisitorWorkflowController.listLmsIssues);
router.get('/itpc/lms/issues/:code', verifyToken, VisitorWorkflowController.getLmsIssueByCode);
router.post(
  '/itpc/lms/issues/:code/attachments',
  verifyToken,
  lmsAttachmentUpload.array('attachments', 5),
  VisitorWorkflowController.uploadLmsIssueAttachments
);
router.get('/itpc/lms/appointments', verifyToken, VisitorWorkflowController.listLmsAppointments);
router.post('/itpc/lms/appointments', verifyToken, VisitorWorkflowController.createLmsAppointment);
router.put('/itpc/lms/appointments/:code/reschedule', verifyToken, VisitorWorkflowController.rescheduleLmsAppointment);
router.put('/itpc/lms/appointments/:code/cancel', verifyToken, VisitorWorkflowController.cancelLmsAppointment);

// =========================================================================
// GATE PASS SCANNING, SCHEDULE CHECK-IN, BADGE PRINT & CHECK-OUT ROUTES
// =========================================================================
router.get('/gate-pass/activity', verifyToken, VisitorGateController.getGatePassActivity);
router.post('/gate-pass/scan', verifyToken, VisitorGateController.scanGatePass);
router.post('/gate-pass/:id/checkin', verifyToken, VisitorGateController.checkInGatePass);
router.post('/gate-pass/:id/checkout', verifyToken, VisitorGateController.checkOutGatePass);
router.post('/gate-pass/:id/badge-printed', verifyToken, VisitorGateController.markBadgePrinted);
router.get('/gate-pass/:id/document', verifyToken, VisitorGateController.getGatePassDocument);

// Get all visitors with filtering and pagination
router.get('/', verifyToken, VisitorController.getVisitors);

// Get visitor statistics for dashboard
router.get('/stats', verifyToken, VisitorController.getVisitorStats);

// Get specific visitor by ID
router.get('/:id', verifyToken, VisitorController.getVisitorById);

// Register/create new visitor
router.post('/', verifyToken, VisitorController.createVisitor);

// Update visitor
router.put('/:id', verifyToken, VisitorController.updateVisitor);

// Delete visitor
router.delete('/:id', verifyToken, VisitorController.deleteVisitor);

// Check-in visitor
router.post('/:id/checkin', verifyToken, VisitorController.checkIn);

// Check-out visitor
router.post('/:id/checkout', verifyToken, VisitorController.checkOut);

// Validate visitor QR
router.post('/validate-qr', verifyToken, VisitorController.validateVisitorQR);

module.exports = router;
