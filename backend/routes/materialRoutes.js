// Material Routes - RESTful API endpoints for material management

const express = require('express');
const router = express.Router();
const MaterialController = require('../controllers/materialController');
const MaterialAttachmentController = require('../controllers/materialAttachmentController');
const GatePassController = require('../controllers/gatePassController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadMaterialAttachments } = require('../middleware/materialUploadMiddleware');

// Material Management Routes
router.get('/', verifyToken, (req, res) => MaterialController.getAllMaterials(req, res));

router.get('/:id', verifyToken, (req, res) => MaterialController.getMaterialById(req, res));
router.post('/', verifyToken, (req, res) => MaterialController.createMaterial(req, res));
router.post('/tenant', verifyToken, (req, res) => MaterialController.createTenantMaterial(req, res));

router.put('/:id', verifyToken, (req, res) => MaterialController.updateMaterial(req, res));
router.delete('/:id', verifyToken, (req, res) => MaterialController.deleteMaterial(req, res));
router.get('/dashboard/stats', verifyToken, (req, res) => MaterialController.getDashboardStats(req, res));
router.put('/:id/approve', verifyToken, (req, res) => MaterialController.approveMaterial(req, res));
router.put('/:id/status', verifyToken, (req, res) => MaterialController.updateMaterialStatus(req, res));
router.put('/:id/checkout', verifyToken, (req, res) => MaterialController.checkoutMaterial(req, res));
router.put('/:id/checkin', verifyToken, (req, res) => MaterialController.checkinMaterial(req, res));
router.get('/:id/timeline', verifyToken, (req, res) => MaterialController.getMaterialTimeline(req, res));

router.post('/validate-qr', verifyToken, (req, res) => MaterialController.validateQRCode(req, res));

// Attachment Routes
router.post('/:id/attachments', verifyToken, uploadMaterialAttachments, (req, res) => MaterialAttachmentController.uploadAttachments(req, res));
router.get('/:id/attachments', verifyToken, (req, res) => MaterialAttachmentController.getAttachments(req, res));
router.delete('/:id/attachments/:attachmentId', verifyToken, (req, res) => MaterialAttachmentController.deleteAttachment(req, res));
router.get('/:id/attachments/:attachmentId/download', verifyToken, (req, res) => MaterialAttachmentController.downloadAttachment(req, res));

// Gate Pass Routes
router.get('/:id/gate-logs', verifyToken, (req, res) => GatePassController.getMaterialGateLogs(req, res));

module.exports = router;
