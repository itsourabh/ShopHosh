const Order = require('../model/orderModel');
const Product = require('../model/productModel');
const Cart = require('../model/cartModel');
const Payment = require('../model/paymentModel');
const User = require('../model/User');
const sendEmail = require('../utils/sendMail');
const sendSms = require('../utils/sendSms');
const sendOrderInvoice = require('../utils/sendOrderInvoice');
const generateInvoicePdf = require('../utils/invoicePdf');
const sendNewOrderAlert = require('../utils/sendNewOrderAlert');
const SiteSettings = require('../model/siteSettingsModel');

const createOrder = async (req, res) => {
    try {
        const paymentMethod = req.body?.paymentMethod || 'razorpay';
        if (!['razorpay', 'cash_on_delivery', 'upi_manual'].includes(paymentMethod)) {
            return res.status(400).json({ message: 'Invalid payment method' });
        }
        const paymentReference = String(req.body?.paymentReference || '').trim();
        if (paymentMethod === 'upi_manual') {
            if (paymentReference.length < 6 || paymentReference.length > 120) {
                return res.status(400).json({ message: 'Enter a valid UPI transaction reference (6 to 120 characters).' });
            }
            const settings = await SiteSettings.findOne({ key: 'storefront' }).select('upiId');
            if (!settings?.upiId) return res.status(409).json({ message: 'Manual UPI payments are not configured. Please choose another payment method.' });
        }
        const shippingAddress = String(req.body?.shippingAddress || req.user.address || '').trim();
        if (!shippingAddress) return res.status(400).json({ message: 'A shipping address is required' });
        const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
        if (!cart || !cart.items.length) return res.status(400).json({ message: 'Cart is empty' });
        const items = [];
        for (const entry of cart.items) {
            const product = entry.product;
            if (!product) return res.status(400).json({ message: 'A cart product no longer exists' });
            if (product.stock < entry.quantity) return res.status(409).json({ message: 'Insufficient stock for ' + product.name });
            items.push({ product: product._id, name: product.name, unitPrice: product.price, quantity: entry.quantity });
        }
        const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        const order = await Order.create({
            user: req.user._id,
            items,
            total,
            shippingAddress,
            paymentMethod,
            ...(paymentMethod === 'upi_manual' ? { paymentReference } : {})
        });
        let payment;
        if (paymentMethod === 'cash_on_delivery' || paymentMethod === 'upi_manual') {
            try {
                payment = await Payment.create({
                    order: order._id,
                    user: req.user._id,
                    amount: order.total,
                    currency: 'INR',
                    method: paymentMethod,
                    status: 'pending',
                    ...(paymentMethod === 'upi_manual' ? { manualPaymentReference: paymentReference } : {})
                });
            } catch (error) {
                await order.deleteOne();
                throw error;
            }
        }
        cart.items = [];
        await cart.save();
        sendNewOrderAlert(order)
            .then((notificationErrors) => {
            if (notificationErrors.length) {
                console.error('New-order admin notification issues:', notificationErrors.join(' '));
            }
            })
            .catch((notificationError) => {
                console.error('New-order admin alert failed:', notificationError.message);
            });
        return res.status(201).json(order);
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

const sendOrderConfirmationEmail = async (order) => {
    const user = await User.findById(order.user);
    if (!user) return;
    const message = `
        Hi ${user.name},\n\n
        Thank you for your order! Your order ID is ${order._id}.\n
        Total Amount: $${order.total}\n
        Items:\n
        ${order.items.map(item => `- ${item.name} x${item.quantity} @ $${item.unitPrice}`).join('\n')}\n\n
        We will notify you once your order is shipped.\n\n
        Best regards,\n
        ShopHosh Team
    `;
    await sendEmail(user.email, 'Order Confirmation - ShopHosh', message);
};

const getOrders = async (req, res) => {
    try {
        const filter = req.user.role === 'admin' && req.query.all === 'true'
            ? {}
            : { user: req.user._id, hiddenFromUser: { $ne: true } };
        const orders = await Order.find(filter)
            .populate('user', 'name email mobileNumber address')
            .sort({ createdAt: -1 });
        return res.json(orders);
    } catch (error) {
        return res.status(500).json({ message: 'Unable to fetch orders' });
    }
};

const getOrderById = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Order not found' });
        if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') return res.status(403).json({ message: 'Not allowed' });
        return res.json(order);
    } catch (error) {
        return res.status(400).json({ message: 'Invalid order ID' });
    }
};

const downloadInvoice = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('user', 'name email address mobileNumber');
        if (!order) return res.status(404).json({ message: 'Order not found' });
        if (!order.user) return res.status(404).json({ message: 'Customer not found' });
        if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not allowed' });
        }
        if (order.paymentMethod !== 'cash_on_delivery'
            && order.paymentStatus !== 'paid'
            && order.paymentId !== 'completed') {
            return res.status(409).json({ message: 'An invoice is available after payment or for cash-on-delivery orders.' });
        }

        const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 });
        const settings = await SiteSettings.findOne({ key: 'storefront' }).lean();
        const invoice = await generateInvoicePdf(order, order.user, payment, settings);
        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="ShopHosh-Invoice-${order._id}.pdf"`,
            'Cache-Control': 'private, no-store'
        });
        return res.send(invoice);
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid order ID' });
        console.error('Invoice PDF generation failed:', error.message);
        return res.status(500).json({ message: 'Unable to generate invoice PDF' });
    }
};

const sendInvoice = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('user', 'name email address mobileNumber');
        if (!order) return res.status(404).json({ message: 'Order not found' });
        if (order.paymentStatus !== 'paid' && order.paymentId !== 'completed' && order.paymentMethod !== 'cash_on_delivery') {
            return res.status(409).json({ message: 'An invoice can only be sent for a paid order.' });
        }

        const payment = await Payment.findOne({ order: order._id, status: 'paid' })
            .sort({ createdAt: -1 });
        const email = await sendOrderInvoice(order, payment);
        return res.json({ message: `Invoice sent to ${email}.` });
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid order ID' });
        console.error('Admin invoice send failed:', error.message);
        return res.status(500).json({ message: error.message || 'Unable to send invoice' });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const allowedStatuses = ['pending', 'processing', 'shipping', 'shipped', 'delivered', 'cancelled'];
        if (!allowedStatuses.includes(req.body.status)) {
            return res.status(400).json({ message: 'Invalid order status' });
        }
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Order not found' });
        const oldTrackingId = order.trackingId || '';
        const trackingId = typeof req.body.trackingId === 'string'
            ? req.body.trackingId.trim() || oldTrackingId
            : oldTrackingId;
        if (req.body.status === 'shipped' && !trackingId) {
            return res.status(400).json({ message: 'Enter the carrier tracking ID before marking this order shipped.' });
        }

        order.status = req.body.status;
        if (trackingId !== oldTrackingId) {
            order.trackingId = trackingId;
            order.trackingEmailSentAt = undefined;
            order.trackingSmsSentAt = undefined;
        }
        await order.save();

        const notificationErrors = [];
        if (order.status === 'shipped' && order.trackingId) {
            const customer = await User.findById(order.user).select('name email mobileNumber');
            const message = `Your ShopHosh order #${String(order._id).slice(-8).toUpperCase()} has shipped. Tracking ID: ${order.trackingId}`;
            if (!order.trackingEmailSentAt) {
                try {
                    if (!customer?.email) throw new Error('Customer email is missing.');
                    await sendEmail(
                        customer.email,
                        `Your ShopHosh order has shipped`,
                        `Hi ${customer.name || 'Customer'},\n\n${message}\n\nThank you for shopping with ShopHosh.`
                    );
                    order.trackingEmailSentAt = new Date();
                } catch (emailError) {
                    const detail = emailError.message || 'Email could not be sent.';
                    console.error('Order tracking email failed:', detail);
                    notificationErrors.push(`Tracking email failed: ${detail}`);
                }
            }
            if (!order.trackingSmsSentAt) {
                try {
                    if (!customer?.mobileNumber) throw new Error('Customer mobile number is missing.');
                    await sendSms(customer.mobileNumber, message);
                    order.trackingSmsSentAt = new Date();
                } catch (smsError) {
                    const detail = smsError.message || 'SMS could not be sent.';
                    console.error('Order tracking SMS failed:', detail);
                    notificationErrors.push(`Tracking SMS failed: ${detail}`);
                }
            }
            await order.save();
        }

        return res.json({
            message: 'Order status updated.',
            order,
            notificationErrors
        });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

const updateOrderPaymentStatus = async (req, res) => {
    const allowedStatuses = ['pending', 'processing', 'paid', 'failed', 'refunded'];
    if (!allowedStatuses.includes(req.body.status)) {
        return res.status(400).json({ message: 'Invalid payment status' });
    }
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Order not found' });
        order.paymentStatus = req.body.status;
        order.paymentId = req.body.status === 'paid' ? 'completed' : req.body.status === 'failed' ? 'failed' : 'pending';
        if (req.body.status === 'paid' && order.paymentMethod === 'upi_manual' && order.status === 'pending') {
            order.status = 'processing';
        }
        await order.save();

        const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 });
        if (payment) {
            payment.status = req.body.status;
            await payment.save();
        }
        const response = { message: 'Payment status updated', order };
        if (req.body.status === 'paid' && order.paymentMethod === 'upi_manual' && !order.invoiceEmailSentAt) {
            try {
                await sendOrderInvoice(order, payment);
                response.invoiceEmail = 'sent';
            } catch (emailError) {
                console.error('Verified UPI invoice email failed:', emailError.message);
                response.invoiceEmail = 'failed';
                response.invoiceEmailError = 'Payment was verified, but the invoice email could not be sent.';
            }
        }
        return res.json(response);
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid order ID' });
        return res.status(400).json({ message: error.message || 'Unable to update payment status' });
    }
};

const deleteOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) return res.status(404).json({ message: 'Order not found' });
        if (req.user.role !== 'admin') {
            if (order.user.toString() !== req.user._id.toString()) {
                return res.status(403).json({ message: 'You can only remove your own orders' });
            }
            const paymentStatus = order.paymentStatus || (order.paymentId === 'completed' ? 'paid' : order.paymentId || 'pending');
            if (!['pending', 'processing'].includes(order.status) || ['paid', 'processing', 'refunded'].includes(paymentStatus)) {
                return res.status(409).json({ message: 'Only unpaid orders that have not shipped can be removed' });
            }
            order.status = 'cancelled';
            order.hiddenFromUser = true;
            await order.save();
            return res.json({ message: 'Order cancelled and removed from your order list' });
        }
        await order.deleteOne();
        return res.json({ message: 'Order deleted successfully' });
    } catch (error) {
        return res.status(400).json({ message: 'Invalid order ID' });
    }
}

module.exports = { createOrder, getOrders, getOrderById, downloadInvoice, sendInvoice, sendOrderConfirmationEmail, updateOrderStatus, updateOrderPaymentStatus, deleteOrder };
