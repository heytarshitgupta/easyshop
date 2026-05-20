const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const User = require('../models/User');
const { logSale } = require('../services/analyticsService');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const getShopOrders = async (req, res) => {
    try {
        const orders = await Order.find({ shopId: req.session.user.id })
            .populate('customerId', 'name email phone')
            .sort({ createdAt: -1 });
        
        res.render('orders/index', {
            username: req.session.user.username,
            shopId: req.session.user.id,
            orders
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error loading orders');
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status } = req.body;

        const order = await Order.findOne({ _id: orderId, shopId: req.session.user.id }).populate('customerId');

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        const oldStatus = order.status;
        order.status = status;

        const allowedDeductStatuses = ['confirmed', 'ready', 'delivered'];
        const allowedRestoreStatuses = ['cancelled', 'pending'];

        // If status is updated to confirmed/ready/delivered AND stock was not deducted yet
        if (allowedDeductStatuses.includes(status) && !order.stockDeducted) {
            for (let item of order.items) {
                const product = await Product.findById(item.productId);
                if (product) {
                    product.stock -= item.quantity;
                    product.sold = (product.sold || 0) + item.quantity;
                    await product.save();
                }

                // Log sale in PostgreSQL via Prisma analyticsService
                const shop = await User.findById(order.shopId);
                await logSale({
                    shopId: order.shopId.toString(),
                    shopName: shop ? shop.username : 'Unknown Seller',
                    productName: item.productName,
                    quantity: item.quantity,
                    amount: item.price * item.quantity,
                    orderId: order._id.toString()
                });
            }
            order.stockDeducted = true;
        }

        // If status is updated to cancelled/pending AND stock was previously deducted
        if (allowedRestoreStatuses.includes(status) && order.stockDeducted) {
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
            // Remove the sales logs from PostgreSQL since the order is no longer in completed state
            const prisma = require('../config/prismaClient');
            try {
                await prisma.salesLog.deleteMany({
                    where: { orderId: order._id.toString() }
                });
            } catch (err) {
                console.error('Error deleting sales logs:', err);
            }
            order.stockDeducted = false;
        }

        await order.save();

        // Emit Socket.io event to customer
        req.app.get('io').to(`order:${orderId}`).emit('orderStatusUpdated', { status });

        // Send Email to Customer
        if (process.env.EMAIL_USER && process.env.EMAIL_PASS && order.customerId.email) {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: order.customerId.email,
                subject: `EasyShop - Order ${status.toUpperCase()}`,
                text: `Hello ${order.customerId.name},\n\nYour order status has been updated to: ${status.toUpperCase()}.\n\nTotal: ₹${order.totalAmount}\n\nThank you for shopping!`
            });
        }

        res.redirect('/seller/orders');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating order status');
    }
};

module.exports = {
    getShopOrders,
    updateOrderStatus
};
