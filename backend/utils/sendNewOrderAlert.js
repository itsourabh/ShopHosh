const User = require('../model/User');
const sendEmail = require('./sendMail');
const sendSms = require('./sendSms');

const sendNewOrderAlert = async (order) => {
    const [admins, customer] = await Promise.all([
        User.find({ role: 'admin' }).select('name email mobileNumber'),
        User.findById(order.user).select('name email')
    ]);
    if (!admins.length) throw new Error('No admin accounts are available for order notifications.');

    const orderNumber = String(order._id).toUpperCase();
    const isCod = order.paymentMethod === 'cash_on_delivery';
    const paymentLabel = isCod
        ? 'COD (payment due on delivery)'
        : order.paymentMethod === 'upi_manual'
            ? 'UPI transfer (pending verification)'
            : 'Online payment (pending)';
    const items = (order.items || [])
        .map((item) => `- ${item.name} x${item.quantity} @ INR ${Number(item.unitPrice).toFixed(2)}`)
        .join('\n');
    const message = `New ShopHosh order #${orderNumber}: INR ${Number(order.total).toFixed(2)} via ${paymentLabel}.`;
    const errors = [];
    const configuredEmails = (process.env.ADMIN_NOTIFICATION_EMAIL || process.env.EMAIL_USER || '')
        .split(',')
        .map((email) => email.trim())
        .filter(Boolean);
    const configuredPhones = (process.env.ADMIN_NOTIFICATION_PHONE || '')
        .split(',')
        .map((phone) => phone.trim())
        .filter(Boolean);
    const emailRecipients = [...new Set(
        configuredEmails.length ? configuredEmails : admins.map((admin) => admin.email).filter(Boolean)
    )];
    const phoneRecipients = [...new Set(
        configuredPhones.length ? configuredPhones : admins.map((admin) => admin.mobileNumber).filter(Boolean)
    )];

    if (emailRecipients.length) {
        try {
            await sendEmail(
                emailRecipients.join(', '),
                `New ShopHosh order #${orderNumber}`,
                `${message}\nOrder status: ${order.status}\nPayment status: ${isCod ? 'Due on delivery' : order.paymentStatus}\n${order.paymentReference ? `UPI transaction reference: ${order.paymentReference}\n` : ''}Customer: ${customer?.name || 'Customer'} (${customer?.email || 'email unavailable'})\nItems:\n${items}`
            );
            order.adminEmailAlertSentAt = new Date();
        } catch (error) {
            console.error('New-order admin email failed:', error.message);
            errors.push('Admin email notification failed.');
        }
    } else {
        errors.push('No admin email address is configured.');
    }

    if (phoneRecipients.length) {
        const smsResults = await Promise.allSettled(
            phoneRecipients.map((phone) => sendSms(phone, message))
        );
        const failedSms = smsResults.filter((result) => result.status === 'rejected');
        if (failedSms.length) {
            failedSms.forEach((result) => {
                const reason = result.reason?.message || String(result.reason);
                console.error('New-order admin SMS failed:', reason);
            });
            errors.push('One or more admin SMS notifications failed.');
        } else {
            order.adminSmsAlertSentAt = new Date();
        }
    } else {
        console.info('New-order admin SMS skipped: add ADMIN_NOTIFICATION_PHONE or a mobile number to an admin profile to enable it.');
    }

    await order.save();
    return errors;
};

module.exports = sendNewOrderAlert;
