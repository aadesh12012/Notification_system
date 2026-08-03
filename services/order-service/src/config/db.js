const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/order_service';
  await mongoose.connect(uri);
  console.log(`[order-service] Connected to MongoDB: ${uri}`);
}

module.exports = { connectDB };
