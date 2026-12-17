const mongoose = require('mongoose');

async function connectDB() {
// Use the value from .env when available, otherwise fall back to a local MongoDB database.
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/aura';

  try {
    await mongoose.connect(uri);
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB runtime error:', err);
  });
}

module.exports = connectDB;