const mongoose = require('mongoose');
const logger = require('../utils/logger');

class DatabaseConfig {
  constructor() {
    // Development-specific simplified options
    if (process.env.NODE_ENV === 'development') {
      this.connectionOptions = {
        directConnection: true,
        serverSelectionTimeoutMS: 2000,
        socketTimeoutMS: 10000,
        connectTimeoutMS: 5000,
        maxPoolSize: 20,
        minPoolSize: 5,
        autoIndex: true,
        autoCreate: true,
        maxIdleTimeMS: 10000,
        heartbeatFrequencyMS: 5000,
        retryWrites: true,
        retryReads: true
      };
      return;
    }

    this.connectionOptions = {
      // Connection pooling settings
      maxPoolSize: parseInt(process.env.DB_MAX_POOL_SIZE) || 100,
      minPoolSize: parseInt(process.env.DB_MIN_POOL_SIZE) || 10,

      // Timeout settings
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 10000,

      // Heartbeat and monitoring
      heartbeatFrequencyMS: 10000,

      // Write concern for data consistency
      w: 'majority',
      wtimeoutMS: 5000,
      journal: true,

      // Read preference for scaling
      readPreference: process.env.DB_READ_PREFERENCE || 'primaryPreferred',
      readConcern: { level: 'majority' },

      // Retry settings
      retryWrites: true,
      retryReads: true,

      // Connection maintenance
      maxIdleTimeMS: 30000,
      compressors: ['snappy', 'zlib'],

      // SSL/TLS settings (production)
      ssl: process.env.NODE_ENV === 'production',
      sslValidate: process.env.NODE_ENV === 'production',

      // Authentication
      authSource: process.env.DB_AUTH_SOURCE || 'admin',

      // Performance optimizations
      directConnection: false,

      // Auto index creation (disable in production)
      autoIndex: process.env.NODE_ENV !== 'production',
      autoCreate: process.env.NODE_ENV !== 'production'
    };

    // Production-specific optimizations
    if (process.env.NODE_ENV === 'production') {
      this.connectionOptions = {
        ...this.connectionOptions,
        maxPoolSize: 150,
        minPoolSize: 20,
        maxIdleTimeMS: 60000,
        // Connection string should include replica set
        replicaSet: process.env.DB_REPLICA_SET,
        // Read from secondaries for better distribution
        readPreference: 'secondaryPreferred',
        // Longer timeouts for production
        socketTimeoutMS: 60000,
        serverSelectionTimeoutMS: 10000
      };
    }
  }

  getConnectionString() {
    const defaultUri = 'mongodb://localhost:27017/school_management';
    let uri = process.env.MONGODB_URI || defaultUri;

    // For development, use simple connection
    if (process.env.NODE_ENV === 'development') {
      return uri;
    }

    // Add connection parameters to URI if not present
    if (!uri.includes('?')) {
      uri += '?';
    } else {
      uri += '&';
    }

    // Add essential parameters
    const params = [
      `maxPoolSize=${this.connectionOptions.maxPoolSize}`,
      `minPoolSize=${this.connectionOptions.minPoolSize}`,
      `retryWrites=true`,
      `w=majority`
    ];

    if (process.env.NODE_ENV === 'production') {
      params.push('compressors=snappy,zlib');
      params.push('readPreference=secondaryPreferred');
    }

    return uri + params.join('&');
  }

  async connect() {
    try {
      const uri = this.getConnectionString();

      logger.info('Attempting database connection...', {
        maxPoolSize: this.connectionOptions.maxPoolSize,
        minPoolSize: this.connectionOptions.minPoolSize,
        environment: process.env.NODE_ENV
      });

      await mongoose.connect(uri, this.connectionOptions);

      // Configure mongoose settings
      this.configureMongoose();

      // Set up connection monitoring
      this.setupConnectionMonitoring();

      // Set up connection pool monitoring
      this.setupPoolMonitoring();

      logger.info('Database connected successfully');
      return mongoose.connection;

    } catch (error) {
      logger.error('Database connection failed:', error);
      throw error;
    }
  }

  configureMongoose() {
    // Enable query debugging in development
    mongoose.set('debug', process.env.NODE_ENV === 'development' && process.env.DEBUG_QUERIES === 'true');

    // Set default query options
    mongoose.set('strictQuery', true);

    // Buffer commands when disconnected
    mongoose.set('bufferCommands', false);
    mongoose.set('bufferTimeoutMS', 5000);

    // Enable explain for slow queries
    if (process.env.ENABLE_QUERY_EXPLAIN === 'true') {
      mongoose.plugin(this.explainPlugin);
    }

    // Add query performance monitoring
    mongoose.plugin(this.performancePlugin);
  }

  setupConnectionMonitoring() {
    const db = mongoose.connection;

    db.on('connected', () => {
      logger.info('MongoDB connected');
    });

    db.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    db.on('reconnected', () => {
      logger.info('MongoDB reconnected');
    });

    db.on('error', (error) => {
      logger.error('MongoDB connection error:', error);
    });

    db.on('reconnectFailed', () => {
      logger.error('MongoDB reconnection failed');
      // Implement exponential backoff retry
      setTimeout(() => this.connect(), 5000);
    });

    // Monitor server events
    db.on('serverOpening', () => {
      logger.debug('MongoDB server opening');
    });

    db.on('serverClosed', () => {
      logger.debug('MongoDB server closed');
    });

    db.on('serverDescriptionChanged', (event) => {
      logger.debug('Server description changed:', {
        address: event.address,
        previousDescription: event.previousDescription?.type,
        newDescription: event.newDescription?.type
      });
    });
  }

  setupPoolMonitoring() {
    const db = mongoose.connection;

    // Connection pool events
    db.on('connectionPoolCreated', (event) => {
      logger.info('Connection pool created:', {
        address: event.address,
        options: event.options
      });
    });

    db.on('connectionPoolClosed', (event) => {
      logger.info('Connection pool closed:', {
        address: event.address
      });
    });

    db.on('connectionCreated', (event) => {
      logger.debug('New connection created:', {
        address: event.address,
        connectionId: event.connectionId
      });
    });

    db.on('connectionClosed', (event) => {
      logger.debug('Connection closed:', {
        address: event.address,
        connectionId: event.connectionId,
        reason: event.reason
      });
    });

    db.on('connectionCheckOutStarted', (event) => {
      logger.debug('Connection checkout started:', {
        address: event.address
      });
    });

    db.on('connectionCheckedOut', (event) => {
      logger.debug('Connection checked out:', {
        address: event.address,
        connectionId: event.connectionId
      });
    });

    db.on('connectionCheckedIn', (event) => {
      logger.debug('Connection checked in:', {
        address: event.address,
        connectionId: event.connectionId
      });
    });

    db.on('connectionCheckOutFailed', (event) => {
      logger.error('Connection checkout failed:', {
        address: event.address,
        reason: event.reason
      });
    });

    // Pool cleared (important for monitoring)
    db.on('connectionPoolCleared', (event) => {
      logger.warn('Connection pool cleared:', {
        address: event.address,
        serviceId: event.serviceId
      });
    });
  }

  // Plugin to add explain to slow queries
  explainPlugin(schema) {
    schema.pre(['find', 'findOne', 'findOneAndUpdate', 'update', 'updateOne', 'deleteOne'], async function() {
      const startTime = Date.now();

      this.on('complete', async function(result) {
        const duration = Date.now() - startTime;

        // Log slow queries (> 100ms)
        if (duration > 100) {
          try {
            const explained = await this.explain('executionStats');
            logger.warn('Slow query detected:', {
              operation: this.op,
              duration: `${duration}ms`,
              filter: this.getFilter(),
              executionStats: explained.executionStats,
              indexesUsed: explained.executionStats?.executionStages?.indexName || 'COLLSCAN'
            });
          } catch (error) {
            logger.error('Failed to explain query:', error);
          }
        }
      });
    });
  }

  // Plugin to monitor query performance
  performancePlugin(schema) {
    // Track query execution time
    schema.pre(['find', 'findOne', 'findOneAndUpdate', 'update', 'updateOne', 'deleteOne'], function() {
      this._startTime = Date.now();
    });

    schema.post(['find', 'findOne', 'findOneAndUpdate', 'update', 'updateOne', 'deleteOne'], function() {
      if (this._startTime) {
        const duration = Date.now() - this._startTime;

        // Emit performance metrics (can be collected by monitoring service)
        if (global.performanceMonitor) {
          global.performanceMonitor.recordQuery({
            collection: this.mongooseCollection?.name || 'unknown',
            operation: this.op,
            duration,
            timestamp: new Date()
          });
        }

        // Log extremely slow queries (> 1000ms)
        if (duration > 1000) {
          logger.error('Extremely slow query:', {
            collection: this.mongooseCollection?.name || 'unknown',
            operation: this.op,
            duration: `${duration}ms`,
            filter: JSON.stringify(this.getFilter())
          });
        }
      }
    });
  }

  async getConnectionStats() {
    try {
      const admin = mongoose.connection.db.admin();

      // Get server status
      const serverStatus = await admin.serverStatus();

      // Get connection metrics
      const connectionMetrics = {
        current: serverStatus.connections?.current || 0,
        available: serverStatus.connections?.available || 0,
        totalCreated: serverStatus.connections?.totalCreated || 0,
        activeClients: serverStatus.globalLock?.activeClients || {},
        currentQueue: serverStatus.globalLock?.currentQueue || {},
        networkMetrics: {
          bytesIn: serverStatus.network?.bytesIn || 0,
          bytesOut: serverStatus.network?.bytesOut || 0,
          numRequests: serverStatus.network?.numRequests || 0
        },
        operations: serverStatus.opcounters || {},
        memoryUsage: serverStatus.mem || {},
        uptime: serverStatus.uptime || 0
      };

      // Get database statistics
      const dbStats = await mongoose.connection.db.stats();

      return {
        connection: connectionMetrics,
        database: {
          collections: dbStats.collections || 0,
          documents: dbStats.objects || 0,
          dataSize: dbStats.dataSize || 0,
          storageSize: dbStats.storageSize || 0,
          indexes: dbStats.indexes || 0,
          indexSize: dbStats.indexSize || 0,
          avgObjSize: dbStats.avgObjSize || 0,
          fsUsedSize: dbStats.fsUsedSize || 0,
          fsTotalSize: dbStats.fsTotalSize || 0
        }
      };

    } catch (error) {
      logger.error('Failed to get connection stats:', error);
      return null;
    }
  }

  async optimizeForProduction() {
    try {
      logger.info('Applying production optimizations...');

      // Disable autoIndex in production
      mongoose.set('autoIndex', false);

      // Set read preference to nearest for better latency
      mongoose.connection.readyState === 1 &&
        await mongoose.connection.setReadPreference('nearest');

      // Enable connection pool monitoring
      mongoose.connection.on('fullsetup', () => {
        logger.info('Replica set fully connected');
      });

      // Compact collections periodically (if needed)
      if (process.env.ENABLE_COLLECTION_COMPACT === 'true') {
        setInterval(async () => {
          await this.compactCollections();
        }, 24 * 60 * 60 * 1000); // Daily
      }

      logger.info('Production optimizations applied');

    } catch (error) {
      logger.error('Failed to apply production optimizations:', error);
    }
  }

  async compactCollections() {
    try {
      const collections = await mongoose.connection.db.listCollections().toArray();

      for (const collection of collections) {
        try {
          await mongoose.connection.db.command({
            compact: collection.name,
            force: true
          });
          logger.info(`Compacted collection: ${collection.name}`);
        } catch (error) {
          logger.error(`Failed to compact collection ${collection.name}:`, error);
        }
      }
    } catch (error) {
      logger.error('Failed to compact collections:', error);
    }
  }

  async disconnect() {
    try {
      await mongoose.connection.close();
      logger.info('Database connection closed');
    } catch (error) {
      logger.error('Error closing database connection:', error);
      throw error;
    }
  }
}

// Export singleton instance
module.exports = new DatabaseConfig();