const crypto = require('crypto');
const Razorpay = require('razorpay');
const Order = require('../model/orderModel');
const Payment = require('../model/paymentModel');
const sendOrderInvoice = require('../utils/sendOrderInvoice');

const createPayment = async (req, res) => {
    const { orderId } = req.body || {};
    if (!orderId) return res.status(400).json({ message: 'orderId is required' });
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        return res.status(503).json({ message: 'Razorpay is not configured on the server' });
    }

    try {
        const order = await Order.findOne({ _id: orderId, user: req.user._id });
        if (!order) return res.status(404).json({ message: 'Order not found' });
        if (order.paymentMethod === 'cash_on_delivery') {
            return res.status(409).json({ message: 'This order is set for cash on delivery.' });
        }
        if (order.paymentId === 'completed') {
            return res.status(409).json({ message: 'This order has already been paid' });
        }

        const amount = Math.round(order.total * 100);
        if (amount < 100) return res.status(400).json({ message: 'Order total is too small to charge' });

        const razorpay = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET
        });
        const razorpayOrder = await razorpay.orders.create({
            amount,
            currency: 'INR',
            receipt: `shophosh_${order._id.toString()}`
        });

        const payment = await Payment.create({
            order: order._id,
            user: req.user._id,
            amount: order.total,
            currency: 'INR',
            method: 'razorpay',
            status: 'pending',
            razorpayOrderId: razorpayOrder.id
        });

        return res.status(201).json({
            keyId: process.env.RAZORPAY_KEY_ID,
            paymentId: payment._id,
            razorpayOrder
        });
    } catch (error) {
        const providerMessage = error?.error?.description
            || error?.error?.reason
            || error?.description
            || error?.message
            || (typeof error === 'string' ? error : 'No message returned by the Razorpay SDK');
        console.error('Razorpay order creation failed:', {
            message: providerMessage,
            statusCode: error?.statusCode || error?.status,
            code: error?.error?.code || error?.code
        });
        return res.status(502).json({
            message: 'Unable to start Razorpay checkout',
            ...(providerMessage ? { details: providerMessage } : {})
        });
    }
};

const verifyPayment = async (req, res) => {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ message: 'orderId and Razorpay payment fields are required' });
    }
    if (!process.env.RAZORPAY_KEY_SECRET) {
        return res.status(503).json({ message: 'Razorpay is not configured on the server' });
    }

    try {
        const payment = await Payment.findOne({
            order: orderId,
            user: req.user._id,
            razorpayOrderId: razorpay_order_id
        });
        if (!payment) return res.status(404).json({ message: 'Payment not found' });

        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest('hex');
        const expected = Buffer.from(expectedSignature, 'hex');
        const received = /^[a-f0-9]{64}$/i.test(razorpay_signature)
            ? Buffer.from(razorpay_signature, 'hex')
            : Buffer.alloc(0);

        if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
            return res.status(400).json({ message: 'Invalid Razorpay payment signature' });
        }

        payment.status = 'paid';
        payment.razorpayPaymentId = razorpay_payment_id;
        await payment.save();

        const order = await Order.findOne({ _id: orderId, user: req.user._id })
            .populate('user', 'name email mobileNumber address');
        if (!order) return res.status(404).json({ message: 'Order not found' });
        order.paymentId = 'completed';
        order.paymentStatus = 'paid';
        if (order.status === 'pending') order.status = 'processing';
        await order.save();

        let invoiceEmailStatus = order.invoiceEmailSentAt ? 'already_sent' : 'failed';
        let invoiceEmailError = '';
        if (!order.invoiceEmailSentAt) {
            try {
                await sendOrderInvoice(order, payment);
                invoiceEmailStatus = 'sent';
            } catch (emailError) {
                invoiceEmailError = 'Your payment was verified, but the invoice email could not be sent. Please contact support.';
                console.error('Invoice email failed:', emailError.message);
            }
        }

        return res.json({
            message: invoiceEmailStatus === 'failed'
                ? 'Payment verified, but the invoice email could not be sent.'
                : 'Payment verified successfully. The invoice was emailed.',
            payment,
            notifications: {
                invoiceEmail: invoiceEmailStatus,
                ...(invoiceEmailError ? { invoiceEmailError } : {})
            }
        });
    } catch (error) {
        console.error('Razorpay verification failed:', error.message);
        return res.status(400).json({ message: 'Unable to verify payment' });
    }
};

const getPayment = async (req, res) => {
    try {
        const payment = await Payment.findById(req.params.id).populate('order');
        if (!payment) return res.status(404).json({ message: 'Payment not found' });
        if (payment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not allowed' });
        }
        return res.json(payment);
    } catch (_error) {
        return res.status(400).json({ message: 'Invalid payment ID' });
    }
};

module.exports = { createPayment, verifyPayment, getPayment };
