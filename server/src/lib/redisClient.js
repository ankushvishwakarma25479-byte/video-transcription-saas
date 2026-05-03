const Redis = require('ioredis');

/**
 * Redis client connected to Upstash Serverless Redis
 * Uses UPSTASH_REDIS_URL and UPSTASH_REDIS_TOKEN.
 * Configured with proper settings for BullMQ compatibility.
 */
const redisClient = new Redis(process.env.UPSTASH_REDIS_URL, {
  password: process.env.UPSTASH_REDIS_TOKEN,
  tls: { rejectUnauthorized: false },
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

module.exports = { redisClient };
