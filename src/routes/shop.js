const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shopController');
const { isCustomerLoggedIn } = require('../middlewares/customerAuth');

router.get('/shop/:username', shopController.getStorefront);
router.get('/shop/:username/product/:productId', shopController.getProductDetail);

// Protected Customer Routes
router.post('/shop/:username/cart/add', isCustomerLoggedIn, shopController.addToCart);
router.get('/shop/:username/cart', isCustomerLoggedIn, shopController.getCart);
router.post('/shop/:username/cart/remove/:productId', isCustomerLoggedIn, shopController.removeFromCart);
router.post('/shop/:username/cart/update/:productId', isCustomerLoggedIn, shopController.updateCartQuantity);
router.post('/shop/:username/order/place', isCustomerLoggedIn, shopController.placeOrder);
router.get('/shop/:username/orders', isCustomerLoggedIn, shopController.getCustomerOrders);
router.get('/shop/:username/order/:orderId', isCustomerLoggedIn, shopController.getOrderTracking);
router.post('/shop/:username/order/:orderId/cancel', isCustomerLoggedIn, shopController.cancelOrderCustomer);

module.exports = router;
