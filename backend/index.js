const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require('path');
const authRoutes = require("./routes/authRoutes");

dotenv.config({ path: path.join(__dirname, '.env'), override: true });

const connectDB = require("./config/db");

const app = express();
    
app.use(cors(
    {
        origin: ["http://localhost:3000", 'http://127.0.0.1:3000', 'https://shopnest.vercel.app', 'https://shop-hosh.vercel.app'],
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true,

    }
));



app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false }));
app.use("/api/auth", require('./routes/authRoutes'));




app.get("/", (req, res) => {
    res.send("ShopHosh Backend is working properly");
});

app.use("/api/products", require('./routes/productsRoutes'));
app.use("/api/cart", require('./routes/cartRoutes'));
app.use("/api/orders", require('./routes/orderRoutes'));
app.use("/api/payment", require('./routes/paymentRoutes'));
app.use("/api/analytics", require('./routes/analyticsRoutes'));
app.use('/api/ads', require('./routes/adRoutes'));
app.use('/api/site-settings', require('./routes/siteSettingsRoutes'));

// serve Frontend in production
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../frontend/build')));
    app.get('/{*path}', (req, res) => {
        res.sendFile(path.resolve(__dirname, '../frontend/build', 'index.html'));
    });
} else {
    app.get('/', (req, res) => {
        res.send('ShopHosh API is running in Development mode....')
    })
}


const PORT = process.env.PORT || 5000;

const startServer = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer();

