const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const roleMiddleware = require('../middleware/roleMiddleware');
const performanceMonitor = require('../utils/performanceMonitor');
const queryOptimizer = require('../utils/queryOptimizer');
const cacheConfig = require('../config/cache.config');
const indexManager = require('../utils/indexManager');
const databaseConfig = require('../config/database.config');
const logger = require('../utils/logger');

// Middleware to ensure only admins can access performance data
const adminOnly = [auth, roleMiddleware(['super_admin', 'admin'])];

/**
 * @route   GET /api/performance/health
 * @desc    Get overall system health status
 * @access  Public (basic health check)
 */
router.get('/health', async (req, res) => {
  try {
    const optimizedInit = require('../database/optimizedInit');
    const health = await optimizedInit.getHealthStatus();

    const statusCode = health.status === 'healthy' ? 200 :
                       health.status === 'degraded' ? 206 : 503;

    res.status(statusCode).json({
      success: true,
      data: health
    });
  } catch (error) {
    logger.error('Health check error:', error);
    res.status(503).json({
      success: false,
      error: 'Health check failed',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/performance/report
 * @desc    Get comprehensive performance report
 * @access  Admin only
 */
router.get('/report', adminOnly, async (req, res) => {
  try {
    const optimizedInit = require('../database/optimizedInit');
    const report = await optimizedInit.getPerformanceReport();

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Performance report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate performance report',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/performance/metrics
 * @desc    Get real-time performance metrics
 * @access  Admin only
 */
router.get('/metrics', adminOnly, async (req, res) => {
  try {
    const metrics = performanceMonitor.getReport();

    res.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    logger.error('Metrics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get metrics',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/performance/database
 * @desc    Get database performance statistics
 * @access  Admin only
 */
router.get('/database', adminOnly, async (req, res) => {
  try {
    const stats = await databaseConfig.getConnectionStats();

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    logger.error('Database stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get database statistics',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/performance/cache
 * @desc    Get cache performance statistics
 * @access  Admin only
 */
router.get('/cache', adminOnly, async (req, res) => {
  try {
    const cacheStats = await cacheConfig.getCacheInfo();

    res.json({
      success: true,
      data: cacheStats
    });
  } catch (error) {
    logger.error('Cache stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get cache statistics',
      message: error.message
    });
  }
});

/**
 * @route   POST /api/performance/cache/flush
 * @desc    Flush all cache
 * @access  Super admin only
 */
router.post('/cache/flush', [auth, roleMiddleware(['super_admin'])], async (req, res) => {
  try {
    await cacheConfig.flushAll();

    logger.info('Cache flushed by user:', {
      userId: req.user.userId,
      organizationId: req.user.organizationId
    });

    res.json({
      success: true,
      message: 'Cache flushed successfully'
    });
  } catch (error) {
    logger.error('Cache flush error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to flush cache',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/performance/queries
 * @desc    Get query performance report
 * @access  Admin only
 */
router.get('/queries', adminOnly, async (req, res) => {
  try {
    const report = queryOptimizer.getPerformanceReport();

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Query report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get query report',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/performance/indexes
 * @desc    Get index statistics and recommendations
 * @access  Admin only
 */
router.get('/indexes', adminOnly, async (req, res) => {
  try {
    const report = await indexManager.generateIndexReport();

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    logger.error('Index report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get index report',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/performance/indexes/:collection
 * @desc    Get index usage for specific collection
 * @access  Admin only
 */
router.get('/indexes/:collection', adminOnly, async (req, res) => {
  try {
    const { collection } = req.params;
    const usage = await indexManager.analyzeIndexUsage(collection);

    res.json({
      success: true,
      data: usage
    });
  } catch (error) {
    logger.error('Index usage error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze index usage',
      message: error.message
    });
  }
});

/**
 * @route   POST /api/performance/indexes/rebuild/:collection
 * @desc    Rebuild indexes for a collection
 * @access  Super admin only
 */
router.post('/indexes/rebuild/:collection', [auth, roleMiddleware(['super_admin'])], async (req, res) => {
  try {
    const { collection } = req.params;
    const result = await indexManager.rebuildIndexes(collection);

    logger.info('Indexes rebuilt:', {
      collection,
      userId: req.user.userId,
      result
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    logger.error('Index rebuild error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to rebuild indexes',
      message: error.message
    });
  }
});

/**
 * @route   POST /api/performance/optimize
 * @desc    Run optimization tasks
 * @access  Super admin only
 */
router.post('/optimize', [auth, roleMiddleware(['super_admin'])], async (req, res) => {
  try {
    const tasks = [];

    // Create suggested indexes
    if (req.body.createIndexes) {
      const collections = req.body.collections || ['users', 'students', 'payments'];
      for (const collection of collections) {
        tasks.push(queryOptimizer.createSuggestedIndexes(
          require(`../models/${collection.charAt(0).toUpperCase() + collection.slice(1)}`),
          false // Not a dry run
        ));
      }
    }

    // Compact collections
    if (req.body.compactCollections) {
      tasks.push(databaseConfig.compactCollections());
    }

    // Warm cache
    if (req.body.warmCache) {
      const optimizedInit = require('../database/optimizedInit');
      tasks.push(optimizedInit.warmUpCache());
    }

    await Promise.all(tasks);

    logger.info('Optimization tasks completed:', {
      userId: req.user.userId,
      tasks: Object.keys(req.body).filter(k => req.body[k])
    });

    res.json({
      success: true,
      message: 'Optimization tasks completed successfully'
    });
  } catch (error) {
    logger.error('Optimization error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to run optimization',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/performance/slow-queries
 * @desc    Get list of slow queries
 * @access  Admin only
 */
router.get('/slow-queries', adminOnly, async (req, res) => {
  try {
    const report = queryOptimizer.getPerformanceReport();
    const slowQueries = report.queries
      .filter(q => q.avgDuration > 100)
      .sort((a, b) => b.avgDuration - a.avgDuration)
      .slice(0, 20);

    res.json({
      success: true,
      data: {
        count: slowQueries.length,
        queries: slowQueries,
        recommendations: report.indexSuggestions.slice(0, 10)
      }
    });
  } catch (error) {
    logger.error('Slow queries error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get slow queries',
      message: error.message
    });
  }
});

/**
 * @route   POST /api/performance/analyze-query
 * @desc    Analyze a specific query
 * @access  Admin only
 */
router.post('/analyze-query', adminOnly, async (req, res) => {
  try {
    const { collection, query, options } = req.body;

    if (!collection || !query) {
      return res.status(400).json({
        success: false,
        error: 'Collection and query are required'
      });
    }

    const Model = require(`../models/${collection.charAt(0).toUpperCase() + collection.slice(1)}`);
    const analysis = await queryOptimizer.analyzeSlowQuery(Model, query, options || {});

    res.json({
      success: true,
      data: analysis
    });
  } catch (error) {
    logger.error('Query analysis error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze query',
      message: error.message
    });
  }
});

/**
 * @route   GET /api/performance/export
 * @desc    Export performance metrics
 * @access  Admin only
 */
router.get('/export', adminOnly, async (req, res) => {
  try {
    const exportData = {
      timestamp: new Date(),
      metrics: performanceMonitor.exportMetrics(),
      queries: queryOptimizer.getPerformanceReport(),
      indexes: await indexManager.generateIndexReport(),
      cache: await cacheConfig.getCacheInfo(),
      database: await databaseConfig.getConnectionStats()
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="performance-export-${Date.now()}.json"`);
    res.json(exportData);
  } catch (error) {
    logger.error('Export error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export metrics',
      message: error.message
    });
  }
});

/**
 * @route   WebSocket /api/performance/realtime
 * @desc    Real-time performance metrics stream
 * @access  Admin only
 */
router.ws('/realtime', (ws, req) => {
  // Verify authentication
  if (!req.user || !['super_admin', 'admin'].includes(req.user.role)) {
    ws.close(1008, 'Unauthorized');
    return;
  }

  logger.info('Performance monitoring WebSocket connected:', {
    userId: req.user.userId
  });

  // Send metrics every 5 seconds
  const interval = setInterval(async () => {
    try {
      const metrics = {
        timestamp: new Date(),
        queries: performanceMonitor.getReport().summary.queries,
        cache: await cacheConfig.getStats(),
        system: performanceMonitor.getReport().summary.system
      };

      ws.send(JSON.stringify(metrics));
    } catch (error) {
      logger.error('WebSocket error:', error);
    }
  }, 5000);

  ws.on('close', () => {
    clearInterval(interval);
    logger.info('Performance monitoring WebSocket disconnected');
  });

  ws.on('error', (error) => {
    logger.error('WebSocket error:', error);
    clearInterval(interval);
  });
});

module.exports = router;