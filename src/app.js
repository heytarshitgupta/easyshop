require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const path = require('path');
const connectDB = require('./config/db');
const passport = require('./config/passport'); 

// ROUTES 
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const shopRoutes = require('./routes/shop');
const customerAuthRoutes = require('./routes/customerAuth');
const orderRoutes = require('./routes/orders');
const settingsRoutes = require('./routes/settings');
const feedbackRoutes = require('./routes/feedback');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.set('io', io);
connectDB();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// MIDDLEWARE STACK 

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Cookies
app.use(session({
    secret: process.env.SESSION_SECRET || 'easyshop-secret-key',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
    cookie: {
        maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
        httpOnly: true,
        secure: false // true only in production with HTTPS
    }
}));

// Application-level: Global Request Logger
app.use((req, res, next) => {
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
    next();
});

// Passport.js: Initialize AFTER session middleware (passport uses session)
app.use(passport.initialize());
app.use(passport.session());

// ─── ROUTES ───────────────────────────────────────────────────────────────────

// Root — show landing page or redirect if already logged in
app.get('/', (req, res) => {
    if (req.session.user) return res.redirect('/seller/dashboard');
    if (req.session.customerId) return res.redirect('/customer/dashboard');
    if (req.session.adminId) return res.redirect('/admin/dashboard');
    res.render('index');
});

// Mount routers — SELLER routes under /seller prefix
app.use('/seller', authRoutes);     
app.use('/seller', productRoutes);  
app.use('/seller/orders', orderRoutes);
app.use('/seller/settings', settingsRoutes);

// PUBLIC shop routes (no prefix change)
app.use('/', shopRoutes);
app.use('/customer', customerAuthRoutes);
app.use('/feedback', feedbackRoutes);
app.use('/admin', adminRoutes);

// ─── SOCKET.IO ────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);
    
    socket.on('joinOrderRoom', (orderId) => {
        socket.join(`order:${orderId}`);
    });

    socket.on('joinShopRoom', (shopId) => {
        socket.join(`shop:${shopId}`);
    });

    socket.on('disconnect', () => console.log(`❌ Client disconnected: ${socket.id}`));
});

const errorMiddleware = require('./middlewares/errorMiddleware');
app.use(errorMiddleware);

module.exports = { app, server };
