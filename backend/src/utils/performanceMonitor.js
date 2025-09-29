const mongoose = require('mongoose');
const logger = require('./logger');
const os = require('os');
const v8 = require('v8');

class PerformanceMonitor {
  constructor() {
    this.metrics = {
      queries: new Map(),
      requests: new Map(),
      system: [],
      database: [],
      cache: []
    };

    this.thresholds = {
      slowQuery: parseInt(process.env.SLOW_QUERY_MS) || 100,
      highMemory: 0.85, // 85% memory usage
      highCPU: 0.80, // 80% CPU usage
      connectionLimit: 0.90 // 90% of connection pool
    };

    this.monitoringInterval = null;
    this.isMonitoring = false;
  }

  // Start performance monitoring
  start(intervalMs = 60000) {
    if (this.isMonitoring) {
      logger.warn('Performance monitoring already started');
      return;
    }

    this.isMonitoring = true;
    logger.info('Starting performance monitoring...');

    // Initial metrics collection
    this.collectMetrics();

    // Set up periodic monitoring
    this.monitoringInterval = setInterval(() => {
      this.collectMetrics();
    }, intervalMs);

    // Monitor database events
    this.monitorDatabaseEvents();

    // Monitor process events
    this.monitorProcessEvents();
  }

  // Stop performance monitoring
  stop() {
    if (!this.isMonitoring) {
      return;
    }

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    this.isMonitoring = false;
    logger.info('Performance monitoring stopped');
  }

  // Collect all metrics
  async collectMetrics() {
    try {
      const timestamp = new Date();

      // Collect system metrics
      const systemMetrics = await this.collectSystemMetrics();
      this.metrics.system.push({ timestamp, ...systemMetrics });

      // Collect database metrics
      const dbMetrics = await this.collectDatabaseMetrics();
      this.metrics.database.push({ timestamp, ...dbMetrics });

      // Collect cache metrics
      const cacheMetrics = await this.collectCacheMetrics();
      this.metrics.cache.push({ timestamp, ...cacheMetrics });

      // Check for performance issues
      await this.checkPerformanceIssues(systemMetrics, dbMetrics, cacheMetrics);

      // Clean old metrics (keep last 24 hours)
      this.cleanOldMetrics(timestamp);

    } catch (error) {
      logger.error('Failed to collect metrics:', error);
    }
  }

  // Collect system metrics
  async collectSystemMetrics() {
    const cpus = os.cpus();
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const usedMemory = totalMemory - freeMemory;

    // Calculate CPU usage
    const cpuUsage = cpus.reduce((acc, cpu) => {
      const total = Object.values(cpu.times).reduce((a, b) => a + b, 0);
      const idle = cpu.times.idle;
      return acc + ((total - idle) / total);
    }, 0) / cpus.length;

    // Get heap statistics
    const heapStats = v8.getHeapStatistics();
    const heapUsed = heapStats.used_heap_size;
    const heapTotal = heapStats.total_heap_size;
    const heapLimit = heapStats.heap_size_limit;

    // Process metrics
    const processMemory = process.memoryUsage();
    const uptime = process.uptime();

    return {
      cpu: {
        usage: cpuUsage,
        cores: cpus.length,
        model: cpus[0].model
      },
      memory: {
        total: totalMemory,
        free: freeMemory,
        used: usedMemory,
        percentage: usedMemory / totalMemory
      },
      heap: {
        used: heapUsed,
        total: heapTotal,
        limit: heapLimit,
        percentage: heapUsed / heapLimit
      },
      process: {
        rss: processMemory.rss,
        heapUsed: processMemory.heapUsed,
        heapTotal: processMemory.heapTotal,
        external: processMemory.external,
        uptime
      },
      loadAverage: os.loadavg()
    };
  }

  // Collect database metrics
  async collectDatabaseMetrics() {
    try {
      const db = mongoose.connection.db;

      if (!db) {
        return { connected: false };
      }

      // Get server status
      const serverStatus = await db.admin().serverStatus();

      // Get database stats
      const dbStats = await db.stats();

      // Get collection stats for important collections
      const collections = ['users', 'students', 'organizations'];
      const collectionStats = {};

      for (const collName of collections) {
        try {
          const stats = await db.collection(collName).stats();
          collectionStats[collName] = {
            count: stats.count || 0,
            size: stats.size || 0,
            avgObjSize: stats.avgObjSize || 0,
            storageSize: stats.storageSize || 0,
            indexes: stats.nindexes || 0,
            indexSize: stats.totalIndexSize || 0
          };
        } catch (error) {
          // Collection might not exist
          collectionStats[collName] = { error: 'Collection not found' };
        }
      }

      // Connection pool metrics
      const connectionMetrics = {
        current: serverStatus.connections?.current || 0,
        available: serverStatus.connections?.available || 0,
        totalCreated: serverStatus.connections?.totalCreated || 0
      };

      // Operation counters
      const operations = serverStatus.opcounters || {};

      // Network metrics
      const network = {
        bytesIn: serverStatus.network?.bytesIn || 0,
        bytesOut: serverStatus.network?.bytesOut || 0,
        numRequests: serverStatus.network?.numRequests || 0
      };

      // Query performance
      const queryStats = serverStatus.metrics?.queryExecutor || {};

      return {
        connected: true,
        connections: connectionMetrics,
        operations,
        network,
        queryStats,
        database: {
          collections: dbStats.collections || 0,
          objects: dbStats.objects || 0,
          dataSize: dbStats.dataSize || 0,
          storageSize: dbStats.storageSize || 0,
          indexes: dbStats.indexes || 0,
          indexSize: dbStats.indexSize || 0
        },
        collections: collectionStats,
        replication: serverStatus.repl || {},
        uptime: serverStatus.uptime || 0
      };

    } catch (error) {
      logger.error('Failed to collect database metrics:', error);
      return { connected: false, error: error.message };
    }
  }

  // Collect cache metrics
  async collectCacheMetrics() {
    try {
      // Import cache config if available
      const cacheConfig = require('../config/cache.config');

      if (cacheConfig) {
        const cacheStats = await cacheConfig.getCacheInfo();
        return cacheStats;
      }

      return { enabled: false };

    } catch (error) {
      return { enabled: false, error: error.message };
    }
  }

  // Monitor database events
  monitorDatabaseEvents() {
    const db = mongoose.connection;

    // Track slow queries
    mongoose.plugin((schema) => {
      schema.pre(['find', 'findOne', 'findOneAndUpdate', 'update', 'updateOne', 'deleteOne'], function() {
        this._startTime = Date.now();
      });

      schema.post(['find', 'findOne', 'findOneAndUpdate', 'update', 'updateOne', 'deleteOne'], function() {
        if (this._startTime) {
          const duration = Date.now() - this._startTime;
          const collection = this.mongooseCollection?.name || 'unknown';

          this.recordQuery({
            collection,
            operation: this.op,
            duration,
            timestamp: new Date()
          });

          if (duration > this.thresholds.slowQuery) {
            logger.warn('Slow query detected:', {
              collection,
              operation: this.op,
              duration: `${duration}ms`
            });
          }
        }
      });
    });
  }

  // Monitor process events
  monitorProcessEvents() {
    // Monitor unhandled rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection:', { reason, promise });
      this.recordError('unhandledRejection', reason);
    });

    // Monitor uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      this.recordError('uncaughtException', error);
    });

    // Monitor warnings
    process.on('warning', (warning) => {
      logger.warn('Process warning:', warning);
      this.recordWarning(warning);
    });
  }

  // Record query performance
  recordQuery(queryInfo) {
    const key = `${queryInfo.collection}:${queryInfo.operation}`;

    if (!this.metrics.queries.has(key)) {
      this.metrics.queries.set(key, {
        count: 0,
        totalDuration: 0,
        avgDuration: 0,
        maxDuration: 0,
        minDuration: Infinity,
        slowQueries: 0
      });
    }

    const metrics = this.metrics.queries.get(key);
    metrics.count++;
    metrics.totalDuration += queryInfo.duration;
    metrics.avgDuration = metrics.totalDuration / metrics.count;
    metrics.maxDuration = Math.max(metrics.maxDuration, queryInfo.duration);
    metrics.minDuration = Math.min(metrics.minDuration, queryInfo.duration);

    if (queryInfo.duration > this.thresholds.slowQuery) {
      metrics.slowQueries++;
    }
  }

  // Record request performance
  recordRequest(requestInfo) {
    const key = `${requestInfo.method}:${requestInfo.path}`;

    if (!this.metrics.requests.has(key)) {
      this.metrics.requests.set(key, {
        count: 0,
        totalDuration: 0,
        avgDuration: 0,
        maxDuration: 0,
        minDuration: Infinity,
        errors: 0,
        statusCodes: {}
      });
    }

    const metrics = this.metrics.requests.get(key);
    metrics.count++;
    metrics.totalDuration += requestInfo.duration;
    metrics.avgDuration = metrics.totalDuration / metrics.count;
    metrics.maxDuration = Math.max(metrics.maxDuration, requestInfo.duration);
    metrics.minDuration = Math.min(metrics.minDuration, requestInfo.duration);

    // Track status codes
    const statusCode = requestInfo.statusCode || 'unknown';
    metrics.statusCodes[statusCode] = (metrics.statusCodes[statusCode] || 0) + 1;

    if (statusCode >= 400) {
      metrics.errors++;
    }
  }

  // Check for performance issues
  async checkPerformanceIssues(systemMetrics, dbMetrics, cacheMetrics) {
    const issues = [];

    // Check memory usage
    if (systemMetrics.memory.percentage > this.thresholds.highMemory) {
      issues.push({
        type: 'HIGH_MEMORY',
        severity: 'warning',
        message: `Memory usage at ${(systemMetrics.memory.percentage * 100).toFixed(1)}%`,
        value: systemMetrics.memory.percentage
      });
    }

    // Check heap usage
    if (systemMetrics.heap.percentage > this.thresholds.highMemory) {
      issues.push({
        type: 'HIGH_HEAP',
        severity: 'warning',
        message: `Heap usage at ${(systemMetrics.heap.percentage * 100).toFixed(1)}%`,
        value: systemMetrics.heap.percentage
      });
    }

    // Check CPU usage
    if (systemMetrics.cpu.usage > this.thresholds.highCPU) {
      issues.push({
        type: 'HIGH_CPU',
        severity: 'warning',
        message: `CPU usage at ${(systemMetrics.cpu.usage * 100).toFixed(1)}%`,
        value: systemMetrics.cpu.usage
      });
    }

    // Check database connections
    if (dbMetrics.connected && dbMetrics.connections) {
      const connectionUsage = dbMetrics.connections.current / dbMetrics.connections.available;
      if (connectionUsage > this.thresholds.connectionLimit) {
        issues.push({
          type: 'HIGH_CONNECTIONS',
          severity: 'critical',
          message: `Connection pool usage at ${(connectionUsage * 100).toFixed(1)}%`,
          value: connectionUsage
        });
      }
    }

    // Check cache hit rate
    if (cacheMetrics.l1 && cacheMetrics.l1.hitRate) {
      const hitRate = parseFloat(cacheMetrics.l1.hitRate);
      if (hitRate < 50) {
        issues.push({
          type: 'LOW_CACHE_HIT_RATE',
          severity: 'info',
          message: `L1 cache hit rate at ${hitRate}%`,
          value: hitRate
        });
      }
    }

    // Log issues
    if (issues.length > 0) {
      logger.warn('Performance issues detected:', issues);

      // Trigger alerts for critical issues
      const criticalIssues = issues.filter(i => i.severity === 'critical');
      if (criticalIssues.length > 0) {
        this.triggerAlert(criticalIssues);
      }
    }

    return issues;
  }

  // Trigger performance alerts
  triggerAlert(issues) {
    // This could send notifications, emails, or integrate with monitoring services
    logger.error('CRITICAL PERFORMANCE ALERT:', issues);

    // Emit event for other services to handle
    if (global.io) {
      global.io.emit('performance-alert', {
        timestamp: new Date(),
        issues
      });
    }
  }

  // Record errors
  recordError(type, error) {
    if (!this.metrics.errors) {
      this.metrics.errors = [];
    }

    this.metrics.errors.push({
      type,
      message: error.message || error,
      stack: error.stack,
      timestamp: new Date()
    });

    // Keep only last 100 errors
    if (this.metrics.errors.length > 100) {
      this.metrics.errors = this.metrics.errors.slice(-100);
    }
  }

  // Record warnings
  recordWarning(warning) {
    if (!this.metrics.warnings) {
      this.metrics.warnings = [];
    }

    this.metrics.warnings.push({
      name: warning.name,
      message: warning.message,
      stack: warning.stack,
      timestamp: new Date()
    });

    // Keep only last 50 warnings
    if (this.metrics.warnings.length > 50) {
      this.metrics.warnings = this.metrics.warnings.slice(-50);
    }
  }

  // Clean old metrics
  cleanOldMetrics(currentTime) {
    const oneDayAgo = new Date(currentTime - 24 * 60 * 60 * 1000);

    // Clean system metrics
    this.metrics.system = this.metrics.system.filter(m => m.timestamp > oneDayAgo);

    // Clean database metrics
    this.metrics.database = this.metrics.database.filter(m => m.timestamp > oneDayAgo);

    // Clean cache metrics
    this.metrics.cache = this.metrics.cache.filter(m => m.timestamp > oneDayAgo);
  }

  // Get performance report
  getReport() {
    const now = new Date();
    const report = {
      timestamp: now,
      uptime: process.uptime(),
      monitoring: this.isMonitoring,
      summary: {
        queries: this.getQuerySummary(),
        requests: this.getRequestSummary(),
        system: this.getSystemSummary(),
        database: this.getDatabaseSummary(),
        cache: this.getCacheSummary()
      },
      recentIssues: this.metrics.errors?.slice(-10) || [],
      recentWarnings: this.metrics.warnings?.slice(-10) || []
    };

    return report;
  }

  // Get query summary
  getQuerySummary() {
    const queries = Array.from(this.metrics.queries.entries()).map(([key, value]) => ({
      query: key,
      ...value
    }));

    const totalQueries = queries.reduce((sum, q) => sum + q.count, 0);
    const totalDuration = queries.reduce((sum, q) => sum + q.totalDuration, 0);
    const totalSlowQueries = queries.reduce((sum, q) => sum + q.slowQueries, 0);

    return {
      total: totalQueries,
      avgDuration: totalQueries > 0 ? totalDuration / totalQueries : 0,
      slowQueries: totalSlowQueries,
      topSlow: queries
        .sort((a, b) => b.avgDuration - a.avgDuration)
        .slice(0, 5)
    };
  }

  // Get request summary
  getRequestSummary() {
    const requests = Array.from(this.metrics.requests.entries()).map(([key, value]) => ({
      endpoint: key,
      ...value
    }));

    const totalRequests = requests.reduce((sum, r) => sum + r.count, 0);
    const totalErrors = requests.reduce((sum, r) => sum + r.errors, 0);

    return {
      total: totalRequests,
      errors: totalErrors,
      errorRate: totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0,
      topEndpoints: requests
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
    };
  }

  // Get system summary
  getSystemSummary() {
    const recent = this.metrics.system.slice(-10);

    if (recent.length === 0) {
      return { available: false };
    }

    const avgCPU = recent.reduce((sum, m) => sum + m.cpu.usage, 0) / recent.length;
    const avgMemory = recent.reduce((sum, m) => sum + m.memory.percentage, 0) / recent.length;
    const current = recent[recent.length - 1];

    return {
      cpu: {
        current: current.cpu.usage,
        average: avgCPU,
        cores: current.cpu.cores
      },
      memory: {
        current: current.memory.percentage,
        average: avgMemory,
        total: current.memory.total,
        free: current.memory.free
      },
      heap: {
        current: current.heap.percentage,
        used: current.heap.used,
        limit: current.heap.limit
      },
      loadAverage: current.loadAverage
    };
  }

  // Get database summary
  getDatabaseSummary() {
    const recent = this.metrics.database.slice(-10);

    if (recent.length === 0 || !recent[recent.length - 1].connected) {
      return { connected: false };
    }

    const current = recent[recent.length - 1];

    return {
      connected: true,
      connections: current.connections,
      operations: current.operations,
      collections: current.collections,
      database: current.database,
      uptime: current.uptime
    };
  }

  // Get cache summary
  getCacheSummary() {
    const recent = this.metrics.cache.slice(-10);

    if (recent.length === 0) {
      return { available: false };
    }

    const current = recent[recent.length - 1];

    return current;
  }

  // Export metrics for external monitoring
  exportMetrics() {
    return {
      timestamp: new Date(),
      queries: Array.from(this.metrics.queries.entries()),
      requests: Array.from(this.metrics.requests.entries()),
      system: this.metrics.system.slice(-100),
      database: this.metrics.database.slice(-100),
      cache: this.metrics.cache.slice(-100),
      errors: this.metrics.errors || [],
      warnings: this.metrics.warnings || []
    };
  }
}

// Create singleton instance
const performanceMonitor = new PerformanceMonitor();

// Make it globally available for query tracking
global.performanceMonitor = performanceMonitor;

module.exports = performanceMonitor;