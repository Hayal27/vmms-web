// Notification Routes - RESTful API endpoints for notifications

const express = require('express');
const router = express.Router();
const NotificationController = require('../controllers/notificationController');
const { verifyToken } = require('../middleware/authMiddleware');

// Notification Routes

router.get('/:user_id', verifyToken, NotificationController.getUserNotifications);
router.put('/:notification_id/read', verifyToken, NotificationController.markAsRead);
router.get('/:user_id/count', verifyToken, NotificationController.getNotificationCount);

module.exports = router;
