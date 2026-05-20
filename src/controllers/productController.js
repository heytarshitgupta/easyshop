const inventory = require('../services/inventory');
const User = require('../models/User');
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
        const Customer = require('../models/Customer');
        const Order = require('../models/Order');
        const User = require('../models/User');

        const sellerId = req.session.user.id;
        const products = await inventory.getProducts(sellerId);
        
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

        // Fetch seller's invite code
        const seller = await User.findById(sellerId).select('inviteCode');

        // Fetch customers who joined this shop
        const customers = await Customer.find({ joinedShops: sellerId }).select('name email phone createdAt').lean();
        // For each customer, get order stats
        for (let c of customers) {
            const custOrders = await Order.find({ customerId: c._id, shopId: sellerId });
            c.totalOrders = custOrders.length;
            c.totalRevenue = custOrders.reduce((acc, o) => acc + o.totalAmount, 0);
        }

        // Fetch orders for this seller
        const orders = await Order.find({ shopId: sellerId })
            .populate('customerId', 'name email phone')
            .sort({ createdAt: -1 })
            .lean();
        
        res.render('dashboard', {
            username: req.session.user.username,
            products,
            notifications,
            inviteCode: seller.inviteCode,
            customers,
            orders,
            shopId: sellerId
        });
    } catch (err) {
        next(err);
    }
};

// GET /profile — User profile and stats
const getProfile = async (req, res, next) => {
    try {
        const User = require('../models/User');
        const Customer = require('../models/Customer');
        const Order = require('../models/Order');
        const user = await User.findById(req.session.user.id);
        const sellerId = req.session.user.id;
        
        const products = await inventory.getProducts(sellerId);
        const totalInventory = products.reduce((acc, p) => acc + p.stock, 0);
        const totalValue = products.reduce((acc, p) => acc + (p.price * p.stock), 0);
        const totalSold = products.reduce((acc, p) => acc + (p.sold || 0), 0);
        
        const totalOrders = await Order.countDocuments({ shopId: sellerId });
        const totalCustomers = await Customer.countDocuments({ joinedShops: sellerId });
        const revenueAgg = await Order.aggregate([
            { $match: { shopId: new (require('mongoose').Types.ObjectId)(sellerId) } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]).catch(() => []);
        const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].total : 0;
        
        const customers = await Customer.find({ joinedShops: sellerId }).select('name email phone createdAt').lean();
        for (let c of customers) {
            const custOrders = await Order.find({ customerId: c._id, shopId: sellerId });
            c.totalOrders = custOrders.length;
            c.totalRevenue = custOrders.reduce((acc, o) => acc + o.totalAmount, 0);
        }

        const orders = await Order.find({ shopId: sellerId })
            .populate('customerId', 'name email phone')
            .sort({ createdAt: -1 })
            .lean();

        res.render('profile', { 
            user,
            products,
            customers,
            orders,
            productsCount: products.length,
            totalInventory,
            totalValue,
            totalSold,
            totalOrders,
            totalCustomers,
            totalRevenue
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
        
        res.redirect('/seller/profile');
    } catch (err) {
        console.error(err);
        res.redirect('/seller/profile');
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
        
        res.redirect('/seller/dashboard');
    } catch (err) {
        console.error(err);
        res.redirect('/seller/dashboard');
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
        const image = req.file ? `/images/${req.file.filename}` : (req.body.existingImage || null);
        
        await inventory.saveProduct(name, price, stock, category, description, image, expiryDate, mfgDate, lowStockThreshold, req.session.user.id);
        res.status(200).json({ message: 'Product added' });
    } catch (err) { res.status(500).json({ message: 'Failed to save product' }); }
};

// PUT /products/:id — Edit a product
const updateProduct = async (req, res) => {
    try {
        const updateData = { ...req.body };
        if (req.file) {
            updateData.image = `/images/${req.file.filename}`;
        } else if (req.body.existingImage) {
            updateData.image = req.body.existingImage;
        }
        // Remove the 'existingImage' field — it's not a real schema field
        delete updateData.existingImage;

        const updated = await inventory.updateProduct(req.params.id, updateData, req.session.user.id);
        if (updated) res.json({ message: 'Updated!', product: updated });
        else res.status(404).json({ message: 'Product not found or update unauthorized' });
    } catch (err) {
        console.error('Update error:', err);
        res.status(500).json({ message: 'Server error during update' });
    }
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
        { stock: product.stock - qty, sold: (product.sold || 0) + qty }
    );

    if (updated) {
        req.app.get('io').emit('stock-updated', { id: req.params.id, newStock: updated.stock });
        res.json({ message: 'Sale recorded!', newStock: updated.stock });
    } else {
        res.status(500).json({ message: 'Update failed' });
    }
};

// DELETE /products/:id — Delete a product
const deleteProduct = async (req, res) => {
    try {
        const success = await inventory.deleteProduct(req.params.id, req.session.user.id);
        if (success) res.json({ message: 'Product Deleted' });
        else res.status(404).json({ message: 'Product not found or unauthorized' });
    } catch (err) {
        console.error('Delete error:', err);
        res.status(500).json({ message: 'Server error during deletion' });
    }
};

// POST /analyze-image — Scan image using Google Gemini AI
const analyzeImage = async (req, res) => {
    if (!req.file) return res.status(400).json({ message: 'No image uploaded' });
    
    const imagePath = `/images/${req.file.filename}`;

    // If no API key configured, return mock immediately
    if (!process.env.GEMINI_API_KEY) {
        return res.json({ 
            name: '', price: 0, category: 'General', 
            imagePath, isMock: true,
            mockReason: 'No API key configured'
        });
    }
    
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        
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
                        data: fs.readFileSync(req.file.path).toString("base64")
                    }
                }
            ]
        });

        let jsonText = response.text.trim();
        if (jsonText.startsWith('```json')) {
            jsonText = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();
        }
        
        const data = JSON.parse(jsonText);
        data.imagePath = imagePath;
        res.json(data);

    } catch (err) {
        console.error('AI Scan Error:', err.message);

        // Graceful fallback: quota exceeded or service down → return mock with uploaded image
        const errMsg = err.message || '';
        const isQuotaOrUnavailable = errMsg.includes('429') || errMsg.includes('quota') || 
                                     errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('503');

        if (isQuotaOrUnavailable) {
            // Still return the uploaded image path so it's not lost
            return res.json({ 
                name: '', price: 0, category: 'General',
                imagePath,
                isMock: true,
                mockReason: 'AI quota exhausted — image uploaded, please fill details manually'
            });
        }

        res.status(500).json({ message: 'AI Analysis failed. Please fill manually.' });
    }
};

module.exports = { 
    getDashboard, getProfile, getProducts, addProduct, 
    updateProduct, sellProduct, deleteProduct, analyzeImage,
    getOnboarding, postOnboarding, updateProfile,
    sendProfilePasswordOtp, updateProfilePassword
};
