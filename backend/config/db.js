const mongoose = require("mongoose")

const connectDB = async () => {
    try{
        await mongoose.connect(process.env.MONGO_URI);
        const db = mongoose.connection.db;
        const collections = await db.listCollections({ name: "users" }).toArray();
        if (collections.length === 0) {
            await db.createCollection("users");
        }
        console.log('MongoDB connected Successfully');
    }
    catch(error) {
        console.error('MongoDB connection Failed:', error.message);
        process.exit(1);
    }
}

module.exports  = connectDB;
