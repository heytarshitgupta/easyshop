const Admin = require('../models/Admin');
const User = require('../models/User');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Feedback = require('../models/Feedback');
const prisma = require('../config/prismaClient');
const bcrypt = require('bcrypt');

// GET /admin/login
const getLogin = (req, res) => {
    if (req.session.adminId) return res.redirect('/admin/dashboard');
    res.render('admin/login', { error: null });
};

// POST /admin/login
const postLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const admin = await Admin.findOne({ email: email.toLowerCase() });
        if (!admin) {
            return res.render('admin/login', { error: 'Invalid email or password.' });
        }
        
        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
            return res.render('admin/login', { error: 'Invalid email or password.' });
        }
        
        req.session.adminId = admin._id;
        
        const returnTo = req.session.returnTo || '/admin/dashboard';
        delete req.session.returnTo;
        res.redirect(returnTo);
    } catch (err) {
        console.error(err);
        res.render('admin/login', { error: 'An error occurred during login.' });
    }
};

// GET /admin/logout
const logout = (req, res) => {
    req.session.destroy((err) => {
        if (err) console.error('Error destroying admin session:', err);
        res.redirect('/');
    });
};

// GET /admin/dashboard
const getDashboard = async (req, res) => {
    try {
        const totalSellers = await User.countDocuments();
        const totalCustomers = await Customer.countDocuments();
        const totalOrders = await Order.countDocuments();
        const pendingReports = await Feedback.countDocuments({ status: 'pending' });
        
        // Fetch Total Revenue from PostgreSQL (Prisma)
        let totalRevenue = 0;
        try {
            const revenueResult = await prisma.salesLog.aggregate({
                _sum: { amount: true }
            });
            totalRevenue = revenueResult._sum.amount || 0;
        } catch (prismaErr) {
            console.error('Error aggregating postgres total revenue:', prismaErr);
        }
        
        // Latest 5 orders
        const recentOrders = await Order.find()
            .populate('customerId', 'name')
            .populate('shopId', 'username')
            .sort({ createdAt: -1 })
            .limit(5);
            
        // Latest 5 registrations (Recent Customers)
        const recentCustomers = await Customer.find()
            .sort({ createdAt: -1 })
            .limit(5);
            
        // Latest 5 registrations (Recent Sellers)
        const recentSellers = await User.find()
            .sort({ createdAt: -1 })
            .limit(5);
            
        // Combined activity feed
        const activities = [];
        recentOrders.forEach(o => {
            activities.push({
                type: 'order',
                title: `Order #${o._id.toString().slice(-6).toUpperCase()} placed by ${o.customerId ? o.customerId.name : 'Customer'} at ${o.shopId ? o.shopId.username : 'Shop'}`,
                amount: `₹${o.totalAmount}`,
                date: o.createdAt
            });
        });
        recentCustomers.forEach(c => {
            activities.push({
                type: 'customer_reg',
                title: `New Customer registered: ${c.name}`,
                amount: 'Customer',
                date: c.createdAt
            });
        });
        recentSellers.forEach(s => {
            activities.push({
                type: 'seller_reg',
                title: `New Shopkeeper registered: ${s.username}`,
                amount: s.businessCategory || 'Seller',
                date: s.createdAt
            });
        });
        
        // Sort activity feed by date descending, limit to 10 items
        activities.sort((a, b) => b.date - a.date);
        const recentActivities = activities.slice(0, 10);
        
        res.render('admin/dashboard', {
            activePage: 'dashboard',
            title: 'Admin Dashboard',
            totalSellers,
            totalCustomers,
            totalOrders,
            pendingReports,
            totalRevenue,
            recentActivities
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// GET /admin/sellers
const getSellers = async (req, res) => {
    try {
        const { search } = req.query;
        let query = {};
        if (search) {
            query = {
                $or: [
                    { username: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } }
                ]
            };
        }
        
        const sellers = await User.find(query).sort({ createdAt: -1 });
        
        // Decorate with orders & customer metrics
        const decoratedSellers = await Promise.all(sellers.map(async (seller) => {
            const customerCount = await Customer.countDocuments({ joinedShops: seller._id });
            const orderCount = await Order.countDocuments({ shopId: seller._id });
            return {
                ...seller.toObject(),
                customerCount,
                orderCount
            };
        }));
        
        res.render('admin/sellers', {
            activePage: 'sellers',
            title: 'Manage Sellers',
            sellers: decoratedSellers,
            search: search || ''
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// POST /admin/sellers/:id/block
const blockSeller = async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.params.id, { isBlocked: true });
        res.redirect('/admin/sellers');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// POST /admin/sellers/:id/unblock
const unblockSeller = async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.params.id, { isBlocked: false });
        res.redirect('/admin/sellers');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// GET /admin/sellers/:id
const getSellerDetails = async (req, res) => {
    try {
        const seller = await User.findById(req.params.id);
        if (!seller) return res.status(404).send('Seller not found');
        
        const products = await Product.find({ userId: seller._id }).sort({ name: 1 });
        const orders = await Order.find({ shopId: seller._id }).populate('customerId', 'name email').sort({ createdAt: -1 });
        const customers = await Customer.find({ joinedShops: seller._id }).sort({ createdAt: -1 });
        
        // Revenue count from PostgreSQL
        let revenue = 0;
        try {
            const revRes = await prisma.salesLog.aggregate({
                where: { shopId: seller._id.toString() },
                _sum: { amount: true }
            });
            revenue = revRes._sum.amount || 0;
        } catch (prismaErr) {
            console.error('Error fetching shop revenue:', prismaErr);
        }
        
        res.render('admin/sellerDetails', {
            activePage: 'sellers',
            title: `Seller Details - ${seller.username}`,
            seller,
            products,
            orders,
            customers,
            revenue
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// GET /admin/customers
const getCustomers = async (req, res) => {
    try {
        const { search } = req.query;
        let query = {};
        if (search) {
            query = {
                $or: [
                    { name: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } }
                ]
            };
        }
        
        const customers = await Customer.find(query).sort({ createdAt: -1 });
        
        const decoratedCustomers = await Promise.all(customers.map(async (cust) => {
            const orders = await Order.find({ customerId: cust._id });
            const totalSpent = orders.reduce((acc, o) => acc + o.totalAmount, 0);
            return {
                ...cust.toObject(),
                orderCount: orders.length,
                totalSpent
            };
        }));
        
        res.render('admin/customers', {
            activePage: 'customers',
            title: 'Manage Customers',
            customers: decoratedCustomers,
            search: search || ''
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// POST /admin/customers/:id/block
const blockCustomer = async (req, res) => {
    try {
        await Customer.findByIdAndUpdate(req.params.id, { isBlocked: true });
        res.redirect('/admin/customers');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// POST /admin/customers/:id/unblock
const unblockCustomer = async (req, res) => {
    try {
        await Customer.findByIdAndUpdate(req.params.id, { isBlocked: false });
        res.redirect('/admin/customers');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// GET /admin/customers/:id
const getCustomerDetails = async (req, res) => {
    try {
        const customer = await Customer.findById(req.params.id);
        if (!customer) return res.status(404).send('Customer not found');
        
        const orders = await Order.find({ customerId: customer._id }).populate('shopId', 'username').sort({ createdAt: -1 });
        const joinedShops = await User.find({ _id: { $in: customer.joinedShops } }).sort({ username: 1 });
        
        res.render('admin/customerDetails', {
            activePage: 'customers',
            title: `Customer Details - ${customer.name}`,
            customer,
            orders,
            joinedShops
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// GET /admin/orders
const getOrders = async (req, res) => {
    try {
        const { status, seller, startDate, endDate } = req.query;
        let query = {};
        
        if (status && status !== 'all') {
            query.status = status;
        }
        if (seller && seller !== 'all') {
            query.shopId = seller;
        }
        if (startDate || endDate) {
            query.createdAt = {};
            if (startDate) {
                query.createdAt.$gte = new Date(startDate);
            }
            if (endDate) {
                // set to end of that day
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                query.createdAt.$lte = end;
            }
        }
        
        const orders = await Order.find(query)
            .populate('customerId', 'name email')
            .populate('shopId', 'username')
            .sort({ createdAt: -1 });
            
        const allSellers = await User.find().sort({ username: 1 });
        
        res.render('admin/orders', {
            activePage: 'orders',
            title: 'Orders Overview',
            orders,
            sellers: allSellers,
            selectedStatus: status || 'all',
            selectedSeller: seller || 'all',
            startDate: startDate || '',
            endDate: endDate || ''
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// GET /admin/reports
const getReports = async (req, res) => {
    try {
        const { filter } = req.query; // 'all', 'pending', 'resolved', 'feedback', 'reports'
        let query = {};
        
        if (filter === 'pending') query.status = 'pending';
        else if (filter === 'resolved') query.status = 'resolved';
        else if (filter === 'feedback') query.type = 'feedback';
        else if (filter === 'reports') query.type = 'report';
        
        const feedbacks = await Feedback.find(query).sort({ createdAt: -1 });
        
        // Manual decoration to map fromType ref to correct name
        const decoratedReports = await Promise.all(feedbacks.map(async (fb) => {
            let fromName = 'Unknown User';
            let fromEmail = '';
            if (fb.fromType === 'seller') {
                const user = await User.findById(fb.fromId);
                if (user) {
                    fromName = user.username;
                    fromEmail = user.email;
                }
            } else if (fb.fromType === 'customer') {
                const cust = await Customer.findById(fb.fromId);
                if (cust) {
                    fromName = cust.name;
                    fromEmail = cust.email;
                }
            }
            return {
                ...fb.toObject(),
                fromName,
                fromEmail
            };
        }));
        
        res.render('admin/reports', {
            activePage: 'reports',
            title: 'Reports & Feedback',
            reports: decoratedReports,
            selectedFilter: filter || 'all'
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

// POST /admin/reports/:id/resolve
const resolveReport = async (req, res) => {
    try {
        await Feedback.findByIdAndUpdate(req.params.id, { status: 'resolved' });
        
        // Respond with JSON if requested via AJAX or redirect otherwise
        if (req.xhr || req.headers.accept.indexOf('json') > -1) {
            return res.json({ success: true, message: 'Status updated to Resolved!' });
        }
        res.redirect('/admin/reports');
    } catch (err) {
        console.error(err);
        if (req.xhr || req.headers.accept.indexOf('json') > -1) {
            return res.status(500).json({ success: false, message: 'Server Error' });
        }
        res.status(500).send('Server Error');
    }
};

module.exports = {
    getLogin,
    postLogin,
    logout,
    getDashboard,
    getSellers,
    blockSeller,
    unblockSeller,
    getSellerDetails,
    getCustomers,
    blockCustomer,
    unblockCustomer,
    getCustomerDetails,
    getOrders,
    getReports,
    resolveReport
};
