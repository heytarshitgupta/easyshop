const Customer = require('../models/Customer');
const User = require('../models/User');
const Order = require('../models/Order');
const bcrypt = require('bcrypt');

// GET /customer/dashboard
const getDashboard = async (req, res) => {
    try {
        const customer = await Customer.findById(req.session.customerId).populate('joinedShops', 'username businessCategory address inviteCode');
        const orders = await Order.find({ customerId: req.session.customerId });
        const totalOrders = orders.length;
        const totalSpent = orders
            .filter(o => o.status !== 'cancelled')
            .reduce((acc, o) => acc + o.totalAmount, 0);
        const pendingOrders = orders.filter(o => o.status === 'pending').length;
        res.render('customer/dashboard', {
            customer,
            totalOrders,
            totalSpent,
            pendingOrders,
            joinedShops: customer.joinedShops || [],
            activePage: 'dashboard',
            joinError: null,
            joinSuccess: null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// POST /customer/join-shop
const joinShop = async (req, res) => {
    try {
        const { inviteCode } = req.body;
        const customer = await Customer.findById(req.session.customerId).populate('joinedShops', 'username businessCategory address inviteCode');
        const orders = await Order.find({ customerId: req.session.customerId });
        const totalOrders = orders.length;
        const totalSpent = orders
            .filter(o => o.status !== 'cancelled')
            .reduce((a, o) => a + o.totalAmount, 0);
        const pendingOrders = orders.filter(o => o.status === 'pending').length;

        const shop = await User.findOne({ inviteCode: inviteCode.trim().toUpperCase() });

        const renderDash = (joinError, joinSuccess) => res.render('customer/dashboard', {
            customer,
            totalOrders,
            totalSpent,
            pendingOrders,
            joinedShops: customer.joinedShops || [],
            activePage: 'dashboard',
            joinError,
            joinSuccess
        });

        if (!shop) return renderDash('Invalid invite code', null);

        const alreadyJoined = customer.joinedShops.some(s => s._id.toString() === shop._id.toString());
        if (alreadyJoined) return renderDash('You have already joined this shop!', null);

        await Customer.findByIdAndUpdate(req.session.customerId, { $push: { joinedShops: shop._id } });
        customer.joinedShops.push(shop);
        renderDash(null, `Successfully joined ${shop.username}!`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// POST /customer/leave-shop
const leaveShop = async (req, res) => {
    try {
        const shopId = req.params.shopId || req.body.shopId;
        if (!shopId) return res.status(400).send('Shop ID is required');
        await Customer.findByIdAndUpdate(req.session.customerId, { $pull: { joinedShops: shopId } });
        res.redirect('/customer/profile');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// GET /customer/orders
const getOrders = async (req, res) => {
    try {
        const customer = await Customer.findById(req.session.customerId);
        const statusFilter = req.query.status;
        const shopFilter = req.query.shop;
        const query = { customerId: req.session.customerId };
        if (statusFilter && statusFilter !== 'all') query.status = statusFilter;
        if (shopFilter) query.shopId = shopFilter;
        const orders = await Order.find(query).populate('shopId', 'username').sort({ createdAt: -1 });
        res.render('customer/orders', { 
            customer, 
            orders, 
            currentFilter: statusFilter || 'all', 
            currentShop: shopFilter || null,
            activePage: 'orders' 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// GET /customer/profile
const getProfile = async (req, res) => {
    try {
        const customer = await Customer.findById(req.session.customerId).populate('joinedShops', 'username businessCategory address');
        const orders = await Order.find({ customerId: req.session.customerId });
        res.render('customer/profile', {
            customer,
            totalOrders: orders.length,
            totalSpent: orders.filter(o => o.status !== 'cancelled').reduce((a, o) => a + o.totalAmount, 0),
            activePage: 'profile',
            success: null,
            error: null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// POST /customer/profile/update
const updateProfile = async (req, res) => {
    try {
        const { name, phone } = req.body;
        await Customer.findByIdAndUpdate(req.session.customerId, { name, phone });
        const customer = await Customer.findById(req.session.customerId).populate('joinedShops', 'username businessCategory address');
        const orders = await Order.find({ customerId: req.session.customerId });
        res.render('customer/profile', {
            customer,
            totalOrders: orders.length,
            totalSpent: orders.filter(o => o.status !== 'cancelled').reduce((a, o) => a + o.totalAmount, 0),
            activePage: 'profile',
            success: 'Profile updated successfully!',
            error: null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// POST /customer/profile/change-password
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const customer = await Customer.findById(req.session.customerId).populate('joinedShops', 'username businessCategory address');
        const isMatch = await bcrypt.compare(currentPassword, customer.password);
        const orders = await Order.find({ customerId: req.session.customerId });
        const renderProfile = (success, error) => res.render('customer/profile', {
            customer, totalOrders: orders.length,
            totalSpent: orders.filter(o => o.status !== 'cancelled').reduce((a, o) => a + o.totalAmount, 0),
            activePage: 'profile', success, error
        });
        if (!isMatch) return renderProfile(null, 'Current password is incorrect.');
        customer.password = await bcrypt.hash(newPassword, 10);
        await customer.save();
        renderProfile('Password changed successfully!', null);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

module.exports = { getDashboard, joinShop, leaveShop, getOrders, getProfile, updateProfile, changePassword };
