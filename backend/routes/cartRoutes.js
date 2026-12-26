const router = require('express').Router();
const { protect } = require('../middleware/authAdminMiddleware');
const controller = require('../controllers/cartController');

router.get('/', protect, controller.getCart);
router.put('/', protect, controller.replaceCart);
router.post('/items', protect, controller.addCartItem);
router.patch('/items/:productId', protect, controller.updateCartItem);
router.delete('/items/:productId', protect, controller.removeCartItem);

module.exports = router;
