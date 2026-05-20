const express = require('express');
const router = express.Router();
const ordersController = require('../controllers/ordersController');
const { isAuthenticated } = require('../middlewares/authMiddleware');

router.get('/', isAuthenticated, ordersController.getShopOrders);
router.post('/:orderId/status', isAuthenticated, ordersController.updateOrderStatus);

module.exports = router;
