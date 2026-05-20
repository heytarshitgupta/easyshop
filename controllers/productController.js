const inventory = require('../modules/inventory');
const { GoogleGenAI } = require('@google/genai');
const fs = require('fs');
const nodemailer = require('nodemailer');
const bcrypt = require('bcrypt');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// GET /dashboard — SSR rendered view with user's products
const getDashboard = async (req, res, next) => {
    try {
        const products = await inventory.getProducts(req.session.user.id);
        
        // Notifications computation
        const notifications = [];
        const now = new Date();
        const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        
        products.forEach(p => {
            const threshold = p.lowStockThreshold || 5;
            if (p.stock <= threshold && p.stock > 0) notifications.push({ type: 'warning', msg: `Low stock for ${p.name} (${p.stock} left)` });
            else if (p.stock === 0) notifications.push({ type: 'danger', msg: `${p.name} is out of stock!` });
            
            if (p.expiryDate) {
                const exp = new Date(p.expiryDate);
                if (exp < now) notifications.push({ type: 'danger', msg: `${p.name} has EXPIRED!` });
                else if (exp < nextWeek) notifications.push({ type: 'warning', msg: `${p.name} expires soon (${exp.toLocaleDateString()})` });
            }
        });
        
        res.render('dashboard', {
            username: req.session.user.username,
            products,
            notifications
        });
    } catch (err) {
        next(err); // Pass to error-handling middleware
    }
};

// GET /profile — User profile and stats
const getProfile = async (req, res, next) => {
    try {
        console.log("=== ROOT controllers/productController.js getProfile CALLED ===");
        const User = require('../models/User'); // Import inside to avoid circular dependency or just use it if available
        const user = await User.findById(req.session.user.id);
        
        const products = await inventory.getProducts(req.session.user.id);
        const totalInventory = products.reduce((acc, p) => acc + p.stock, 0);
        const totalValue = products.reduce((acc, p) => acc + (p.price * p.stock), 0);
        const totalSold = products.reduce((acc, p) => acc + (p.sold || 0), 0);
        
        res.render('profile', { 
            user, // Passing the full user object
            products, // Pass products for the expandable table
            productsCount: products.length,
            totalInventory,
            totalValue,
            totalSold
        });
    } catch (err) {
        next(err);
    }
};

// POST /profile/update — Update user profile details
const updateProfile = async (req, res) => {
    try {
        const User = require('../models/User');
        const { businessCategory, otherCategory, gstNo, address, businessDescription } = req.body;
        
        await User.findByIdAndUpdate(req.session.user.id, {
            businessCategory,
            otherCategory: businessCategory === 'Other' ? otherCategory : '',
            gstNo,
            address,
            businessDescription
        });
        
        res.redirect('/profile');
    } catch (err) {
        console.error(err);
        res.redirect('/profile');
    }
};

// POST /profile/send-password-otp — Send OTP for logged-in user to update password
const sendProfilePasswordOtp = async (req, res) => {
    try {
        const User = require('../models/User');
        const user = await User.findById(req.session.user.id);
        
        if (!user) return res.status(404).json({ message: 'User not found' });
        
        const otp = Math.floor(1000 + Math.random() * 9000).toString();
        req.session.profileOtp = { otp };
        
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS && user.email) {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: user.email,
                subject: 'EasyShop - Security Update OTP',
                text: `Your OTP to update your password is: ${otp}`
            });
            res.json({ message: 'OTP sent to your registered email!' });
        } else {
            console.log(`\n\n🔑 MOCK PROFILE OTP for ${user.username} (Email: ${user.email}): ${otp}\n\n`);
            res.json({ message: 'No email configured. OTP sent to terminal console!' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error sending OTP' });
    }
};

// POST /profile/update-password — Verify OTP and update password
const updateProfilePassword = async (req, res) => {
    try {
        const { newPassword, otp } = req.body;
        
        if (!req.session.profileOtp) return res.status(400).json({ message: 'Session expired. Request OTP again.' });
        if (req.session.profileOtp.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });
        
        const User = require('../models/User');
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        await User.findByIdAndUpdate(req.session.user.id, { password: hashedPassword });
        
        delete req.session.profileOtp;
        res.json({ message: 'Password updated successfully!' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error updating password' });
    }
};

// GET /onboarding — Render onboarding setup
const getOnboarding = (req, res) => {
    res.render('onboarding');
};

// POST /onboarding — Save onboarding details and go to dashboard
const postOnboarding = async (req, res) => {
    try {
        const User = require('../models/User');
        const { businessCategory, otherCategory, gstNo, address, businessDescription } = req.body;
        
        await User.findByIdAndUpdate(req.session.user.id, {
            businessCategory,
            otherCategory: businessCategory === 'Other' ? otherCategory : '',
            gstNo,
            address,
            businessDescription
        });
        
        res.redirect('/dashboard');
    } catch (err) {
        console.error(err);
        res.redirect('/dashboard');
    }
};

// GET /products — JSON API (returns user's products)
const getProducts = async (req, res) => {
    const products = await inventory.getProducts(req.session.user.id);
    res.json(products);
};

// POST /add-product
const addProduct = async (req, res, next) => {
    try {
        const { name, price, stock, category, description, expiryDate, mfgDate, lowStockThreshold } = req.body;
        const image = req.file ? `/uploads/${req.file.filename}` : (req.body.existingImage || null);
        
        await inventory.saveProduct(name, price, stock, category, description, image, expiryDate, mfgDate, lowStockThreshold, req.session.user.id);
        res.status(200).json({ message: 'Product added' });
    } catch (err) { res.status(500).json({ message: 'Failed to save product' }); }
};

// PUT /products/:id — Edit a product
const updateProduct = async (req, res) => {
    const updateData = { ...req.body };
    if (req.file) {
        updateData.image = `/images/${req.file.filename}`;
    } else if (req.body.existingImage) {
        updateData.image = req.body.existingImage;
    }
    const updated = await inventory.updateProduct(req.params.id, updateData, req.session.user.id);
    if (updated) res.json(updated);
    else res.status(404).json({ message: 'Product not found' });
};

// POST /products/:id/sell — Sell (deduct stock) + emit Socket.io event
const sellProduct = async (req, res) => {
    const { qty } = req.body;
    const products = await inventory.getProducts(req.session.user.id);
    const product = products.find(p => p.id === req.params.id);

    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (product.stock < qty) return res.status(400).json({ message: 'Insufficient stock!' });

    const updated = await inventory.updateProduct(
        req.params.id,
        { stock: product.stock - qty, sold: (product.sold || 0) + qty },
        req.session.user.id
    );

    if (updated) {
        // Emit real-time update via Socket.io (attached to app)
        req.app.get('io').emit('stock-updated', { id: req.params.id, newStock: updated.stock });
        res.json({ message: 'Sale recorded!', newStock: updated.stock });
    } else {
        res.status(500).json({ message: 'Update failed' });
    }
};

// DELETE /products/:id — Delete a product
const deleteProduct = async (req, res) => {
    const success = await inventory.deleteProduct(req.params.id, req.session.user.id);
    if (success) res.json({ message: 'Product Deleted' });
    else res.status(404).json({ message: 'Product not found' });
};

// POST /analyze-image — Scan image using Google Gemini AI
const analyzeImage = async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No image uploaded' });
    
    try {
        if (!process.env.GEMINI_API_KEY) {
            // Mock response if the student hasn't put the API key in .env yet
            return res.json({ 
                name: "Scanned Product", 
                price: 99, 
                category: "General", 
                imagePath: `/images/${req.file.filename}`,
                isMock: true
            });
        }
        
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const imagePath = req.file.path;
        
        const prompt = `Analyze this product image. Extract the following information and format your response as a strict JSON object with EXACTLY these keys:
        - "name": (string, the product name or brand)
        - "price": (number, estimated price in INR. If not visible, estimate it or default to 0)
        - "category": (string, pick the best match from this list: Grocery, Spices, Dairy, Instant Food, Snacks, Beverages, TeaCoffee, Chocolates, PersonalCare, Cleaning, Pharma, Stationery, Electronics, General. Default to General)
        Output ONLY the JSON object, nothing else.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [
                prompt,
                {
                    inlineData: {
                        mimeType: req.file.mimetype,
                        data: fs.readFileSync(imagePath).toString("base64")
                    }
                }
            ]
        });

        let jsonText = response.text.trim();
        if (jsonText.startsWith('```json')) {
            jsonText = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();
        }
        
        const data = JSON.parse(jsonText);
        
        // Return the extracted data along with the path to the already-uploaded image
        data.imagePath = `/images/${req.file.filename}`;
        
        res.json(data);
    } catch (err) {
        console.error('AI Scan Error:', err);
        res.status(500).json({ message: 'AI Analysis failed. Please fill manually.' });
    }
};

module.exports = { 
    getDashboard, getProfile, getProducts, addProduct, 
    updateProduct, sellProduct, deleteProduct, analyzeImage,
    getOnboarding, postOnboarding, updateProfile,
    sendProfilePasswordOtp, updateProfilePassword
};
