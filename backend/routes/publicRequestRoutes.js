/**
 * Public Visitor Portal Request Routes
 * Mounted at /api/public/requests
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const PublicRequestController = require('../controllers/publicRequestController');
const { verifyPublicToken, optionalPublicToken } = require('../middleware/publicAuthMiddleware');

const router = express.Router();

const UPLOAD_DIR = path.resolve(__dirname, '../uploads/public-ids');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.pdf']);

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTS.has(ext) ? ext : '.bin';
    cb(null, `id-${Date.now()}-${uuidv4()}${safeExt}`);
  }
});

const uploadIdDoc = multer({
  storage: diskStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_MIMES.has(file.mimetype) && ALLOWED_EXTS.has(ext)) {
      return cb(null, true);
    }
    return cb(new Error('Only JPEG, PNG, and PDF files up to 5MB are allowed.'));
  }
});

const uploadLmsAttachments = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_MIMES.has(file.mimetype) && ALLOWED_EXTS.has(ext)) {
      return cb(null, true);
    }
    return cb(new Error('Only JPEG, PNG, and PDF files up to 5MB are allowed.'));
  }
});

// Public directories & tracking
router.get('/tenants-hosts', (req, res) => PublicRequestController.getTenantsAndHosts(req, res));
router.get('/lms/officers', (req, res) => PublicRequestController.getLmsOfficers(req, res));
router.get('/track/:code', optionalPublicToken, (req, res) => PublicRequestController.trackByCode(req, res));

// Authenticated public visitor CRUD & actions
router.get('/', verifyPublicToken, (req, res) => PublicRequestController.getMyRequests(req, res));
router.post('/', verifyPublicToken, uploadIdDoc.single('id_document'), (req, res) =>
  PublicRequestController.createVisitorRequest(req, res)
);

router.get('/:id', verifyPublicToken, (req, res) => PublicRequestController.getRequestById(req, res));
router.get('/:id/document', verifyPublicToken, (req, res) => PublicRequestController.downloadDocument(req, res));
router.put('/:id', verifyPublicToken, (req, res) => PublicRequestController.updateRequest(req, res));
router.put('/:id/reschedule', verifyPublicToken, (req, res) =>
  PublicRequestController.rescheduleRequest(req, res)
);
router.put('/:id/cancel', verifyPublicToken, (req, res) => PublicRequestController.cancelRequest(req, res));

// LMS Service Desk attachment & appointment operations on ITPC Admin requests
router.post(
  '/:id/lms-attachments',
  verifyPublicToken,
  uploadLmsAttachments.array('attachments', 5),
  (req, res) => PublicRequestController.uploadLmsAttachments(req, res)
);
router.post('/:id/lms-appointment', verifyPublicToken, (req, res) =>
  PublicRequestController.createLmsAppointment(req, res)
);
router.post('/:id/lms-sync', verifyPublicToken, (req, res) =>
  PublicRequestController.syncWithLms(req, res)
);

// Multer error handler
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err) {
    return res.status(400).json({
      success: false,
      message: err.message || 'File upload validation error.'
    });
  }
  next();
});

module.exports = router;
