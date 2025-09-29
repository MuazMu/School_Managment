const compression = require('compression');
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const helmet = require('helmet');

// Compression middleware
const compressionMiddleware = compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6,
  threshold: 1024
});

// Rate limiting configurations
const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message,
        retryAfter: Math.round(windowMs / 1000)
      });
    }
  });
};

// Different rate limiters for different endpoints
const rateLimiters = {
  general: createRateLimiter(
    15 * 60 * 1000, // 15 minutes
    100, // limit each IP to 100 requests per windowMs
    'Too many requests from this IP, please try again later.'
  ),

  auth: createRateLimiter(
    15 * 60 * 1000, // 15 minutes
    5, // limit each IP to 5 requests per windowMs
    'Too many authentication attempts, please try again later.'
  ),

  api: createRateLimiter(
    15 * 60 * 1000, // 15 minutes
    200, // limit each IP to 200 requests per windowMs
    'API rate limit exceeded, please try again later.'
  ),

  upload: createRateLimiter(
    60 * 60 * 1000, // 1 hour
    10, // limit each IP to 10 uploads per hour
    'Upload limit exceeded, please try again later.'
  ),

  export: createRateLimiter(
    60 * 60 * 1000, // 1 hour
    20, // limit each IP to 20 exports per hour
    'Export limit exceeded, please try again later.'
  )
};

// Speed limiter for gradual slowdown
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutes
  delayAfter: 50, // allow 50 requests per windowMs without delay
  delayMs: 100, // begin adding 100ms of delay per request above delayAfter
  maxDelayMs: 2000, // maximum delay of 2 seconds
  skipSuccessfulRequests: false
});

// Request size limiter
const requestSizeLimiter = (req, res, next) => {
  const contentLength = parseInt(req.headers['content-length'] || '0');
  const maxSize = 10 * 1024 * 1024; // 10MB

  if (contentLength > maxSize) {
    return res.status(413).json({
      success: false,
      message: 'Request entity too large'
    });
  }
  next();
};

// Security headers with Helmet
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false
});

// MongoDB injection prevention
const mongoSanitizer = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    console.warn(`MongoDB injection attempt blocked: ${key}`);
  }
});

// HTTP Parameter Pollution prevention
const hppProtection = hpp({
  whitelist: ['sort', 'fields', 'page', 'limit', 'filter']
});

// Response time header
const responseTime = (req, res, next) => {
  const start = process.hrtime();

  res.on('finish', () => {
    const diff = process.hrtime(start);
    const time = diff[0] * 1e3 + diff[1] * 1e-6;
    res.setHeader('X-Response-Time', `${time.toFixed(2)}ms`);
  });

  next();
};

// Request ID middleware
const requestId = (req, res, next) => {
  const uuid = require('uuid');
  req.id = uuid.v4();
  res.setHeader('X-Request-ID', req.id);
  next();
};

// Cache control middleware
const cacheControl = (duration = 0) => {
  return (req, res, next) => {
    if (req.method === 'GET') {
      if (duration > 0) {
        res.setHeader('Cache-Control', `public, max-age=${duration}`);
      } else {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    }
    next();
  };
};

// API versioning middleware
const apiVersion = (version) => {
  return (req, res, next) => {
    res.setHeader('X-API-Version', version);
    req.apiVersion = version;
    next();
  };
};

// Performance monitoring middleware
const performanceMonitor = (req, res, next) => {
  const start = Date.now();

  const cleanup = () => {
    const duration = Date.now() - start;

    // Log slow requests
    if (duration > 1000) {
      console.warn(`Slow request detected: ${req.method} ${req.originalUrl} took ${duration}ms`);
    }

    // Collect metrics (integrate with monitoring service)
    const metrics = {
      method: req.method,
      path: req.route?.path || req.path,
      statusCode: res.statusCode,
      duration,
      timestamp: new Date().toISOString()
    };

    // In production, send to monitoring service
    if (process.env.NODE_ENV === 'production') {
      // sendMetrics(metrics);
    }
  };

  res.on('finish', cleanup);
  res.on('close', cleanup);

  next();
};

// Timeout middleware
const timeout = (duration = 30000) => {
  return (req, res, next) => {
    const timeoutId = setTimeout(() => {
      if (!res.headersSent) {
        res.status(408).json({
          success: false,
          message: 'Request timeout'
        });
      }
    }, duration);

    res.on('finish', () => clearTimeout(timeoutId));
    res.on('close', () => clearTimeout(timeoutId));

    next();
  };
};

// Correlation ID middleware
const correlationId = (req, res, next) => {
  const correlationId = req.headers['x-correlation-id'] || require('uuid').v4();
  req.correlationId = correlationId;
  res.setHeader('X-Correlation-ID', correlationId);
  next();
};

// Export all middleware
module.exports = {
  compressionMiddleware,
  rateLimiters,
  speedLimiter,
  requestSizeLimiter,
  securityHeaders,
  mongoSanitizer,
  hppProtection,
  responseTime,
  requestId,
  cacheControl,
  apiVersion,
  performanceMonitor,
  timeout,
  correlationId,

  // Convenience function to apply all performance middleware
  applyAll: (app) => {
    app.use(securityHeaders);
    app.use(compressionMiddleware);
    app.use(mongoSanitizer);
    app.use(hppProtection);
    app.use(responseTime);
    app.use(requestId);
    app.use(correlationId);
    app.use(performanceMonitor);
    app.use(timeout());
  }
};