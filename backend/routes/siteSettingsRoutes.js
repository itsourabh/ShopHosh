const router = require('express').Router();
const { protect, admin } = require('../middleware/authAdminMiddleware');
const controller = require('../controllers/siteSettingsController');

router.get('/', controller.getSettings);
router.put('/', protect, admin, controller.updateSettings);

module.exports = router;
