const Cart = require('../model/cartModel');
const Product = require('../model/productModel');

const getCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
        return res.json(cart || { user: req.user._id, items: [] });
    } catch (error) {
        return res.status(500).json({ message: 'Unable to fetch cart' });
    }
};

const replaceCart = async (req, res) => {
    const { items } = req.body || {};
    if (!Array.isArray(items)) {
        return res.status(400).json({ message: 'items must be an array' });
    }

    try {
        const normalizedItems = items.map(({ productId, quantity }) => ({ product: productId, quantity }));
        if (normalizedItems.some(item => !item.product || !Number.isInteger(item.quantity) || item.quantity < 1)) {
            return res.status(400).json({ message: 'Each item needs a productId and positive integer quantity' });
        }

        const productIds = normalizedItems.map(item => item.product.toString());
        if (new Set(productIds).size !== productIds.length) {
            return res.status(400).json({ message: 'Each product can appear only once in the cart' });
        }

        const products = await Product.find({ _id: { $in: productIds } });
        if (products.length !== normalizedItems.length) {
            return res.status(404).json({ message: 'One or more products were not found' });
        }
        const productById = new Map(products.map(product => [product._id.toString(), product]));
        for (const item of normalizedItems) {
            const product = productById.get(item.product.toString());
            if (product.stock < item.quantity) {
                return res.status(409).json({ message: `Insufficient stock for ${product.name}` });
            }
        }

        const cart = await Cart.findOneAndUpdate(
            { user: req.user._id },
            { $set: { items: normalizedItems } },
            { returnDocument: 'after', upsert: true, runValidators: true }
        ).populate('items.product');
        return res.json(cart);
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

const addCartItem = async (req, res) => {
    const { productId, quantity = 1 } = req.body;
    if (!productId || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ message: 'productId and a positive integer quantity are required' });
    }
    try {
        const product = await Product.findById(productId);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        let cart = await Cart.findOne({ user: req.user._id });
        if (!cart) cart = new Cart({ user: req.user._id, items: [] });
        const item = cart.items.find(entry => entry.product.toString() === productId);
        if (item) item.quantity += quantity;
        else cart.items.push({ product: productId, quantity });
        await cart.save();
        await cart.populate('items.product');
        return res.status(200).json(cart);
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

const updateCartItem = async (req, res) => {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: 'quantity must be a positive integer' });
    try {
        const cart = await Cart.findOne({ user: req.user._id });
        if (!cart) return res.status(404).json({ message: 'Cart not found' });
        const item = cart.items.find(entry => entry.product.toString() === req.params.productId);
        if (!item) return res.status(404).json({ message: 'Cart item not found' });
        item.quantity = quantity;
        await cart.save();
        await cart.populate('items.product');
        return res.json(cart);
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

const removeCartItem = async (req, res) => {
    try {
        const cart = await Cart.findOne({ user: req.user._id });
        if (!cart) return res.status(404).json({ message: 'Cart not found' });
        cart.items = cart.items.filter(entry => entry.product.toString() !== req.params.productId);
        await cart.save();
        await cart.populate('items.product');
        return res.json(cart);
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
};

module.exports = { getCart, replaceCart, addCartItem, updateCartItem, removeCartItem };
