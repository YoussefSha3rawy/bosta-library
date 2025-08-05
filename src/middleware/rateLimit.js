import redisClient from "../config/redis.js";

// Custom Redis-based rate limiter function
const isAllowed = async (userId, limit = 100, windowSeconds = 60) => {
  try {
    // Create a key like: "rate_limit:user123:2812034"
    // The window is calculated using integer division of current time
    const windowStart = Math.floor(Date.now() / 1000 / windowSeconds);
    const key = `rate_limit:${userId}:${windowStart}`;

    // Atomically increment the key
    const current = await redisClient.incr(key);

    // If this is the first request in this window, set the expiration
    if (current === 1) {
      await redisClient.expire(key, windowSeconds);
    }

    // Return whether the request is allowed and current count
    return {
      allowed: current <= limit,
      current,
      limit,
      windowStart,
    };
  } catch (error) {
    console.error("Rate limiter Redis error:", error);
    // Fallback: allow request if Redis fails
    return { allowed: true, current: 1, limit, windowStart: 0 };
  }
};

// Create rate limiter middleware factory
const createRateLimiter = (limit, windowSeconds, message) => {
  return async (req, res, next) => {
    // Use IP address as the user identifier, with fallback for tests
    const userId =
      req.ip ||
      req.connection?.remoteAddress ||
      req.socket?.remoteAddress ||
      "test-client";

    const result = await isAllowed(userId, limit, windowSeconds);

    // Set rate limit headers
    res.set({
      "X-RateLimit-Limit": limit.toString(),
      "X-RateLimit-Remaining": Math.max(0, limit - result.current).toString(),
      "X-RateLimit-Reset": (result.windowStart + windowSeconds).toString(),
    });

    if (!result.allowed) {
      return res.status(429).json({
        success: false,
        message: message || "Too many requests, please try again later.",
        retryAfter: windowSeconds,
      });
    }

    next();
  };
};

// General API rate limiter
const generalLimiter = createRateLimiter(
  100, // 100 requests per window
  15 * 60, // 15 minutes in seconds
  "Too many requests from this IP, please try again after 15 minutes."
);

// Strict rate limiter for authentication endpoints
const authLimiter = createRateLimiter(
  5, // 5 attempts per window
  15 * 60, // 15 minutes in seconds
  "Too many authentication attempts, please try again after 15 minutes."
);

// Rate limiter for book search endpoints
const searchLimiter = createRateLimiter(
  20, // 30 searches per minute
  60, // 1 minute in seconds
  "Too many search requests, please try again after 1 minute."
);

export {
  generalLimiter,
  authLimiter,
  searchLimiter,
  createRateLimiter,
  isAllowed,
};
