const User = require('../model/User');
const sendEmail = require('./sendMail');
const generateInvoicePdf = require('./invoicePdf');
const SiteSettings = require('../model/siteSettingsModel');

const sendOrderInvoice = async (order, payment) => {
    const isCashOnDelivery = order.paymentMethod === 'cash_on_delivery'
        || payment?.method === 'cash_on_delivery';
    const isPaid = order.paymentStatus === 'paid' || order.paymentId === 'completed';
    if (!isPaid && !isCashOnDelivery) {
        throw new Error('An invoice can only be sent for a paid order.');
    }

    const customer = order.user?.email
        ? order.user
        : await User.findById(order.user).select('name email address mobileNumber');
    if (!customer?.email) throw new Error('Customer email is missing.');

    const settings = await SiteSettings.findOne({ key: 'storefront' }).lean();
    const invoice = await generateInvoicePdf(order, customer, payment || {}, settings || {});
    await sendEmail(
        customer.email,
        `ShopHosh invoice for order ${order._id}`,
        isCashOnDelivery && !isPaid
            ? `Hi ${customer.name || 'Customer'},\n\nYour cash-on-delivery order is confirmed. The invoice is attached; payment is due when your order is delivered.`
            : `Hi ${customer.name || 'Customer'},\n\nYour payment was successful. Your invoice is attached to this email.`,
        [{
            filename: `ShopHosh-Invoice-${order._id}.pdf`,
            content: invoice,
            contentType: 'application/pdf'
        }]
    );

    order.invoiceEmailSentAt = new Date();
    await order.save();
    return customer.email;
};

module.exports = sendOrderInvoice;
