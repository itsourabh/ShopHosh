const Order = require('../model/orderModel');
const Product = require('../model/productModel');
const Cart = require('../model/cartModel');
const Payment = require('../model/paymentModel');
const sendEmail = require('../utils/sendMail');

const createOrder = async (req, res) => {
    try {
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
        const order = await Order.create({ user: req.user._id, items, total, shippingAddress });
        cart.items = [];
        await cart.save();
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

const updateOrderStatus = async (req, res) => {
    try {
        const allowedStatuses = ['pending', 'processing', 'shipping', 'shipped', 'delivered', 'cancelled'];
        if (!allowedStatuses.includes(req.body.status)) {
            return res.status(400).json({ message: 'Invalid order status' });
        }
        const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { returnDocument: 'after', runValidators: true });
        if (!order) return res.status(404).json({ message: 'Order not found' });
        return res.json(order);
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
        await order.save();

        const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 });
        if (payment) {
            payment.status = req.body.status;
            await payment.save();
        }
        return res.json({ message: 'Payment status updated', order });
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

module.exports = { createOrder, getOrders, getOrderById, sendOrderConfirmationEmail, updateOrderStatus, updateOrderPaymentStatus, deleteOrder };
