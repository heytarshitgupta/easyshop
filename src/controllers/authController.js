const auth = require('../services/auth');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const nodemailer = require('nodemailer');

const JWT_SECRET = process.env.JWT_SECRET || 'easyshop-jwt-secret-2024';

// Setup Nodemailer Transporter
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// GET /login - Render login page using EJS (SSR)
const loginPage = (req, res) => {
    if (req.session.user) return res.redirect('/seller/dashboard');
    // SSR: Server passes data into EJS template before sending HTML
    res.render('login', {
        pageTitle: 'Sign In',
        subtitle: 'Your Personalized Business Catalogue',
        mode: 'login',
        error: null
    });
};

// POST /register - Create a new user
const register = async (req, res) => {
    const { username, email, password } = req.body;
    const result = await auth.registerUser(username, email, password);
    if (result.error) return res.status(400).json(result);
    res.status(201).json(result);
};

// POST /login - Verify credentials, start session, generate JWT
const login = async (req, res) => {
    const { username, password } = req.body;
    const result = await auth.loginUser(username, password);

    if (result.success) {
        // 1. SESSION: Store user data server-side (Cookie sent to browser automatically)
        req.session.user = result.user;

        // 2. JWT TOKEN: Create a signed token for stateless auth demonstration
        // jwt.sign(payload, secret, options) → Returns encoded token string
        const token = jwt.sign(
            { id: result.user.id, username: result.user.username }, // Payload (what to store)
            JWT_SECRET,                                               // Secret key to sign with
            { expiresIn: '1d' }                                      // Token expires in 1 day
        );

        // Ensure session is persisted before responding
        req.session.save(err => {
            if (err) console.error('Session save error:', err);
            res.json({
                message: 'Login Successful!',
                user: result.user,
                token
            });
        });
    } else {
        res.status(401).json({ message: 'Invalid credentials!' });
    }
};

// POST /logout - Destroy session and redirect to login
const logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) console.error('Logout error:', err);
        res.clearCookie('connect.sid'); // Clear the session cookie from browser
        res.redirect('/seller/login');         // Redirect to login page (not just JSON response)
    });
};

// OTP Flow for Signup
const sendOtp = async (req, res) => {
    const { username, email, password } = req.body;
    try {
        const existing = await User.findOne({ $or: [{ username }, { email }] });
        if (existing) return res.status(400).json({ message: 'Username or Email already taken' });

        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        req.session.signupData = { username, email, password, otp };

        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: email,
                subject: 'EasyShop - Your Signup OTP',
                text: `Welcome to EasyShop! Your OTP for registration is: ${otp}`
            });
            res.json({ message: 'OTP sent to your email!' });
        } else {
            console.log(`\n\n🔑 MOCK OTP for ${email}: ${otp}\n\n`);
            res.json({ message: 'No email configured. OTP sent to terminal console!' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error during OTP generation' });
    }
};

const verifyOtpAndRegister = async (req, res) => {
    const { otp } = req.body;
    if (!req.session.signupData) return res.status(400).json({ message: 'Session expired. Please request OTP again.' });
    if (req.session.signupData.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

    const { username, email, password } = req.session.signupData;
    const result = await auth.registerUser(username, email, password);
    delete req.session.signupData;

    if (result.success) res.status(201).json({ ...result, redirect: '/seller/onboarding' });
    else res.status(400).json(result);
};

// OTP Flow for Login
const sendLoginOtp = async (req, res) => {
    const { username } = req.body;
    try {
        const user = await User.findOne({ username });
        if (!user) return res.status(404).json({ message: 'User not found' });

        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        req.session.loginOtp = { username, otp };

        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: user.email, // Send to the registered email
                subject: 'EasyShop - Login OTP',
                text: `Your OTP to login is: ${otp}`
            });
            res.json({ message: 'OTP sent to your registered email!' });
        } else {
            console.log(`\n\n🔑 MOCK LOGIN OTP for ${username} (Email: ${user.email}): ${otp}\n\n`);
            res.json({ message: 'No email configured. OTP sent to terminal console!' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error sending OTP' });
    }
};

const verifyLoginOtp = async (req, res) => {
    const { otp } = req.body;
    if (!req.session.loginOtp) return res.status(400).json({ message: 'Session expired. Request OTP again.' });
    if (req.session.loginOtp.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

    const user = await User.findOne({ username: req.session.loginOtp.username });
    req.session.user = { id: user._id.toString(), username: user.username };
    const token = jwt.sign({ id: user._id, username: user.username }, JWT_SECRET, { expiresIn: '1d' });
    delete req.session.loginOtp;

    res.json({ message: 'Login Successful!', user: req.session.user, token });
};

// Forgot Password Flow
const sendForgotOtp = async (req, res) => {
    const { username } = req.body;
    try {
        const user = await User.findOne({ username });
        if (!user) return res.status(404).json({ message: 'User not found' });

        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        req.session.forgotOtp = { username: user.username, email: user.email, otp };

        if (process.env.EMAIL_USER && process.env.EMAIL_PASS && user.email) {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: user.email,
                subject: 'EasyShop - Password Reset OTP',
                text: `Your OTP to reset your password is: ${otp}`
            });
            res.json({ message: 'Reset OTP sent to your registered email!' });
        } else {
            console.log(`\n\n🔑 MOCK RESET OTP for ${username} (Email: ${user.email}): ${otp}\n\n`);
            res.json({ message: 'No email configured. OTP sent to terminal console!' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error sending OTP' });
    }
};

const verifyForgotOtp = (req, res) => {
    const { otp } = req.body;
    if (!req.session.forgotOtp) return res.status(400).json({ message: 'Session expired. Request OTP again.' });
    if (req.session.forgotOtp.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });

    // OTP is valid, allow them to reset
    req.session.forgotOtpVerified = true;
    res.json({ message: 'OTP verified successfully' });
};

const resetPassword = async (req, res) => {
    const { newPassword } = req.body;
    if (!req.session.forgotOtp || !req.session.forgotOtpVerified) {
        return res.status(400).json({ message: 'Unauthorized request' });
    }

    try {
        const bcrypt = require('bcrypt');
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await User.findOneAndUpdate(
            { username: req.session.forgotOtp.username },
            { password: hashedPassword }
        );

        delete req.session.forgotOtp;
        delete req.session.forgotOtpVerified;

        res.json({ message: 'Password updated successfully! You can now log in.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error resetting password' });
    }
};

module.exports = {
    register, login, logout, loginPage,
    sendOtp, verifyOtpAndRegister,
    sendLoginOtp, verifyLoginOtp,
    sendForgotOtp, verifyForgotOtp, resetPassword
};

