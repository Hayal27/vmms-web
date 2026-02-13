const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { verifyToken } = require('../middleware/authMiddleware');
const { getAllUsers, updateUser, deleteUser, getDepartment, changeUserStatus, getUserRoles, getUserProfile } = require('../controllers/userController.js');

router.get('/users', verifyToken, getAllUsers);
router.get('/department', verifyToken, getDepartment);
router.get('/userrole/:user_id', verifyToken, getUserRoles);
router.get('/profile/:user_id', verifyToken, getUserProfile);
router.put('/:user_id/status', verifyToken, changeUserStatus);
router.put('/updateUser/:user_id', verifyToken, updateUser);
router.delete('/deleteUser/:user_id', verifyToken, deleteUser);

router.get('/:userId/complete-profile', verifyToken, userController.getUserCompleteProfile);
router.post('/:userId/switch-context', verifyToken, userController.switchUserContext);
router.post('/:userId/assign-tenant', verifyToken, userController.assignUserToTenant);

module.exports = router;
