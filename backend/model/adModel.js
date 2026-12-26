const mongoose = require('mongoose');

const adSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, maxlength: 100 },
    message: { type: String, required: true, trim: true, maxlength: 240 },
    discountPercent: { type: Number, min: 0, max: 100, default: 0 },
    discountCode: { type: String, trim: true, uppercase: true, maxlength: 40, default: '' },
    active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Ad', adSchema);
