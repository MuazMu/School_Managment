const mongoose = require('mongoose');
const logger = require('../utils/logger');
const databaseConfig = require('../config/database.config');
const cacheConfig = require('../config/cache.config');
const indexManager = require('../utils/indexManager');
const performanceMonitor = require('../utils/performanceMonitor');
const queryOptimizer = require('../utils/queryOptimizer');

class OptimizedDatabaseInitializer {
  constructor() {
    this.isInitialized = false;
    this.initStartTime = null;
  }

  async initialize() {
    if (this.isInitialized) {
      logger.info('Database already initialized');
      return { success: true, message: 'Already initialized' };
    }

    this.initStartTime = Date.now();
    const results = {
      connection: false,
      indexes: false,
      cache: false,
      monitoring: false,
      optimization: false,
      errors: []
    };

    try {
      logger.info('=== Starting Optimized Database Initialization ===');

      // Step 1: Connect to database with optimized configuration
      logger.info('Step 1: Connecting to database...');
      await this.connectDatabase();
      results.connection = true;

      // Step 2: Initialize cache system
      logger.info('Step 2: Initializing cache system...');
      await this.initializeCache();
      results.cache = true;

      // Step 3: Create and optimize indexes
      logger.info('Step 3: Creating and optimizing indexes...');
      await this.setupIndexes();
      results.indexes = true;

      // Step 4: Apply database optimizations
      logger.info('Step 4: Applying database optimizations...');
      await this.applyOptimizations();
      results.optimization = true;

      // Step 5: Start performance monitoring
      logger.info('Step 5: Starting performance monitoring...');
      await this.startMonitoring();
      results.monitoring = true;

      // Step 6: Warm up cache with frequently accessed data
      logger.info('Step 6: Warming up cache...');
      await this.warmUpCache();

      // Step 7: Validate setup
      logger.info('Step 7: Validating setup...');
      await this.validateSetup();

      this.isInitialized = true;
      const duration = Date.now() - this.initStartTime;

      logger.info(`=== Database Initialization Completed in ${duration}ms ===`);
      return {
        success: true,
        duration,
        results
      };

    } catch (error) {
      logger.error('Database initialization failed:', error);
      results.errors.push(error.message);

      // Attempt cleanup on failure
      await this.cleanup();

      return {
        success: false,
        duration: Date.now() - this.initStartTime,
        results,
        error: error.message
      };
    }
  }

  async connectDatabase() {
    try {
      // Use optimized connection configuration
      await databaseConfig.connect();

      // Set up connection event handlers
      this.setupConnectionHandlers();

      // Apply production optimizations if needed
      if (process.env.NODE_ENV === 'production') {
        await databaseConfig.optimizeForProduction();
      }

      logger.info('Database connected with optimized configuration');

    } catch (error) {
      logger.error('Database connection failed:', error);
      throw error;
    }
  }

  setupConnectionHandlers() {
    const db = mongoose.connection;

    // Monitor connection pool
    db.on('connectionPoolCreated', (event) => {
      logger.info('Connection pool created', {
        address: event.address,
        maxSize: event.options?.maxPoolSize,
        minSize: event.options?.minPoolSize
      });
    });

    // Monitor slow queries
    db.on('commandStarted', (event) => {
      event._startTime = Date.now();
    });

    db.on('commandSucceeded', (event) => {
      if (event._startTime) {
        const duration = Date.now() - event._startTime;
        if (duration > 100) {
          logger.warn('Slow database command:', {
            command: event.commandName,
            duration: `${duration}ms`,
            database: event.databaseName
          });
        }
      }
    });

    // Handle connection errors
    db.on('error', (error) => {
      logger.error('Database error:', error);

      // Attempt reconnection
      if (error.name === 'MongoNetworkError') {
        setTimeout(() => {
          logger.info('Attempting to reconnect to database...');
          this.connectDatabase();
        }, 5000);
      }
    });
  }

  async initializeCache() {
    try {
      // Cache is initialized in the cacheConfig module
      // Just verify it's working
      const testKey = 'test:connection';
      await cacheConfig.set(testKey, { test: true }, 10);
      const testValue = await cacheConfig.get(testKey);

      if (testValue && testValue.test === true) {
        logger.info('Cache system initialized and verified');
      } else {
        logger.warn('Cache system initialized but verification failed');
      }

      // Clean up test key
      await cacheConfig.del(testKey);

    } catch (error) {
      logger.error('Cache initialization failed:', error);
      // Don't throw - cache is optional for functionality
      logger.warn('Continuing without cache optimization');
    }
  }

  async setupIndexes() {
    try {
      logger.info('Creating database indexes...');

      // Create all indexes
      const indexResults = await indexManager.createAllIndexes();

      // Log results
      let totalCreated = 0;
      let totalExisting = 0;
      let totalFailed = 0;

      for (const [collection, result] of Object.entries(indexResults)) {
        if (result.success) {
          totalCreated += result.created || 0;
          totalExisting += result.existing || 0;
          totalFailed += result.failed || 0;

          logger.info(`Indexes for ${collection}:`, {
            created: result.created,
            existing: result.existing,
            failed: result.failed
          });
        } else {
          logger.error(`Failed to create indexes for ${collection}:`, result.error);
        }
      }

      logger.info('Index creation summary:', {
        totalCreated,
        totalExisting,
        totalFailed
      });

      // Analyze index usage and generate recommendations
      const recommendations = await this.analyzeIndexes();
      if (recommendations.length > 0) {
        logger.info('Index recommendations:', recommendations);
      }

    } catch (error) {
      logger.error('Index setup failed:', error);
      throw error;
    }
  }

  async analyzeIndexes() {
    const recommendations = [];

    try {
      // Analyze key collections
      const collections = ['users', 'students', 'organizations', 'payments'];

      for (const collection of collections) {
        const usage = await indexManager.analyzeIndexUsage(collection);

        if (usage.recommendations && usage.recommendations.length > 0) {
          recommendations.push({
            collection,
            recommendations: usage.recommendations
          });
        }
      }

    } catch (error) {
      logger.error('Index analysis failed:', error);
    }

    return recommendations;
  }

  async applyOptimizations() {
    try {
      logger.info('Applying database optimizations...');

      // Configure connection pool
      const db = mongoose.connection.db;

      // Set database-level options
      await db.admin().command({
        setParameter: 1,
        internalQueryExecMaxBlockingSortBytes: 100000000 // 100MB for sorting
      }).catch(err => logger.debug('Could not set sort memory:', err.message));

      // Enable profiling for slow queries (if in development)
      if (process.env.NODE_ENV === 'development') {
        await db.setProfilingLevel(1, { slowms: 100 });
        logger.info('Database profiling enabled for slow queries (>100ms)');
      }

      // Create capped collections for logs (if needed)
      await this.createCappedCollections();

      // Optimize existing collections
      await this.optimizeCollections();

      logger.info('Database optimizations applied');

    } catch (error) {
      logger.error('Failed to apply optimizations:', error);
      // Don't throw - optimizations are not critical
    }
  }

  async createCappedCollections() {
    try {
      const db = mongoose.connection.db;

      // Create capped collection for system logs
      const collections = await db.listCollections().toArray();
      const collectionNames = collections.map(c => c.name);

      if (!collectionNames.includes('systemlogs')) {
        await db.createCollection('systemlogs', {
          capped: true,
          size: 100000000, // 100MB
          max: 100000 // Max 100k documents
        });
        logger.info('Created capped collection: systemlogs');
      }

      if (!collectionNames.includes('auditlogs')) {
        await db.createCollection('auditlogs', {
          capped: true,
          size: 50000000, // 50MB
          max: 50000 // Max 50k documents
        });
        logger.info('Created capped collection: auditlogs');
      }

    } catch (error) {
      logger.error('Failed to create capped collections:', error);
    }
  }

  async optimizeCollections() {
    try {
      const db = mongoose.connection.db;

      // List of collections to optimize
      const collections = ['users', 'students', 'organizations', 'payments', 'attendances'];

      for (const collName of collections) {
        try {
          // Check if collection exists
          const collection = db.collection(collName);
          const stats = await collection.stats();

          // Compact collection if fragmented
          if (stats.storageSize > stats.size * 2) {
            logger.info(`Compacting collection ${collName} due to fragmentation`);
            await db.command({ compact: collName });
          }

          // Validate collection
          const validation = await db.command({
            validate: collName,
            full: false // Fast validation
          });

          if (!validation.valid) {
            logger.warn(`Collection ${collName} validation failed:`, validation.errors);
          }

        } catch (error) {
          logger.debug(`Could not optimize collection ${collName}:`, error.message);
        }
      }

    } catch (error) {
      logger.error('Collection optimization failed:', error);
    }
  }

  async startMonitoring() {
    try {
      // Start performance monitoring
      performanceMonitor.start(60000); // Monitor every minute

      // Set up query optimization monitoring
      this.setupQueryMonitoring();

      // Set up cache monitoring
      this.setupCacheMonitoring();

      logger.info('Performance monitoring started');

    } catch (error) {
      logger.error('Failed to start monitoring:', error);
      // Don't throw - monitoring is not critical
    }
  }

  setupQueryMonitoring() {
    // Monitor all mongoose models
    mongoose.plugin((schema) => {
      // Track query performance
      schema.pre(['find', 'findOne', 'findOneAndUpdate'], function() {
        this._startTime = Date.now();
        this._modelName = this.model.modelName;
      });

      schema.post(['find', 'findOne', 'findOneAndUpdate'], function(result) {
        if (this._startTime) {
          const duration = Date.now() - this._startTime;

          // Record in performance monitor
          if (global.performanceMonitor) {
            global.performanceMonitor.recordQuery({
              collection: this._modelName,
              operation: this.op,
              duration,
              timestamp: new Date()
            });
          }

          // Log slow queries
          if (duration > 100) {
            logger.warn(`Slow query on ${this._modelName}:`, {
              operation: this.op,
              duration: `${duration}ms`,
              filter: this.getFilter()
            });

            // Suggest optimization
            queryOptimizer.suggestIndex(
              this._modelName,
              Object.keys(this.getFilter()),
              'slow_query'
            );
          }
        }
      });
    });
  }

  setupCacheMonitoring() {
    // Monitor cache performance every 5 minutes
    setInterval(async () => {
      const cacheStats = await cacheConfig.getCacheInfo();

      // Check cache hit rates
      if (cacheStats.l1 && cacheStats.l1.hitRate) {
        const hitRate = parseFloat(cacheStats.l1.hitRate);
        if (hitRate < 50) {
          logger.warn(`Low L1 cache hit rate: ${hitRate}%`);
        }
      }

      if (cacheStats.l2 && cacheStats.l2.hitRate) {
        const hitRate = parseFloat(cacheStats.l2.hitRate);
        if (hitRate < 60) {
          logger.warn(`Low L2 cache hit rate: ${hitRate}%`);
        }
      }

    }, 5 * 60 * 1000); // Every 5 minutes
  }

  async warmUpCache() {
    try {
      logger.info('Warming up cache with frequently accessed data...');

      const warmingStrategies = [
        // Warm organization data
        async () => {
          const Organization = require('../models/Organization');
          const orgs = await Organization.find({ isActive: true })
            .select('organizationId name subscription settings')
            .lean();

          for (const org of orgs) {
            const cacheKey = cacheConfig.generateKey('organization', {
              orgId: org.organizationId
            });
            await cacheConfig.set(cacheKey, org, cacheConfig.config.ttl.extended);
          }

          logger.debug(`Cached ${orgs.length} organizations`);
        },

        // Warm role and permission data
        async () => {
          const Role = require('../models/Role');
          const roles = await Role.find({ isActive: true })
            .populate('permissions.permission')
            .lean();

          for (const role of roles) {
            const cacheKey = cacheConfig.generateKey('role', {
              orgId: role.organizationId,
              roleId: role._id
            });
            await cacheConfig.set(cacheKey, role, cacheConfig.config.ttl.permissions);
          }

          logger.debug(`Cached ${roles.length} roles`);
        }
      ];

      // Execute warming strategies
      await cacheConfig.warmCache(warmingStrategies);

      logger.info('Cache warming completed');

    } catch (error) {
      logger.error('Cache warming failed:', error);
      // Don't throw - cache warming is not critical
    }
  }

  async validateSetup() {
    const validation = {
      database: false,
      indexes: false,
      cache: false,
      monitoring: false
    };

    try {
      // Validate database connection
      await mongoose.connection.db.admin().ping();
      validation.database = true;

      // Validate indexes
      const indexReport = await indexManager.validateIndexes();
      validation.indexes = Object.values(indexReport).every(r => r.valid !== false);

      // Validate cache
      const cacheHealth = await cacheConfig.getCacheInfo();
      validation.cache = cacheHealth.l1 || cacheHealth.l2?.enabled;

      // Validate monitoring
      const monitoringReport = performanceMonitor.getReport();
      validation.monitoring = monitoringReport.monitoring;

      logger.info('Setup validation:', validation);

      if (!Object.values(validation).every(v => v)) {
        logger.warn('Some components failed validation:', validation);
      }

      return validation;

    } catch (error) {
      logger.error('Setup validation failed:', error);
      return validation;
    }
  }

  async getHealthStatus() {
    try {
      const health = {
        status: 'unknown',
        timestamp: new Date(),
        components: {}
      };

      // Check database
      try {
        await mongoose.connection.db.admin().ping();
        const dbStats = await databaseConfig.getConnectionStats();
        health.components.database = {
          status: 'healthy',
          connections: dbStats?.connection?.current,
          uptime: dbStats?.connection?.uptime
        };
      } catch (error) {
        health.components.database = {
          status: 'unhealthy',
          error: error.message
        };
      }

      // Check cache
      const cacheStats = await cacheConfig.getCacheInfo();
      health.components.cache = {
        status: cacheStats.l1 ? 'healthy' : 'degraded',
        l1HitRate: cacheStats.l1?.hitRate,
        l2HitRate: cacheStats.l2?.hitRate
      };

      // Check monitoring
      const monitoringReport = performanceMonitor.getReport();
      health.components.monitoring = {
        status: monitoringReport.monitoring ? 'healthy' : 'stopped',
        totalQueries: monitoringReport.summary?.queries?.total,
        slowQueries: monitoringReport.summary?.queries?.slowQueries
      };

      // Check indexes
      const indexReport = await indexManager.getAllIndexStats();
      health.components.indexes = {
        status: 'healthy',
        totalIndexes: Object.values(indexReport).reduce((sum, coll) => sum + (coll.indexCount || 0), 0)
      };

      // Overall status
      const statuses = Object.values(health.components).map(c => c.status);
      if (statuses.every(s => s === 'healthy')) {
        health.status = 'healthy';
      } else if (statuses.some(s => s === 'unhealthy')) {
        health.status = 'unhealthy';
      } else {
        health.status = 'degraded';
      }

      return health;

    } catch (error) {
      logger.error('Failed to get health status:', error);
      return {
        status: 'error',
        error: error.message,
        timestamp: new Date()
      };
    }
  }

  async cleanup() {
    try {
      logger.info('Cleaning up database resources...');

      // Stop monitoring
      performanceMonitor.stop();

      // Close cache connections
      await cacheConfig.cleanup();

      // Close database connection
      await databaseConfig.disconnect();

      logger.info('Database cleanup completed');

    } catch (error) {
      logger.error('Cleanup failed:', error);
    }
  }

  async getPerformanceReport() {
    const report = {
      timestamp: new Date(),
      uptime: this.isInitialized ? Date.now() - this.initStartTime : 0,
      database: await databaseConfig.getConnectionStats(),
      cache: await cacheConfig.getCacheInfo(),
      monitoring: performanceMonitor.getReport(),
      queries: queryOptimizer.getPerformanceReport(),
      indexes: await indexManager.generateIndexReport()
    };

    return report;
  }
}

// Export singleton instance
const optimizedInitializer = new OptimizedDatabaseInitializer();

module.exports = {
  initialize: () => optimizedInitializer.initialize(),
  getHealthStatus: () => optimizedInitializer.getHealthStatus(),
  cleanup: () => optimizedInitializer.cleanup(),
  getPerformanceReport: () => optimizedInitializer.getPerformanceReport(),
  validateSetup: () => optimizedInitializer.validateSetup()
};