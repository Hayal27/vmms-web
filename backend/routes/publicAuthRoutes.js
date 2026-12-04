/**
 * Public Visitor Portal Authentication Routes
 * Mounted at /api/public/auth
 */

const express = require('express');
const rateLimit = require('express-rate-limit');
const PublicAuthController = require('../controllers/publicAuthController');
const { verifyPublicToken } = require('../middleware/publicAuthMiddleware');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.'
  }
});

router.get('/google-config', (req, res) => PublicAuthController.getGoogleConfig(req, res));
router.post('/google', authLimiter, (req, res) => PublicAuthController.googleAuth(req, res));
router.post('/register', authLimiter, (req, res) => PublicAuthController.register(req, res));
router.post('/verify-otp', authLimiter, (req, res) => PublicAuthController.verifyOtp(req, res));
router.post('/resend-otp', authLimiter, (req, res) => PublicAuthController.resendOtp(req, res));
router.post('/login', authLimiter, (req, res) => PublicAuthController.login(req, res));

router.get('/me', verifyPublicToken, (req, res) => PublicAuthController.getProfile(req, res));
router.put('/me', verifyPublicToken, (req, res) => PublicAuthController.updateProfile(req, res));
router.get('/dashboard', verifyPublicToken, (req, res) => PublicAuthController.getDashboardSummary(req, res));

module.exports = router;
