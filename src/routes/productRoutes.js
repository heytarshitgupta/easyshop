    const express = require('express');
    const router = express.Router();
    const multer = require('multer');
    const path = require('path');
    const productController = require('../controllers/productController');

    const { isAuthenticated } = require('../middlewares/authMiddleware');


    // Image uploads
    const storage = multer.diskStorage({
        destination: path.join(__dirname, '../public/images'),
        filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
    });
    const upload = multer({ storage });


    // dashboard
    router.get('/dashboard', isAuthenticated, productController.getDashboard);

    // user profile page
    router.get('/profile', isAuthenticated, productController.getProfile);

    // Update user profile
    router.post('/profile/update', isAuthenticated, productController.updateProfile);

    // Send OTP for password update inside profile
    router.post('/profile/send-password-otp', isAuthenticated, productController.sendProfilePasswordOtp);

    // Verify OTP and update password inside profile
    router.post('/profile/update-password', isAuthenticated, productController.updateProfilePassword);

    // onboarding page
    router.get('/onboarding', isAuthenticated, productController.getOnboarding);

    // Save onboarding details
    router.post('/onboarding', isAuthenticated, productController.postOnboarding);

    // Return JSON list of products
    router.get('/products', isAuthenticated, productController.getProducts);

    // Add new product with image
    router.post('/add-product', isAuthenticated, upload.single('image'), productController.addProduct);

    // AI Scan for product details
    router.post('/analyze-image', isAuthenticated, upload.single('image'), productController.analyzeImage);

    // Edit a product
    router.put('/products/:id', isAuthenticated, upload.single('image'), productController.updateProduct);

    // Record a sale
    router.post('/products/:id/sell', isAuthenticated, productController.sellProduct);

    // Delete a product
    router.delete('/products/:id', isAuthenticated, productController.deleteProduct);

    module.exports = router;
