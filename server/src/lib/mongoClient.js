const mongoose = require('mongoose');

/**
 * Connects to MongoDB Atlas using Mongoose.
 * Exits the process if connection fails.
 * 
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI environment variable is missing.');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    
    console.log(`[${new Date().toISOString()}] MongoDB connected successfully.`);
  } catch (error) {
    console.error(`[Error] ${new Date().toISOString()} - MongoDB Connection Failed:`, error.message);
    process.exit(1);
  }
};

module.exports = { connectDB };
