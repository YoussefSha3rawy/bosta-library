const rateLimit = require('express-rate-limit');
const redisClient = require('../config/redis');

// Create rate limiter with Redis store
const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message: message || 'Too many requests, please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    // Redis store implementation
    store: {
      incr: async (key) => {
        try {
          const current = await redisClient.incr(key);
          if (current === 1) {
            await redisClient.expire(key, Math.ceil(windowMs / 1000));
          }
          return { totalHits: current };
        } catch (error) {
          console.error('Rate limiter Redis error:', error);
          // Fallback to memory store behavior
          return { totalHits: 1 };
        }
      },
      decrement: async (key) => {
        try {
          await redisClient.decr(key);
        } catch (error) {
          console.error('Rate limiter Redis decrement error:', error);
        }
      },
      resetKey: async (key) => {
        try {
          await redisClient.del(key);
        } catch (error) {
          console.error('Rate limiter Redis reset error:', error);
        }
      },
    },
  });
};

// General API rate limiter
const generalLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  100, // 100 requests per window
  'Too many requests from this IP, please try again after 15 minutes.'
);

// Strict rate limiter for authentication endpoints
const authLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  5, // 5 attempts per window
  'Too many authentication attempts, please try again after 15 minutes.'
);

// Rate limiter for book search endpoints
const searchLimiter = createRateLimiter(
  1 * 60 * 1000, // 1 minute
  30, // 30 searches per minute
  'Too many search requests, please try again after 1 minute.'
);

module.exports = {
  generalLimiter,
  authLimiter,
  searchLimiter,
  createRateLimiter,
};
