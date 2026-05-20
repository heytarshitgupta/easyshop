const express = require('express');
const router = express.Router();
const customerAuthController = require('../controllers/customerAuthController');
const customerDashController = require('../controllers/customerDashController');
const { isCustomerLoggedIn } = require('../middlewares/customerAuth');

// Auth routes
router.get('/register', customerAuthController.getRegister);
router.post('/register', customerAuthController.postRegister);
router.get('/login', customerAuthController.getLogin);
router.post('/login', customerAuthController.postLogin);
router.get('/logout', customerAuthController.logout);

// Dashboard routes (protected)
router.get('/dashboard', isCustomerLoggedIn, customerDashController.getDashboard);
router.post('/join-shop', isCustomerLoggedIn, customerDashController.joinShop);
router.post('/leave-shop', isCustomerLoggedIn, customerDashController.leaveShop);
router.post('/leave-shop/:shopId', isCustomerLoggedIn, customerDashController.leaveShop);
router.get('/orders', isCustomerLoggedIn, customerDashController.getOrders);
router.get('/profile', isCustomerLoggedIn, customerDashController.getProfile);
router.post('/profile/update', isCustomerLoggedIn, customerDashController.updateProfile);
router.post('/profile/change-password', isCustomerLoggedIn, customerDashController.changePassword);

module.exports = router;
