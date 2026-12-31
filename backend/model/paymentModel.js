const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, min: 0, required: true },
    currency: { type: String, default: 'INR', uppercase: true },
    method: { type: String, enum: ['razorpay', 'cash_on_delivery', 'upi_manual'], required: true },
    status: { type: String, enum: ['pending', 'processing', 'paid', 'failed', 'refunded'], default: 'pending' },
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    manualPaymentReference: { type: String, trim: true, maxlength: 120, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
