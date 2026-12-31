const User = require('../model/User');
const sendEmail = require('./sendMail');
const generateInvoicePdf = require('./invoicePdf');

const sendOrderInvoice = async (order, payment) => {
    if (order.paymentStatus !== 'paid' && order.paymentId !== 'completed') {
        throw new Error('An invoice can only be sent for a paid order.');
    }

    const customer = order.user?.email
        ? order.user
        : await User.findById(order.user).select('name email address');
    if (!customer?.email) throw new Error('Customer email is missing.');

    const invoice = await generateInvoicePdf(order, customer, payment || {});
    await sendEmail(
        customer.email,
        `ShopHosh invoice for order ${order._id}`,
        `Hi ${customer.name || 'Customer'},\n\nYour payment was successful. Your invoice is attached to this email.`,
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
