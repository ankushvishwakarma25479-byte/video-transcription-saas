require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./src/lib/mongoClient');
const errorHandler = require('./src/middleware/errorHandler');

// Import routes
const uploadRoutes = require('./src/routes/upload');
const videosRoutes = require('./src/routes/videos');
const searchRoutes = require('./src/routes/search');
const authRoutes = require('./src/routes/auth');

const app = express();

// Change default port from 3000 to 5000
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Routes
app.use('/api/upload', uploadRoutes);
app.use('/api/videos', videosRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/auth', authRoutes);

// Global Error Handler
app.use(errorHandler);

// Start Server
app.listen(PORT, () => {
  console.log(`[${new Date().toISOString()}] Server running on port ${PORT}`);
});