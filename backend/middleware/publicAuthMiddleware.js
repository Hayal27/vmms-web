/**
 * Public Visitor Portal JWT Authentication Middleware
 * Strictly isolates public visitor tokens (type === 'public_visitor') from internal staff tokens
 */

const jwt = require('jsonwebtoken');

const JWT_SECRET_KEY = process.env.JWT_SECRET || 'vmms-jwt-secret-key-2024-secure';

const verifyPublicToken = (req, res, next) => {
  try {
    const authHeader = req.header('Authorization') || req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : authHeader.trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in to the Public Visitor Portal.'
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET_KEY);
    if (decoded.type !== 'public_visitor' || !decoded.public_user_id) {
      return res.status(403).json({
        success: false,
        message: 'Invalid token scope for Public Visitor Portal.'
      });
    }

    req.publicUser = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Session expired or invalid token. Please sign in again.'
    });
  }
};

/**
 * Optional public token middleware (used for public tracking endpoints that work
 * either authenticated as owner OR unauthenticated with phone/email verification)
 */
const optionalPublicToken = (req, res, next) => {
  try {
    const authHeader = req.header('Authorization') || req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : authHeader.trim();

    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET_KEY);
      if (decoded.type === 'public_visitor' && decoded.public_user_id) {
        req.publicUser = decoded;
      }
    }
  } catch {
    // Ignore invalid optional token and proceed as unauthenticated
  }
  next();
};

module.exports = {
  verifyPublicToken,
  optionalPublicToken
};
