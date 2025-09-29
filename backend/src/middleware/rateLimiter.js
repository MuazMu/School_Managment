const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

/**
 * Create a rate limiter with custom options
 * @param {Object} options - Rate limiter options
 * @returns {Function} Express middleware
 */
const createRateLimiter = (options = {}) => {
  const defaultOptions = {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    handler: (req, res) => {
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        path: req.path,
        userId: req.user?.userId
      });

      res.status(429).json({
        success: false,
        message: options.message || defaultOptions.message,
        retryAfter: req.rateLimit.resetTime
      });
    },
    skip: (req) => {
      // Skip rate limiting for certain conditions
      // For example, skip for internal IPs or health checks
      if (req.path === '/api/health') {
        return true;
      }

      // Skip for admin users (optional)
      if (req.user && req.user.role === 'super_admin') {
        return true;
      }

      return false;
    },
    keyGenerator: (req) => {
      // Use user ID if authenticated, otherwise use IP
      if (req.user && req.user.userId) {
        return `user_${req.user.userId}`;
      }
      return req.ip;
    }
  };

  return rateLimit({ ...defaultOptions, ...options });
};

// Pre-configured rate limiters for different endpoints
const rateLimiters = {
  // Strict limit for authentication endpoints
  auth: createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 requests per 15 minutes
    message: 'Too many authentication attempts, please try again later.',
    skipSuccessfulRequests: true // Don't count successful requests
  }),

  // Moderate limit for API endpoints
  api: createRateLimiter({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 60, // 60 requests per minute
    message: 'Too many API requests, please slow down.'
  }),

  // Relaxed limit for dashboard endpoints
  dashboard: createRateLimiter({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 30, // 30 requests per minute
    message: 'Too many dashboard requests, please try again later.'
  }),

  // Very strict limit for sensitive operations
  sensitive: createRateLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 requests per hour
    message: 'Too many sensitive operation requests, please try again later.'
  }),

  // File upload limit
  upload: createRateLimiter({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 10, // 10 uploads per 5 minutes
    message: 'Too many file uploads, please try again later.'
  })
};

// Export the main function and pre-configured limiters
module.exports = createRateLimiter;
module.exports.rateLimiters = rateLimiters;