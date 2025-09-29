const Redis = require('ioredis');
const NodeCache = require('node-cache');
const logger = require('../utils/logger');

class CacheConfig {
  constructor() {
    // L1 Cache: In-memory cache for ultra-fast access
    this.l1Cache = new NodeCache({
      stdTTL: 60, // 60 seconds default TTL
      checkperiod: 120, // Check for expired keys every 120 seconds
      useClones: false, // Don't clone objects (better performance)
      maxKeys: 10000, // Maximum number of keys
      deleteOnExpire: true
    });

    // L2 Cache: Redis for distributed caching
    this.l2Cache = null;
    this.cacheEnabled = process.env.REDIS_ENABLED === 'true';

    // Cache configuration
    this.config = {
      ttl: {
        short: 60,        // 1 minute
        medium: 300,      // 5 minutes
        long: 3600,       // 1 hour
        extended: 86400,  // 24 hours
        user: 600,        // 10 minutes for user data
        permissions: 1800, // 30 minutes for permissions
        statistics: 300,   // 5 minutes for statistics
        search: 180,      // 3 minutes for search results
        aggregation: 600  // 10 minutes for aggregations
      },
      patterns: {
        user: 'user:{orgId}:{userId}',
        student: 'student:{orgId}:{studentId}',
        class: 'class:{orgId}:{grade}:{section}',
        permissions: 'permissions:{orgId}:{userId}',
        role: 'role:{orgId}:{roleId}',
        organization: 'org:{orgId}',
        dashboard: 'dashboard:{orgId}:{type}',
        statistics: 'stats:{orgId}:{type}:{date}',
        search: 'search:{orgId}:{hash}',
        list: 'list:{orgId}:{entity}:{page}:{limit}',
        count: 'count:{orgId}:{entity}:{filter}'
      }
    };

    // Cache hit/miss statistics
    this.stats = {
      l1: { hits: 0, misses: 0, sets: 0, deletes: 0 },
      l2: { hits: 0, misses: 0, sets: 0, deletes: 0 },
      startTime: Date.now()
    };

    // Initialize Redis if enabled
    if (this.cacheEnabled) {
      this.initializeRedis();
    }

    // Set up L1 cache event handlers
    this.setupL1Events();
  }

  initializeRedis() {
    try {
      // Create Redis cluster for high availability (if configured)
      if (process.env.REDIS_CLUSTER === 'true') {
        this.l2Cache = new Redis.Cluster([
          {
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT) || 6379
          }
        ], {
          redisOptions: {
            password: process.env.REDIS_PASSWORD,
            db: parseInt(process.env.REDIS_DB) || 0,
            commandTimeout: 5000,
            reconnectOnError: (err) => {
              const targetError = 'READONLY';
              if (err.message.includes(targetError)) {
                return true;
              }
              return false;
            }
          },
          clusterRetryStrategy: (times) => {
            const delay = Math.min(times * 100, 2000);
            return delay;
          },
          enableReadyCheck: true,
          maxRetriesPerRequest: 3,
          retryDelayOnFailover: 100,
          retryDelayOnClusterDown: 300,
          slotsRefreshTimeout: 10000,
          slotsRefreshInterval: 30000
        });
      } else {
        // Standard Redis connection
        this.l2Cache = new Redis({
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT) || 6379,
          password: process.env.REDIS_PASSWORD,
          db: parseInt(process.env.REDIS_DB) || 0,
          family: 4,
          connectTimeout: 10000,
          commandTimeout: 5000,
          keepAlive: 30000,
          enableOfflineQueue: true,
          maxRetriesPerRequest: 3,
          retryStrategy: (times) => {
            const delay = Math.min(times * 50, 2000);
            return delay;
          },
          reconnectOnError: (err) => {
            const targetError = 'READONLY';
            if (err.message.includes(targetError)) {
              return true;
            }
            return false;
          },
          lazyConnect: false,
          keyPrefix: process.env.REDIS_KEY_PREFIX || 'edumanage:'
        });

        // Connection pool for better performance
        this.l2Cache.on('connect', () => {
          logger.info('Redis connected successfully');
        });

        this.l2Cache.on('ready', () => {
          logger.info('Redis ready to accept commands');
          this.setupRedisOptimizations();
        });

        this.l2Cache.on('error', (error) => {
          logger.error('Redis error:', error);
          // Fallback to L1 cache only
          this.cacheEnabled = false;
        });

        this.l2Cache.on('close', () => {
          logger.warn('Redis connection closed');
        });

        this.l2Cache.on('reconnecting', (delay) => {
          logger.info(`Redis reconnecting in ${delay}ms`);
        });
      }
    } catch (error) {
      logger.error('Failed to initialize Redis:', error);
      this.cacheEnabled = false;
    }
  }

  setupL1Events() {
    this.l1Cache.on('set', (key, value) => {
      this.stats.l1.sets++;
      logger.debug(`L1 Cache SET: ${key}`);
    });

    this.l1Cache.on('del', (key, value) => {
      this.stats.l1.deletes++;
      logger.debug(`L1 Cache DELETE: ${key}`);
    });

    this.l1Cache.on('expired', (key, value) => {
      logger.debug(`L1 Cache EXPIRED: ${key}`);
    });

    this.l1Cache.on('flush', () => {
      logger.info('L1 Cache flushed');
    });
  }

  async setupRedisOptimizations() {
    try {
      // Set Redis configuration for better performance (only configurable options)
      await this.l2Cache.config('SET', 'maxmemory-policy', 'allkeys-lru');
      await this.l2Cache.config('SET', 'tcp-keepalive', '60');
      await this.l2Cache.config('SET', 'timeout', '300');
      // Skip tcp-backlog as it's immutable in this Redis instance

      logger.info('Redis optimizations applied');
    } catch (error) {
      logger.warn('Some Redis optimizations could not be applied (this is normal):', error.message);
    }
  }

  // Multi-tier cache operations
  async get(key, options = {}) {
    const startTime = Date.now();

    try {
      // Check L1 cache first
      const l1Value = this.l1Cache.get(key);
      if (l1Value !== undefined) {
        this.stats.l1.hits++;
        logger.debug(`L1 Cache HIT: ${key} (${Date.now() - startTime}ms)`);
        return l1Value;
      }

      this.stats.l1.misses++;

      // Check L2 cache if enabled
      if (this.cacheEnabled && this.l2Cache) {
        const l2Value = await this.l2Cache.get(key);
        if (l2Value) {
          this.stats.l2.hits++;
          const parsed = JSON.parse(l2Value);

          // Populate L1 cache
          if (options.populateL1 !== false) {
            this.l1Cache.set(key, parsed, options.l1TTL || 60);
          }

          logger.debug(`L2 Cache HIT: ${key} (${Date.now() - startTime}ms)`);
          return parsed;
        }
        this.stats.l2.misses++;
      }

      logger.debug(`Cache MISS: ${key} (${Date.now() - startTime}ms)`);
      return null;

    } catch (error) {
      logger.error('Cache get error:', { key, error: error.message });
      return null;
    }
  }

  async set(key, value, ttl, options = {}) {
    try {
      // Set in L1 cache
      const l1TTL = options.l1TTL || Math.min(ttl, 300); // Max 5 minutes in L1
      this.l1Cache.set(key, value, l1TTL);
      this.stats.l1.sets++;

      // Set in L2 cache if enabled
      if (this.cacheEnabled && this.l2Cache) {
        const serialized = JSON.stringify(value);

        if (options.nx) {
          // Set only if not exists
          await this.l2Cache.set(key, serialized, 'EX', ttl, 'NX');
        } else {
          await this.l2Cache.setex(key, ttl, serialized);
        }

        this.stats.l2.sets++;
      }

      return true;
    } catch (error) {
      logger.error('Cache set error:', { key, error: error.message });
      return false;
    }
  }

  async del(key) {
    try {
      // Delete from L1 cache
      this.l1Cache.del(key);
      this.stats.l1.deletes++;

      // Delete from L2 cache if enabled
      if (this.cacheEnabled && this.l2Cache) {
        await this.l2Cache.del(key);
        this.stats.l2.deletes++;
      }

      return true;
    } catch (error) {
      logger.error('Cache delete error:', { key, error: error.message });
      return false;
    }
  }

  async delPattern(pattern) {
    try {
      // Clear matching keys from L1 cache
      const l1Keys = this.l1Cache.keys();
      const regex = new RegExp(pattern.replace(/\*/g, '.*'));
      l1Keys.forEach(key => {
        if (regex.test(key)) {
          this.l1Cache.del(key);
        }
      });

      // Clear from L2 cache if enabled
      if (this.cacheEnabled && this.l2Cache) {
        const stream = this.l2Cache.scanStream({
          match: pattern,
          count: 100
        });

        const pipeline = this.l2Cache.pipeline();

        stream.on('data', (keys) => {
          keys.forEach(key => pipeline.del(key));
        });

        stream.on('end', async () => {
          await pipeline.exec();
        });
      }

      return true;
    } catch (error) {
      logger.error('Cache pattern delete error:', { pattern, error: error.message });
      return false;
    }
  }

  // Batch operations for better performance
  async mget(keys) {
    try {
      const results = new Map();

      // Check L1 cache first
      const l1Results = keys.map(key => ({
        key,
        value: this.l1Cache.get(key)
      }));

      const missingKeys = [];
      l1Results.forEach(({ key, value }) => {
        if (value !== undefined) {
          results.set(key, value);
          this.stats.l1.hits++;
        } else {
          missingKeys.push(key);
          this.stats.l1.misses++;
        }
      });

      // Check L2 cache for missing keys
      if (missingKeys.length > 0 && this.cacheEnabled && this.l2Cache) {
        const l2Values = await this.l2Cache.mget(...missingKeys);

        missingKeys.forEach((key, index) => {
          const value = l2Values[index];
          if (value) {
            const parsed = JSON.parse(value);
            results.set(key, parsed);
            this.stats.l2.hits++;

            // Populate L1 cache
            this.l1Cache.set(key, parsed, 60);
          } else {
            this.stats.l2.misses++;
          }
        });
      }

      return results;
    } catch (error) {
      logger.error('Cache mget error:', error);
      return new Map();
    }
  }

  async mset(entries, ttl = 300) {
    try {
      const pipeline = this.l2Cache?.pipeline();

      for (const [key, value] of entries) {
        // Set in L1 cache
        this.l1Cache.set(key, value, Math.min(ttl, 300));

        // Add to pipeline for L2 cache
        if (pipeline) {
          pipeline.setex(key, ttl, JSON.stringify(value));
        }
      }

      // Execute pipeline for L2 cache
      if (pipeline) {
        await pipeline.exec();
      }

      return true;
    } catch (error) {
      logger.error('Cache mset error:', error);
      return false;
    }
  }

  // Cache warming strategies
  async warmCache(warmingStrategies) {
    try {
      logger.info('Starting cache warming...');

      for (const strategy of warmingStrategies) {
        await strategy();
      }

      logger.info('Cache warming completed');
    } catch (error) {
      logger.error('Cache warming error:', error);
    }
  }

  // Cache key generators
  generateKey(pattern, params) {
    let key = this.config.patterns[pattern] || pattern;

    for (const [param, value] of Object.entries(params)) {
      key = key.replace(`{${param}}`, value);
    }

    return key;
  }

  hashKey(obj) {
    const crypto = require('crypto');
    const str = JSON.stringify(obj, Object.keys(obj).sort());
    return crypto.createHash('md5').update(str).digest('hex');
  }

  // Cache invalidation strategies
  async invalidateUserCache(organizationId, userId) {
    const patterns = [
      this.generateKey('user', { orgId: organizationId, userId }),
      `permissions:${organizationId}:${userId}`,
      `role:${organizationId}:*`,
      `dashboard:${organizationId}:*`
    ];

    for (const pattern of patterns) {
      await this.delPattern(pattern);
    }
  }

  async invalidateOrganizationCache(organizationId) {
    await this.delPattern(`*:${organizationId}:*`);
  }

  // Cache statistics and monitoring
  getStats() {
    const uptime = Date.now() - this.stats.startTime;
    const l1HitRate = this.stats.l1.hits / (this.stats.l1.hits + this.stats.l1.misses) || 0;
    const l2HitRate = this.stats.l2.hits / (this.stats.l2.hits + this.stats.l2.misses) || 0;

    return {
      uptime,
      l1: {
        ...this.stats.l1,
        hitRate: (l1HitRate * 100).toFixed(2) + '%',
        size: this.l1Cache.keys().length,
        memoryUsage: this.l1Cache.getStats()
      },
      l2: {
        ...this.stats.l2,
        hitRate: (l2HitRate * 100).toFixed(2) + '%',
        enabled: this.cacheEnabled
      }
    };
  }

  async getCacheInfo() {
    const stats = this.getStats();

    if (this.cacheEnabled && this.l2Cache) {
      try {
        const info = await this.l2Cache.info('memory');
        const dbSize = await this.l2Cache.dbsize();

        stats.l2.memory = this.parseRedisInfo(info);
        stats.l2.keys = dbSize;
      } catch (error) {
        logger.error('Failed to get Redis info:', error);
      }
    }

    return stats;
  }

  parseRedisInfo(info) {
    const lines = info.split('\r\n');
    const parsed = {};

    lines.forEach(line => {
      const [key, value] = line.split(':');
      if (key && value) {
        parsed[key] = value;
      }
    });

    return {
      usedMemory: parsed.used_memory_human,
      usedMemoryPeak: parsed.used_memory_peak_human,
      memoryFragmentation: parsed.mem_fragmentation_ratio
    };
  }

  async flushAll() {
    try {
      // Flush L1 cache
      this.l1Cache.flushAll();

      // Flush L2 cache if enabled
      if (this.cacheEnabled && this.l2Cache) {
        await this.l2Cache.flushdb();
      }

      logger.info('All caches flushed');
      return true;
    } catch (error) {
      logger.error('Failed to flush caches:', error);
      return false;
    }
  }

  async cleanup() {
    try {
      // Close L1 cache
      this.l1Cache.close();

      // Close Redis connection
      if (this.l2Cache) {
        await this.l2Cache.quit();
      }

      logger.info('Cache connections closed');
    } catch (error) {
      logger.error('Failed to cleanup cache connections:', error);
    }
  }
}

// Export singleton instance
module.exports = new CacheConfig();