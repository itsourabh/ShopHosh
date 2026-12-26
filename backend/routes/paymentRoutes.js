const router = require('express').Router();
const { protect } = require('../middleware/authAdminMiddleware');
const controller = require('../controllers/paymentController');

router.post('/', protect, controller.createPayment);
router.put('/verify', protect, controller.verifyPayment);
router.get('/:id', protect, controller.getPayment);

module.exports = router;
