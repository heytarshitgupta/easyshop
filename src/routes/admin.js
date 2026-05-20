const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { isAdminLoggedIn } = require('../middlewares/adminAuth');

// Auth routes (unprotected or check inside to redirect if already logged in)
router.get('/login', adminController.getLogin);
router.post('/login', adminController.postLogin);
router.get('/logout', adminController.logout);

// Protected routes (require isAdminLoggedIn)
router.get('/dashboard', isAdminLoggedIn, adminController.getDashboard);

// Sellers Management
router.get('/sellers', isAdminLoggedIn, adminController.getSellers);
router.post('/sellers/:id/block', isAdminLoggedIn, adminController.blockSeller);
router.post('/sellers/:id/unblock', isAdminLoggedIn, adminController.unblockSeller);
router.get('/sellers/:id', isAdminLoggedIn, adminController.getSellerDetails);

// Customers Management
router.get('/customers', isAdminLoggedIn, adminController.getCustomers);
router.post('/customers/:id/block', isAdminLoggedIn, adminController.blockCustomer);
router.post('/customers/:id/unblock', isAdminLoggedIn, adminController.unblockCustomer);
router.get('/customers/:id', isAdminLoggedIn, adminController.getCustomerDetails);

// Orders Overview
router.get('/orders', isAdminLoggedIn, adminController.getOrders);

// Reports & Feedback
router.get('/reports', isAdminLoggedIn, adminController.getReports);
router.post('/reports/:id/resolve', isAdminLoggedIn, adminController.resolveReport);

module.exports = router;
