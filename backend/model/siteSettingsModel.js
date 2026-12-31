const mongoose = require('mongoose');

const siteSettingsSchema = new mongoose.Schema({
    key: { type: String, unique: true, default: 'storefront' },
    siteName: { type: String, trim: true, maxlength: 80, default: 'ShopHosh' },
    siteTagline: { type: String, trim: true, maxlength: 160, default: 'Good finds, every day.' },
    metaDescription: { type: String, trim: true, maxlength: 320, default: 'Thoughtful finds for the little moments that make every day.' },
    aboutHeading: { type: String, trim: true, maxlength: 160, default: 'Good finds, every day.' },
    aboutContent: { type: String, trim: true, maxlength: 12000, default: 'ShopHosh brings together useful everyday products and thoughtful finds for your home, work, and the people you care about.' },
    aboutExtra: { type: String, trim: true, maxlength: 12000, default: 'We want it to be easy to explore products, compare the details, and keep track of the things you like.' },
    contactHeading: { type: String, trim: true, maxlength: 160, default: 'Contact us' },
    contactContent: { type: String, trim: true, maxlength: 6000, default: 'Questions about an order or product? Contact our team and include your order number if you have one.' },
    contactEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
    contactPhone: { type: String, trim: true, maxlength: 30, default: '' },
    invoiceEmail: { type: String, trim: true, lowercase: true, maxlength: 254, default: '' },
    invoicePhone: { type: String, trim: true, maxlength: 30, default: '' },
    returnPolicy: { type: String, trim: true, maxlength: 12000, default: 'Return eligibility, the return window, and item condition requirements can vary by product. Please review the product listing and contact us for help with a return.' },
    disclaimer: { type: String, trim: true, maxlength: 12000, default: 'Product details, prices, images, and availability may change. Please review the information shown at checkout before ordering. Payments and other features may rely on third-party services.' },
    upiId: { type: String, trim: true, maxlength: 256, default: '' },
    upiPayeeName: { type: String, trim: true, maxlength: 120, default: '' },
    upiInstructions: { type: String, trim: true, maxlength: 2000, default: 'Pay using the UPI ID above, then enter the transaction reference to place your order. Payment is confirmed after admin verification.' }
}, { timestamps: true });

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
