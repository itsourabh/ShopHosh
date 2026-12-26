const router = require('express').Router();
const { protect, admin } = require('../middleware/authAdminMiddleware');
const controller = require('../controllers/adController');

router.get('/', controller.getActiveAds);
router.get('/admin', protect, admin, controller.getAdminAds);
router.post('/', protect, admin, controller.createAd);
router.put('/:id', protect, admin, controller.updateAd);
router.delete('/:id', protect, admin, controller.deleteAd);

module.exports = router;
