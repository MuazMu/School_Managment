const redis = require('../cache/redisClient');
const logger = require('../utils/logger');

/**
 * Create a cache middleware
 * @param {Number} duration - Cache duration in seconds
 * @param {Object} options - Additional cache options
 * @returns {Function} Express middleware
 */
const cache = (duration = 300, options = {}) => {
  return async (req, res, next) => {
    // Skip caching for non-GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Skip caching if user explicitly requests fresh data
    if (req.headers['cache-control'] === 'no-cache' || req.query.nocache) {
      return next();
    }

    // Generate cache key
    const cacheKey = generateCacheKey(req, options);

    try {
      // Try to get data from cache
      const cachedData = await redis.get(cacheKey);

      if (cachedData) {
        // Parse cached data
        const data = JSON.parse(cachedData);

        // Add cache headers
        res.set({
          'X-Cache': 'HIT',
          'X-Cache-TTL': await redis.ttl(cacheKey),
          'Cache-Control': `private, max-age=${duration}`
        });

        logger.debug('Cache hit', { key: cacheKey, path: req.path });

        return res.status(200).json(data);
      }

      // Cache miss - continue to route handler
      logger.debug('Cache miss', { key: cacheKey, path: req.path });

      // Store original res.json method
      const originalJson = res.json.bind(res);

      // Override res.json to cache the response
      res.json = function(body) {
        // Only cache successful responses
        if (res.statusCode === 200) {
          // Cache the response
          redis.setex(cacheKey, duration, JSON.stringify(body))
            .catch(error => {
              logger.error('Failed to cache response', { error, key: cacheKey });
            });

          // Add cache headers
          res.set({
            'X-Cache': 'MISS',
            'Cache-Control': `private, max-age=${duration}`
          });
        }

        // Call original json method
        return originalJson(body);
      };

      next();
    } catch (error) {
      logger.error('Cache middleware error', { error, key: cacheKey });
      // Continue without caching on error
      next();
    }
  };
};

/**
 * Generate a cache key based on request
 * @param {Object} req - Express request object
 * @param {Object} options - Cache options
 * @returns {String} Cache key
 */
function generateCacheKey(req, options = {}) {
  const { prefix = 'cache', includeUser = true, includeQuery = true } = options;

  let key = `${prefix}:${req.path}`;

  // Include user ID in key if authenticated (for user-specific data)
  if (includeUser && req.user && req.user.userId) {
    key += `:user:${req.user.userId}`;
  } else if (includeUser && req.user && req.user.organizationId) {
    // Include organization ID for org-wide data
    key += `:org:${req.user.organizationId}`;
  }

  // Include query parameters in key
  if (includeQuery && Object.keys(req.query).length > 0) {
    const queryString = Object.keys(req.query)
      .sort()
      .map(key => `${key}=${req.query[key]}`)
      .join('&');
    key += `:query:${queryString}`;
  }

  return key;
}

/**
 * Clear cache for a specific pattern
 * @param {String} pattern - Cache key pattern
 */
async function clearCache(pattern) {
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
      logger.info('Cache cleared', { pattern, count: keys.length });
    }
  } catch (error) {
    logger.error('Failed to clear cache', { error, pattern });
  }
}

/**
 * Clear user-specific cache
 * @param {String} userId - User ID
 */
async function clearUserCache(userId) {
  return clearCache(`*:user:${userId}:*`);
}

/**
 * Clear organization-specific cache
 * @param {String} organizationId - Organization ID
 */
async function clearOrganizationCache(organizationId) {
  return clearCache(`*:org:${organizationId}:*`);
}

/**
 * Cache middleware for different durations
 */
const cacheStrategies = {
  // Very short cache for real-time data (30 seconds)
  realtime: cache(30, { prefix: 'realtime' }),

  // Short cache for frequently changing data (2 minutes)
  short: cache(120, { prefix: 'short' }),

  // Medium cache for moderately changing data (5 minutes)
  medium: cache(300, { prefix: 'medium' }),

  // Long cache for rarely changing data (15 minutes)
  long: cache(900, { prefix: 'long' }),

  // Very long cache for static data (1 hour)
  static: cache(3600, { prefix: 'static' }),

  // User-specific cache (5 minutes)
  user: cache(300, { prefix: 'user', includeUser: true }),

  // Organization-wide cache (10 minutes)
  organization: cache(600, { prefix: 'org', includeUser: true, includeQuery: true })
};

module.exports = cache;
module.exports.clearCache = clearCache;
module.exports.clearUserCache = clearUserCache;
module.exports.clearOrganizationCache = clearOrganizationCache;
module.exports.cacheStrategies = cacheStrategies;
module.exports.generateCacheKey = generateCacheKey;