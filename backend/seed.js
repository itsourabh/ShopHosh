require('dotenv').config({ override: true });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./model/User');
const Product = require('./model/productModel');
const Cart = require('./model/cartModel');
const Order = require('./model/orderModel');
const Payment = require('./model/paymentModel');

const ids = {
    admin: '000000000000000000000001',
    customer: '000000000000000000000002',
    products: [
        '000000000000000000000101',
        '000000000000000000000102',
        '000000000000000000000103',
        '000000000000000000000104'
    ],
    cart: '000000000000000000000201',
    order: '000000000000000000000301',
    payment: '000000000000000000000401'
};

const products = [
    { name: 'Wireless Mouse', description: 'Rechargeable wireless mouse with adjustable DPI.', price: 29.99, category: 'Electronics', stock: 40, imageUrl: '' },
    { name: 'Mechanical Keyboard', description: 'Compact mechanical keyboard with tactile switches.', price: 79.99, category: 'Electronics', stock: 20, imageUrl: '' },
    { name: 'Everyday Backpack', description: 'Water-resistant backpack with a padded laptop sleeve.', price: 54.5, category: 'Accessories', stock: 18, imageUrl: '' },
    { name: 'Insulated Water Bottle', description: 'Stainless steel bottle that keeps drinks cold or hot.', price: 22, category: 'Home', stock: 35, imageUrl: '' }
];

async function upsertById(Model, id, values) {
    await Model.updateOne(
        { _id: new mongoose.Types.ObjectId(id) },
        { $set: values },
        { upsert: true, runValidators: true }
    );
}

async function seed() {
    if (!process.env.MONGO_URI) {
        throw new Error('MONGO_URI is missing. Add it to backend/.env before running npm run seed.');
    }

    await mongoose.connect(process.env.MONGO_URI);

    const password = await bcrypt.hash('ShopnestDemo123!', 12);
    await upsertById(User, ids.admin, {
        name: 'ShopHosh Demo Admin',
        email: 'seed.admin@shopnest.local',
        password,
        role: 'admin',
        verified: true
    });
    await upsertById(User, ids.customer, {
        name: 'ShopHosh Demo Customer',
        email: 'seed.customer@shopnest.local',
        password,
        role: 'user',
        verified: true
    });

    const productIds = products.map((product, index) => new mongoose.Types.ObjectId(ids.products[index]));
    for (let index = 0; index < products.length; index += 1) {
        await upsertById(Product, ids.products[index], products[index]);
    }

    const customerId = new mongoose.Types.ObjectId(ids.customer);
    const orderId = new mongoose.Types.ObjectId(ids.order);
    const orderItems = [
        { product: productIds[0], name: products[0].name, unitPrice: products[0].price, quantity: 2 },
        { product: productIds[2], name: products[2].name, unitPrice: products[2].price, quantity: 1 }
    ];
    const total = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    await upsertById(Cart, ids.cart, {
        user: customerId,
        items: [{ product: productIds[1], quantity: 1 }, { product: productIds[3], quantity: 2 }]
    });
    await upsertById(Order, ids.order, {
        user: customerId,
        items: orderItems,
        total,
        status: 'delivered',
        paymentId: 'completed'
    });
    await upsertById(Payment, ids.payment, {
        order: orderId,
        user: customerId,
        amount: total,
        currency: 'INR',
        method: 'razorpay',
        status: 'paid'
    });

    console.log('Seed data is ready.');
    console.log('Admin login: seed.admin@shopnest.local / ShopnestDemo123!');
    console.log('Customer login: seed.customer@shopnest.local / ShopnestDemo123!');
}

seed()
    .catch((error) => {
        console.error('Seed failed:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
