const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

const { validateRegistration } = require('../validators/userValidator');

// login page
router.get('/login', authController.loginPage);

// Register new user
router.post('/register', validateRegistration, authController.register);

// OTP Routes for Signup
router.post('/send-otp', validateRegistration, authController.sendOtp);
router.post('/verify-otp', authController.verifyOtpAndRegister);

// OTP Routes for Login
router.post('/send-login-otp', authController.sendLoginOtp);
router.post('/verify-login-otp', authController.verifyLoginOtp);

// POST /login → Login user
router.post('/login', authController.login);

// Forgot Password
router.post('/forgot-password/send-otp', authController.sendForgotOtp);
router.post('/forgot-password/verify-otp', authController.verifyForgotOtp);
router.post('/forgot-password/reset', authController.resetPassword);

//  Destroy session
router.post('/logout', authController.logout);

module.exports = router;
