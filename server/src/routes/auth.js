const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user by creating a User document in MongoDB
 * Body: { email, password }
 * Expects JWT in Authorization header (Bearer token)
 * Returns: { message: "User created", userId }
 */
router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    const authHeader = req.headers.authorization;

    // Validate that Authorization header is present
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }

    const token = authHeader.split(' ')[1];

    // Validate and decode the JWT
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.SUPABASE_JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ error: 'Expired or invalid token' });
    }

    // Validate email is provided
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Create a new User document using supabaseId from JWT
    const newUser = new User({
      supabaseId: decoded.sub,
      email: email
    });

    const savedUser = await newUser.save();

    return res.status(201).json({
      message: 'User created',
      userId: savedUser._id
    });
  } catch (err) {
    // Handle duplicate key error (user already exists)
    if (err.code === 11000) {
      return res.status(409).json({ error: 'User already exists' });
    }
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Failed to create user' });
  }
});

/**
 * POST /api/auth/me
 * Protected route that finds or creates a user in MongoDB
 * Uses authMiddleware to validate JWT and attach user info to req.user
 * Returns: { user }
 */
router.post('/me', authMiddleware, async (req, res) => {
  try {
    const { id, email } = req.user;

    // Find or create user with the supabaseId and email from the JWT
    let user = await User.findOne({ supabaseId: id });

    if (!user) {
      // Create new user if doesn't exist
      user = new User({
        supabaseId: id,
        email: email
      });
      await user.save();
    }

    return res.status(200).json({ user });
  } catch (err) {
    console.error('Me endpoint error:', err);
    return res.status(500).json({ error: 'Failed to retrieve or create user' });
  }
});

module.exports = router;
