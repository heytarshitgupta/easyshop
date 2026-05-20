const User = require('../models/User');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const { logSale } = require('../services/analyticsService');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const getStorefront = async (req, res) => {
    try {
        const { username } = req.params;
        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).send('Shop not found');

        // Customer must be logged in
        if (!req.session.customerId) {
            req.session.returnTo = req.originalUrl;
            return res.redirect('/customer/login');
        }

        // Customer must have joined this shop
        const customer = await Customer.findById(req.session.customerId);
        const hasJoined = customer.joinedShops.some(s => s.toString() === shop._id.toString());
        if (!hasJoined) {
            return res.render('shop/notJoined', { shop });
        }

        const products = await Product.find({ userId: shop._id });
        let cartCount = 0;
        const cart = await Cart.findOne({ customerId: req.session.customerId, shopId: shop._id });
        if (cart) cartCount = cart.items.reduce((acc, item) => acc + item.quantity, 0);

        res.render('shop/storefront', { shop, products, cartCount, customerId: req.session.customerId });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

const getProductDetail = async (req, res) => {
    try {
        const { username, productId } = req.params;
        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).send('Shop not found');

        const product = await Product.findOne({ _id: productId, userId: shop._id });
        if (!product) return res.status(404).send('Product not found');

        let cartCount = 0;
        if (req.session.customerId) {
            const cart = await Cart.findOne({ customerId: req.session.customerId, shopId: shop._id });
            if (cart) {
                cartCount = cart.items.reduce((acc, item) => acc + item.quantity, 0);
            }
        }

        res.render('shop/product', {
            shop,
            product,
            cartCount,
            customerId: req.session.customerId
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

const addToCart = async (req, res) => {
    try {
        const { username } = req.params;
        const { productId, quantity } = req.body;
        const parsedQuantity = parseInt(quantity) || 1;

        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).json({ message: 'Shop not found' });

        const product = await Product.findOne({ _id: productId, userId: shop._id });
        if (!product) return res.status(404).json({ message: 'Product not found' });
        
        if (product.stock < parsedQuantity) {
            return res.status(400).json({ message: 'Not enough stock available' });
        }

        let cart = await Cart.findOne({ customerId: req.session.customerId, shopId: shop._id });
        
        if (!cart) {
            cart = new Cart({
                customerId: req.session.customerId,
                shopId: shop._id,
                items: [{
                    productId,
                    productName: product.name,
                    price: product.price,
                    quantity: parsedQuantity,
                    image: product.image
                }]
            });
        } else {
            const itemIndex = cart.items.findIndex(p => p.productId.toString() === productId);
            if (itemIndex > -1) {
                cart.items[itemIndex].quantity += parsedQuantity;
            } else {
                cart.items.push({
                    productId,
                    productName: product.name,
                    price: product.price,
                    quantity: parsedQuantity,
                    image: product.image
                });
            }
        }

        await cart.save();
        res.redirect(req.headers.referer || `/shop/${username}`);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
};

const getCart = async (req, res) => {
    try {
        const { username } = req.params;
        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).send('Shop not found');

        const cart = await Cart.findOne({ customerId: req.session.customerId, shopId: shop._id });
        
        let totalAmount = 0;
        let items = [];
        if (cart) {
            items = cart.items;
            totalAmount = items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
        }

        res.render('shop/cart', {
            shop,
            items,
            totalAmount,
            customerId: req.session.customerId
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

const removeFromCart = async (req, res) => {
    try {
        const { username, productId } = req.params;
        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).send('Shop not found');

        const cart = await Cart.findOne({ customerId: req.session.customerId, shopId: shop._id });
        if (cart) {
            cart.items = cart.items.filter(item => item.productId.toString() !== productId);
            await cart.save();
        }

        res.redirect(`/shop/${username}/cart`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

const updateCartQuantity = async (req, res) => {
    try {
        const { username, productId } = req.params;
        const { action } = req.body;
        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).send('Shop not found');

        const product = await Product.findOne({ _id: productId, userId: shop._id });
        if (!product) return res.status(404).send('Product not found');

        const cart = await Cart.findOne({ customerId: req.session.customerId, shopId: shop._id });
        if (cart) {
            const itemIndex = cart.items.findIndex(p => p.productId.toString() === productId);
            if (itemIndex > -1) {
                let currentQty = cart.items[itemIndex].quantity;
                if (action === 'inc') {
                    if (product.stock > currentQty) {
                        cart.items[itemIndex].quantity += 1;
                    }
                } else if (action === 'dec') {
                    if (currentQty > 1) {
                        cart.items[itemIndex].quantity -= 1;
                    }
                }
                await cart.save();
            }
        }
        res.redirect(`/shop/${username}/cart`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

const placeOrder = async (req, res) => {
    try {
        const { username } = req.params;
        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).send('Shop not found');

        const customer = await Customer.findById(req.session.customerId);
        const cart = await Cart.findOne({ customerId: req.session.customerId, shopId: shop._id });

        if (!cart || cart.items.length === 0) {
            return res.status(400).send('Cart is empty');
        }

        let totalAmount = 0;
        // Verify stock is sufficient for checkout (without deducting yet)
        for (let item of cart.items) {
            const product = await Product.findById(item.productId);
            if (!product || product.stock < item.quantity) {
                return res.status(400).send(`Item ${item.productName} is out of stock or insufficient quantity.`);
            }
            totalAmount += (item.price * item.quantity);
        }

        // Apply discount code if provided
        let discountCode = (req.body.discountCode || '').trim().toUpperCase();
        let discountAmount = 0;
        if (discountCode) {
            if (discountCode === 'EASY50') {
                discountAmount = 50;
            } else if (discountCode === 'EASY10') {
                discountAmount = Math.round(totalAmount * 0.10);
            } else if (discountCode === 'WELCOME') {
                discountAmount = Math.round(totalAmount * 0.20);
            }
            // Sanity check
            if (discountAmount >= totalAmount) {
                discountAmount = 0;
                discountCode = '';
            }
        }
        const finalTotal = totalAmount - discountAmount;

        // Create Order in PENDING status
        const order = new Order({
            customerId: customer._id,
            shopId: shop._id,
            items: cart.items.map(item => ({
                productId: item.productId,
                productName: item.productName,
                quantity: item.quantity,
                price: item.price
            })),
            totalAmount: finalTotal,
            discountCode,
            discountAmount,
            paymentMethod: 'cod',
            status: 'pending',
            stockDeducted: false
        });

        await order.save();

        // Clear Cart
        await Cart.findOneAndDelete({ _id: cart._id });

        // Emit Socket.io Event to Shopkeeper
        req.app.get('io').to(`shop:${shop._id}`).emit('newOrder', { 
            orderId: order._id,
            customerName: customer.name,
            totalAmount: order.totalAmount
        });

        // Send Emails
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
            // To Customer
            transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: customer.email,
                subject: `EasyShop - Order Confirmation from ${shop.username}`,
                text: `Hello ${customer.name},\n\nYour order has been placed successfully!\nOrder ID: ${order._id}\nTotal: ₹${order.totalAmount}\n\nThank you for shopping!`
            }).catch(e => console.log('Email to customer failed:', e));

            // To Shopkeeper
            if (shop.email) {
                transporter.sendMail({
                    from: process.env.EMAIL_USER,
                    to: shop.email,
                    subject: `EasyShop - New Order Received`,
                    text: `Hello ${shop.username},\n\nYou have received a new order from ${customer.name}.\nOrder ID: ${order._id}\nTotal: ₹${order.totalAmount}\n\nPlease check your dashboard.`
                }).catch(e => console.log('Email to shopkeeper failed:', e));
            }
        }

        res.redirect(`/shop/${username}/order/${order._id}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

const getCustomerOrders = async (req, res) => {
    try {
        const { username } = req.params;
        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).send('Shop not found');

        const orders = await Order.find({ customerId: req.session.customerId, shopId: shop._id })
            .sort({ createdAt: -1 });

        res.render('shop/orders', {
            shop,
            orders,
            customerId: req.session.customerId
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

const getOrderTracking = async (req, res) => {
    try {
        const { username, orderId } = req.params;
        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).send('Shop not found');

        const order = await Order.findOne({ _id: orderId, customerId: req.session.customerId, shopId: shop._id });
        if (!order) return res.status(404).send('Order not found');

        res.render('shop/orderTracking', {
            shop,
            order,
            customerId: req.session.customerId
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

const cancelOrderCustomer = async (req, res) => {
    try {
        const { username, orderId } = req.params;
        const { cancelReason } = req.body;

        const shop = await User.findOne({ username });
        if (!shop) return res.status(404).send('Shop not found');

        const order = await Order.findOne({ _id: orderId, customerId: req.session.customerId, shopId: shop._id });
        if (!order) return res.status(404).send('Order not found');

        // Can only cancel pending, confirmed, or ready orders (not delivered or already cancelled)
        if (order.status === 'delivered' || order.status === 'cancelled') {
            return res.status(400).send('Order cannot be cancelled at this stage.');
        }

        order.status = 'cancelled';
        order.cancelReason = cancelReason;

        // Restore stock if previously deducted
        if (order.stockDeducted) {
            for (let item of order.items) {
                const product = await Product.findById(item.productId);
                if (product) {
                    product.stock += item.quantity;
                    if (product.sold >= item.quantity) {
                        product.sold -= item.quantity;
                    } else {
                        product.sold = 0;
                    }
                    await product.save();
                }
            }
            order.stockDeducted = false;
        }

        await order.save();

        // Emit Socket.io event to tracking room
        req.app.get('io').to(`order:${orderId}`).emit('orderStatusUpdated', { status: 'cancelled' });

        // Send Email to Seller
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS && shop.email) {
            transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: shop.email,
                subject: `EasyShop - Order Cancelled by Customer`,
                text: `Hello ${shop.username},\n\nOrder #${order._id.toString().toUpperCase()} has been cancelled by the customer.\n\nReason: ${cancelReason}\n\nStock has been automatically restored to inventory.`
            }).catch(e => console.log('Cancellation email failed:', e));
        }

        res.redirect(`/shop/${username}/order/${orderId}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
};

module.exports = {
    getStorefront,
    getProductDetail,
    addToCart,
    getCart,
    removeFromCart,
    updateCartQuantity,
    placeOrder,
    getCustomerOrders,
    getOrderTracking,
    cancelOrderCustomer
};
