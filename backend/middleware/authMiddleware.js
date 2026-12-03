const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { getLogin, logout: logoutHandler } = require("../models/LoginModel");

const JWT_SECRET_KEY = process.env.JWT_SECRET || 'vmms-jwt-secret-key-2024-secure';

const verifyToken = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '') ||
      req.headers.authorization?.replace('Bearer ', '') ||
      req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET_KEY);
    req.user = decoded;
    console.log('🎫 Token Verified for User:', decoded.user_id);
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Invalid token.'
    });
  }
};

// Require specific roles
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. User not authenticated.'
      });
    }

    const userRole = req.user.role || req.user.role_name;
    if (!roles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.'
      });
    }

    next();
  };
};

// Rate limiting for authentication endpoints
const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // Limit each IP to 5 requests per windowMs
  message: {
    success: false,
    message: 'Too many login attempts, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

// Login and logout handlers
const login = (req, res, next) => getLogin(req, res, next);
const logout = (req, res, next) => logoutHandler(req, res, next);

module.exports = {
  verifyToken,
  requireRole,
  login,
  logout,
  loginRateLimit
};
