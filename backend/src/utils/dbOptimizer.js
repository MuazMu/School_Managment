const mongoose = require('mongoose');
const Redis = require('ioredis');
const logger = require('./logger');

class DatabaseOptimizer {
  constructor() {
    this.redis = null;
    this.cacheEnabled = process.env.REDIS_ENABLED === 'true';
    this.defaultTTL = 300; // 5 minutes default cache TTL

    if (this.cacheEnabled) {
      this.initializeRedis();
    }
  }

  initializeRedis() {
    try {
      this.redis = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD,
        db: process.env.REDIS_DB || 0,
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: 3,
        lazyConnect: true,
        keepAlive: 30000,
        connectionTimeout: 10000,
        commandTimeout: 5000
      });

      this.redis.on('connect', () => {
        logger.info('Redis connected successfully');
      });

      this.redis.on('error', (error) => {
        logger.error('Redis connection error:', error);
      });

      this.redis.on('close', () => {
        logger.warn('Redis connection closed');
      });

    } catch (error) {
      logger.error('Failed to initialize Redis:', error);
      this.cacheEnabled = false;
    }
  }

  // Cache management
  async get(key) {
    if (!this.cacheEnabled || !this.redis) {
      return null;
    }

    try {
      const cached = await this.redis.get(key);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      logger.error('Cache get error:', error);
      return null;
    }
  }

  async set(key, value, ttl = this.defaultTTL) {
    if (!this.cacheEnabled || !this.redis) {
      return false;
    }

    try {
      await this.redis.setex(key, ttl, JSON.stringify(value));
      return true;
    } catch (error) {
      logger.error('Cache set error:', error);
      return false;
    }
  }

  async del(key) {
    if (!this.cacheEnabled || !this.redis) {
      return false;
    }

    try {
      await this.redis.del(key);
      return true;
    } catch (error) {
      logger.error('Cache delete error:', error);
      return false;
    }
  }

  async delPattern(pattern) {
    if (!this.cacheEnabled || !this.redis) {
      return false;
    }

    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
      return true;
    } catch (error) {
      logger.error('Cache pattern delete error:', error);
      return false;
    }
  }

  // Cache key generators
  generateCacheKey(type, organizationId, ...params) {
    return `${type}:${organizationId}:${params.join(':')}`;
  }

  generateUserCacheKey(organizationId, userId) {
    return this.generateCacheKey('user', organizationId, userId);
  }

  generateStudentCacheKey(organizationId, studentId) {
    return this.generateCacheKey('student', organizationId, studentId);
  }

  generateClassCacheKey(organizationId, gradeLevel, section) {
    return this.generateCacheKey('class', organizationId, gradeLevel, section);
  }

  // Optimized query builders
  buildOptimizedQuery(model, baseQuery, options = {}) {
    let query = model.find(baseQuery);

    // Apply pagination
    if (options.page && options.limit) {
      const skip = (options.page - 1) * options.limit;
      query = query.skip(skip).limit(options.limit);
    }

    // Apply sorting
    if (options.sort) {
      query = query.sort(options.sort);
    }

    // Apply field selection
    if (options.select) {
      query = query.select(options.select);
    }

    // Apply population
    if (options.populate) {
      if (Array.isArray(options.populate)) {
        options.populate.forEach(pop => query = query.populate(pop));
      } else {
        query = query.populate(options.populate);
      }
    }

    // Apply lean for better performance when no document methods needed
    if (options.lean !== false) {
      query = query.lean();
    }

    return query;
  }

  // Cached query wrapper
  async cachedQuery(cacheKey, queryFn, ttl = this.defaultTTL) {
    // Try to get from cache first
    const cached = await this.get(cacheKey);
    if (cached) {
      return cached;
    }

    // Execute query if not in cache
    const result = await queryFn();

    // Cache the result
    await this.set(cacheKey, result, ttl);

    return result;
  }

  // Bulk operations
  async bulkInsert(model, documents, options = {}) {
    const batchSize = options.batchSize || 1000;
    const batches = [];

    for (let i = 0; i < documents.length; i += batchSize) {
      batches.push(documents.slice(i, i + batchSize));
    }

    const results = [];
    for (const batch of batches) {
      try {
        const result = await model.insertMany(batch, {
          ordered: false,
          rawResult: true,
          ...options
        });
        results.push(result);
      } catch (error) {
        logger.error('Bulk insert error:', error);
        throw error;
      }
    }

    return results;
  }

  async bulkUpdate(model, updates, options = {}) {
    const bulkOps = updates.map(update => ({
      updateOne: {
        filter: update.filter,
        update: update.update,
        upsert: update.upsert || false
      }
    }));

    return await model.bulkWrite(bulkOps, {
      ordered: false,
      ...options
    });
  }

  // Aggregation optimizations
  buildOptimizedAggregation(pipeline, options = {}) {
    const optimizedPipeline = [...pipeline];

    // Add $match early in pipeline for better performance
    if (options.match) {
      optimizedPipeline.unshift({ $match: options.match });
    }

    // Add pagination stages
    if (options.page && options.limit) {
      const skip = (options.page - 1) * options.limit;
      optimizedPipeline.push({ $skip: skip });
      optimizedPipeline.push({ $limit: options.limit });
    }

    // Add sort stage
    if (options.sort) {
      optimizedPipeline.push({ $sort: options.sort });
    }

    return optimizedPipeline;
  }

  // Index management
  async createIndexes(model, indexes) {
    try {
      for (const index of indexes) {
        await model.createIndex(index.fields, index.options);
        logger.info(`Index created: ${JSON.stringify(index.fields)}`);
      }
    } catch (error) {
      logger.error('Index creation error:', error);
      throw error;
    }
  }

  async analyzeQueryPerformance(model, query) {
    try {
      const explained = await model.find(query).explain('executionStats');

      const stats = {
        executionTimeMS: explained.executionStats.executionTimeMillis,
        totalDocsExamined: explained.executionStats.totalDocsExamined,
        totalDocsReturned: explained.executionStats.totalDocsReturned,
        indexesUsed: explained.executionStats.executionStages?.indexName || 'none',
        efficiency: explained.executionStats.totalDocsReturned / explained.executionStats.totalDocsExamined
      };

      logger.info('Query performance stats:', stats);
      return stats;
    } catch (error) {
      logger.error('Query analysis error:', error);
      return null;
    }
  }

  // Connection optimization
  optimizeConnection() {
    // Set connection pool settings
    mongoose.connection.db.options.maxPoolSize = 10;
    mongoose.connection.db.options.minPoolSize = 2;
    mongoose.connection.db.options.maxIdleTimeMS = 30000;
    mongoose.connection.db.options.serverSelectionTimeoutMS = 5000;
    mongoose.connection.db.options.socketTimeoutMS = 45000;

    // Enable query optimization
    mongoose.set('debug', process.env.NODE_ENV === 'development');
  }

  // Cache invalidation patterns
  async invalidateUserCache(organizationId, userId) {
    const patterns = [
      this.generateUserCacheKey(organizationId, userId),
      this.generateCacheKey('users', organizationId, '*'),
      this.generateCacheKey('dashboard', organizationId, '*')
    ];

    for (const pattern of patterns) {
      await this.delPattern(pattern);
    }
  }

  async invalidateStudentCache(organizationId, studentId, gradeLevel, section) {
    const patterns = [
      this.generateStudentCacheKey(organizationId, studentId),
      this.generateCacheKey('students', organizationId, '*'),
      this.generateClassCacheKey(organizationId, gradeLevel, section),
      this.generateCacheKey('attendance', organizationId, '*'),
      this.generateCacheKey('grades', organizationId, '*'),
      this.generateCacheKey('dashboard', organizationId, '*')
    ];

    for (const pattern of patterns) {
      await this.delPattern(pattern);
    }
  }

  async invalidateOrganizationCache(organizationId) {
    await this.delPattern(`*:${organizationId}:*`);
  }

  // Performance monitoring
  async getConnectionStats() {
    const db = mongoose.connection.db;

    try {
      const stats = await db.stats();
      return {
        collections: stats.collections,
        dataSize: stats.dataSize,
        indexSize: stats.indexSize,
        storageSize: stats.storageSize,
        documents: stats.objects
      };
    } catch (error) {
      logger.error('Failed to get database stats:', error);
      return null;
    }
  }

  async getCacheStats() {
    if (!this.cacheEnabled || !this.redis) {
      return null;
    }

    try {
      const info = await this.redis.info('memory');
      const memoryInfo = info.split('\r\n').reduce((acc, line) => {
        const [key, value] = line.split(':');
        if (key && value) {
          acc[key] = value;
        }
        return acc;
      }, {});

      return {
        usedMemory: memoryInfo.used_memory,
        usedMemoryHuman: memoryInfo.used_memory_human,
        usedMemoryPeak: memoryInfo.used_memory_peak,
        connectedClients: await this.redis.client('list')
      };
    } catch (error) {
      logger.error('Failed to get cache stats:', error);
      return null;
    }
  }

  // Query optimization helpers
  optimizeTextSearch(searchTerm, fields) {
    if (!searchTerm || searchTerm.length < 2) {
      return {};
    }

    const searchRegex = new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    return {
      $or: fields.map(field => ({
        [field]: searchRegex
      }))
    };
  }

  buildDateRangeQuery(field, startDate, endDate) {
    const query = {};

    if (startDate || endDate) {
      query[field] = {};

      if (startDate) {
        query[field].$gte = new Date(startDate);
      }

      if (endDate) {
        query[field].$lte = new Date(endDate);
      }
    }

    return query;
  }

  // Cleanup operations
  async cleanup() {
    if (this.redis) {
      await this.redis.quit();
    }
  }

  // Health check
  async healthCheck() {
    const health = {
      database: false,
      cache: false,
      timestamp: new Date().toISOString()
    };

    // Check database connection
    try {
      await mongoose.connection.db.admin().ping();
      health.database = true;
    } catch (error) {
      logger.error('Database health check failed:', error);
    }

    // Check cache connection
    if (this.cacheEnabled && this.redis) {
      try {
        await this.redis.ping();
        health.cache = true;
      } catch (error) {
        logger.error('Cache health check failed:', error);
      }
    } else {
      health.cache = !this.cacheEnabled; // Mark as healthy if not enabled
    }

    return health;
  }
}

// Singleton instance
const dbOptimizer = new DatabaseOptimizer();

module.exports = dbOptimizer;