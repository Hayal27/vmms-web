// middleware/loggingMiddleware.js

const loggingMiddleware = (req, res, next) => {
  console.log(`🚀 ${req.method} ${req.url}`);
  if (req.body && Object.keys(req.body).length > 0) {
    const sanitizedBody = { ...req.body };
    if (sanitizedBody.password) sanitizedBody.password = '***';
    if (sanitizedBody.currentPassword) sanitizedBody.currentPassword = '***';
    if (sanitizedBody.newPassword) sanitizedBody.newPassword = '***';
    console.log('📦 Body:', sanitizedBody);
  }
  next();
};

module.exports = loggingMiddleware;
