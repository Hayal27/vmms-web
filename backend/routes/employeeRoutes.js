// Employee Routes - Employee management API endpoints
const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const {
    addEmployee,
    getAllDepartments,
    getAllRoles,
    getAllSupervisors,
    getAllEmployees,
    getEmployeeStatistics,
    getRecentActivities,
    updateEmployee,
    deleteEmployee
} = require('../controllers/employeeController');

// Define routes

// Employee CRUD operations
router.post('/addEmployee', verifyToken, addEmployee);
router.get('/employees', verifyToken, getAllEmployees);
router.put('/employees/:employee_id', verifyToken, updateEmployee);
router.delete('/employees/:employee_id', verifyToken, deleteEmployee);

// Reference data routes
router.get('/departments', verifyToken, getAllDepartments);
router.get('/roles', verifyToken, getAllRoles);
router.get('/supervisors', verifyToken, getAllSupervisors);

// Dashboard and analytics routes
router.get('/employee-statistics', verifyToken, getEmployeeStatistics);
router.get('/recent-activities', verifyToken, getRecentActivities);

module.exports = router;


