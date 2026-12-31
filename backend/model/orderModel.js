const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    unitPrice: { type: Number, min: 0, required: true },
    quantity: { type: Number, min: 1, required: true }
}, { _id: false });

const orderSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], required: true },
    total: { type: Number, min: 0, required: true },
    shippingAddress: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: ['pending', 'processing', 'shipping', 'shipped', 'delivered', 'cancelled'], default: 'pending' },
    paymentStatus: { type: String, enum: ['pending', 'processing', 'paid', 'failed', 'refunded'], default: 'pending' },
    paymentMethod: { type: String, enum: ['razorpay', 'cash_on_delivery', 'upi_manual'], default: 'razorpay' },
    paymentReference: { type: String, trim: true, maxlength: 120, default: '' },
    paymentId: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
    trackingId: { type: String, trim: true, maxlength: 120, default: '' },
    invoiceEmailSentAt: { type: Date },
    trackingEmailSentAt: { type: Date },
    trackingSmsSentAt: { type: Date },
    adminEmailAlertSentAt: { type: Date },
    adminSmsAlertSentAt: { type: Date },
    hiddenFromUser: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);




