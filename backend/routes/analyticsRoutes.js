const router = require('express').Router();
const { protect, admin } = require('../middleware/authAdminMiddleware');
const { getAnalyticsSummary } = require('../controllers/analyticsController');
// const { processPayment, getPaymentStatus } = require('../controllers/paymentController');


router.get('/summary', protect, admin, getAnalyticsSummary);
// router.post('/process', protect, processPayment);
// router.get('/payment-status/:paymentId', protect, getPaymentStatus);
// router.get('/', protect, admin, getAdminState);



module.exports = router;
