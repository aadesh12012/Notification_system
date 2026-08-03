const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/user_service';
  await mongoose.connect(uri);
  console.log(`[user-service] Connected to MongoDB: ${uri}`);
}

module.exports = { connectDB };
