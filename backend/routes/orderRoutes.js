const router = require('express').Router();
const { protect, admin } = require('../middleware/authAdminMiddleware');
const controller = require('../controllers/orderController');

router.get('/', protect, controller.getOrders);
router.get('/:id/invoice', protect, controller.downloadInvoice);
router.get('/:id', protect, controller.getOrderById);
router.post('/', protect, controller.createOrder);
router.post('/:id/invoice', protect, admin, controller.sendInvoice);
router.patch('/:id/status', protect, admin, controller.updateOrderStatus);
router.put('/:id/status', protect, admin, controller.updateOrderStatus);
router.patch('/:id/payment-status', protect, admin, controller.updateOrderPaymentStatus);
router.delete('/:id', protect, controller.deleteOrder);
// router.post('/.id/payment', protect, controller.processPayment);

module.exports = router;

