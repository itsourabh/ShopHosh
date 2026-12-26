const Product = require('../model/productModel');
const cloudinary = require('../config/cloudinary');

const getProducts = async (req, res) => {
    try {
        const products = await Product.find({});
        return res.json(products);
    } catch (error) {
        console.error('Failed to fetch products:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

const getProductsById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        return res.json(product);
    } catch (error) {
        return res.status(400).json({ message: 'Invalid product ID' });
    }
};

const createProduct = async (req, res) => {
    try {
        const { name, description, price, category, stock } = req.body || {};
        if (!name || !description || !category || price === undefined || stock === undefined) {
            return res.status(400).json({ message: 'name, description, price, category, and stock are required' });
        }

        let imageUrl = req.body.imageUrl || '';
        const uploadedImage = req.files?.image?.[0] || req.files?.images?.[0] || req.files?.imageUrl?.[0];
        if (uploadedImage) {
            if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
                return res.status(503).json({ message: 'Image upload is not configured. Set the Cloudinary environment variables or send imageUrl as text.' });
            }
            const result = await cloudinary.uploader.upload(uploadedImage.path);
            imageUrl = result.secure_url;
        }

        const product = await Product.create({
            name,
            description,
            price: Number(price),
            category,
            stock: Number(stock),
            imageUrl
        });
        return res.status(201).json(product);
    } catch (error) {
        console.error('Failed to create product:', error);
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Server error' });
    }
};

const updateProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });

        const { name, description, price, category, stock, imageUrl } = req.body || {};
        if (name !== undefined) product.name = name;
        if (description !== undefined) product.description = description;
        if (price !== undefined) product.price = Number(price);
        if (category !== undefined) product.category = category;
        if (stock !== undefined) product.stock = Number(stock);
        if (imageUrl !== undefined) product.imageUrl = imageUrl;

        const uploadedImage = req.files?.image?.[0] || req.files?.images?.[0] || req.files?.imageUrl?.[0];
        if (uploadedImage) {
            if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
                return res.status(503).json({ message: 'Image upload is not configured. Set the Cloudinary environment variables or send imageUrl as text.' });
            }
            const result = await cloudinary.uploader.upload(uploadedImage.path);
            product.imageUrl = result.secure_url;
        }

        return res.json(await product.save());
    } catch (error) {
        console.error('Failed to update product:', error);
        if (error.name === 'ValidationError' || error.name === 'CastError') {
            return res.status(400).json({ message: error.message });
        }
        return res.status(500).json({ message: 'Server error' });
    }
};

const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ message: 'Product not found' });
        await product.deleteOne();
        return res.json({ message: 'Product removed' });
    } catch (error) {
        return res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { createProduct, getProducts, getProductsById, updateProduct, deleteProduct };


