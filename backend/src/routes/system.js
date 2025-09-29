const express = require('express');
const router = express.Router();
const { body, param, query, validationResult } = require('express-validator');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const SystemConfiguration = require('../models/SystemConfiguration');
const SystemLog = require('../models/SystemLog');
const User = require('../models/User');
const Organization = require('../models/Organization');
const fs = require('fs').promises;
const path = require('path');

// Get system dashboard statistics
router.get('/dashboard', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin'])
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;

    // Get user statistics
    const userStats = await User.aggregate([
      { $match: { organizationId } },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
          active: { $sum: { $cond: ['$isActive', 1, 0] } }
        }
      }
    ]);

    // Get system configuration count
    const configCount = await SystemConfiguration.countDocuments({ organizationId });

    // Get recent system logs
    const recentLogs = await SystemLog.find({ organizationId })
      .sort({ timestamp: -1 })
      .limit(10)
      .populate('userId', 'firstName lastName email');

    // Get system health metrics
    const systemHealth = {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      nodeVersion: process.version,
      timestamp: new Date()
    };

    // Get error rate (last 24 hours)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const errorCount = await SystemLog.countDocuments({
      organizationId,
      level: 'error',
      timestamp: { $gte: yesterday }
    });

    const totalLogs = await SystemLog.countDocuments({
      organizationId,
      timestamp: { $gte: yesterday }
    });

    res.json({
      success: true,
      data: {
        userStats,
        configCount,
        recentLogs,
        systemHealth,
        metrics: {
          errorRate: totalLogs > 0 ? (errorCount / totalLogs) * 100 : 0,
          totalUsers: userStats.reduce((sum, stat) => sum + stat.count, 0),
          activeUsers: userStats.reduce((sum, stat) => sum + stat.active, 0)
        }
      }
    });
  } catch (error) {
    console.error('System dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system dashboard data'
    });
  }
});

// Configuration Management

// Get all configurations
router.get('/configurations', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('category').optional().isIn(['general', 'authentication', 'email', 'file_upload', 'academic', 'notification', 'security', 'backup', 'integration', 'ui', 'system']),
  query('search').optional().trim()
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { category, search } = req.query;

    let filter = { organizationId, isVisible: true };

    if (category) {
      filter.category = category;
    }

    if (search) {
      filter.$or = [
        { key: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const configurations = await SystemConfiguration.find(filter)
      .sort({ category: 1, key: 1 })
      .populate('metadata.createdBy metadata.lastUpdatedBy', 'firstName lastName email');

    res.json({
      success: true,
      data: { configurations }
    });
  } catch (error) {
    console.error('Get configurations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch configurations'
    });
  }
});

// Get configuration by key
router.get('/configurations/:key', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('key').notEmpty().trim()
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { key } = req.params;

    const configuration = await SystemConfiguration.findOne({ key, organizationId })
      .populate('metadata.createdBy metadata.lastUpdatedBy', 'firstName lastName email')
      .populate('changeHistory.changedBy', 'firstName lastName email');

    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'Configuration not found'
      });
    }

    res.json({
      success: true,
      data: { configuration }
    });
  } catch (error) {
    console.error('Get configuration error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch configuration'
    });
  }
});

// Create or update configuration
router.put('/configurations/:key', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('key').notEmpty().trim(),
  body('value').notEmpty(),
  body('dataType').isIn(['string', 'number', 'boolean', 'object', 'array']),
  body('category').optional().isIn(['general', 'authentication', 'email', 'file_upload', 'academic', 'notification', 'security', 'backup', 'integration', 'ui', 'system']),
  body('description').optional().trim(),
  body('reason').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const organizationId = req.user.organizationId;
    const { key } = req.params;
    const { value, dataType, category, description, reason, validation } = req.body;

    const requestInfo = {
      ip: req.ip,
      userAgent: req.get('User-Agent')
    };

    let configuration = await SystemConfiguration.findOne({ key, organizationId });

    if (configuration) {
      // Update existing configuration
      if (!configuration.isEditable) {
        return res.status(403).json({
          success: false,
          message: 'Configuration is not editable'
        });
      }

      configuration.addToHistory(req.user.id, value, reason, requestInfo);

      if (category) configuration.category = category;
      if (description) configuration.description = description;
      if (validation) configuration.validation = validation;

      await configuration.save();
    } else {
      // Create new configuration
      configuration = new SystemConfiguration({
        key,
        value,
        dataType,
        organizationId,
        category: category || 'general',
        description,
        validation,
        metadata: {
          createdBy: req.user.id
        }
      });

      configuration.validate();
      await configuration.save();
    }

    await configuration.populate('metadata.createdBy metadata.lastUpdatedBy', 'firstName lastName email');

    // Log the configuration change
    await SystemLog.logEvent({
      organizationId,
      level: 'info',
      category: 'system',
      message: `Configuration ${key} ${configuration.isNew ? 'created' : 'updated'}`,
      userId: req.user.id,
      action: configuration.isNew ? 'create' : 'update',
      resource: 'system_configuration',
      resourceId: configuration._id,
      metadata: {
        key,
        newValue: value,
        reason: reason || 'No reason provided'
      }
    });

    res.json({
      success: true,
      message: `Configuration ${configuration.isNew ? 'created' : 'updated'} successfully`,
      data: { configuration }
    });
  } catch (error) {
    console.error('Update configuration error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update configuration'
    });
  }
});

// Delete configuration
router.delete('/configurations/:key', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('key').notEmpty().trim()
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { key } = req.params;

    const configuration = await SystemConfiguration.findOne({ key, organizationId });

    if (!configuration) {
      return res.status(404).json({
        success: false,
        message: 'Configuration not found'
      });
    }

    if (configuration.isSystemLevel) {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete system-level configuration'
      });
    }

    await SystemConfiguration.findByIdAndDelete(configuration._id);

    // Log the configuration deletion
    await SystemLog.logEvent({
      organizationId,
      level: 'warning',
      category: 'system',
      message: `Configuration ${key} deleted`,
      userId: req.user.id,
      action: 'delete',
      resource: 'system_configuration',
      resourceId: configuration._id,
      metadata: { key }
    });

    res.json({
      success: true,
      message: 'Configuration deleted successfully'
    });
  } catch (error) {
    console.error('Delete configuration error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete configuration'
    });
  }
});

// System Logs Management

// Get system logs
router.get('/logs', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('level').optional().isIn(['error', 'warning', 'info', 'debug']),
  query('category').optional().trim(),
  query('userId').optional().isMongoId(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('search').optional().trim(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt()
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const {
      level,
      category,
      userId,
      startDate,
      endDate,
      search,
      page = 1,
      limit = 20
    } = req.query;

    let filter = { organizationId };

    if (level) filter.level = level;
    if (category) filter.category = category;
    if (userId) filter.userId = userId;

    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    if (search) {
      filter.$or = [
        { message: { $regex: search, $options: 'i' } },
        { action: { $regex: search, $options: 'i' } },
        { resource: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      SystemLog.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'firstName lastName email'),
      SystemLog.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalLogs: total,
          limit
        }
      }
    });
  } catch (error) {
    console.error('Get system logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system logs'
    });
  }
});

// Clear old logs
router.delete('/logs/cleanup', [
  authMiddleware,
  roleMiddleware(['super_admin']),
  body('retentionDays').isInt({ min: 1, max: 365 })
], async (req, res) => {
  try {
    const { retentionDays } = req.body;
    const cutoffDate = new Date(Date.now() - (retentionDays * 24 * 60 * 60 * 1000));

    const result = await SystemLog.deleteMany({
      organizationId: req.user.organizationId,
      timestamp: { $lt: cutoffDate }
    });

    // Log the cleanup action
    await SystemLog.logEvent({
      organizationId: req.user.organizationId,
      level: 'info',
      category: 'system',
      message: `Cleaned up ${result.deletedCount} old log entries (older than ${retentionDays} days)`,
      userId: req.user.id,
      action: 'cleanup',
      resource: 'system_logs',
      metadata: {
        deletedCount: result.deletedCount,
        retentionDays,
        cutoffDate
      }
    });

    res.json({
      success: true,
      message: `Cleaned up ${result.deletedCount} log entries`,
      data: { deletedCount: result.deletedCount }
    });
  } catch (error) {
    console.error('Log cleanup error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cleanup logs'
    });
  }
});

// System Health Check
router.get('/health', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin'])
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;

    // Database connectivity check
    const dbHealth = await checkDatabaseHealth();

    // File system check
    const fsHealth = await checkFileSystemHealth();

    // Memory usage
    const memoryUsage = process.memoryUsage();
    const memoryHealth = {
      status: memoryUsage.heapUsed < (memoryUsage.heapTotal * 0.9) ? 'healthy' : 'warning',
      usage: memoryUsage,
      percentage: (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100
    };

    // Recent error rate
    const recentErrors = await SystemLog.countDocuments({
      organizationId,
      level: 'error',
      timestamp: { $gte: new Date(Date.now() - 60 * 60 * 1000) } // Last hour
    });

    const overallHealth = {
      status: 'healthy',
      timestamp: new Date(),
      uptime: process.uptime(),
      version: process.version,
      checks: {
        database: dbHealth,
        fileSystem: fsHealth,
        memory: memoryHealth,
        errors: {
          status: recentErrors < 10 ? 'healthy' : 'warning',
          count: recentErrors,
          timeframe: '1 hour'
        }
      }
    };

    // Determine overall status
    const statuses = Object.values(overallHealth.checks).map(check => check.status);
    if (statuses.includes('critical')) {
      overallHealth.status = 'critical';
    } else if (statuses.includes('warning')) {
      overallHealth.status = 'warning';
    }

    res.json({
      success: true,
      data: overallHealth
    });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      success: false,
      message: 'Health check failed',
      data: {
        status: 'critical',
        error: error.message
      }
    });
  }
});

// Initialize default system configurations
router.post('/initialize', [
  authMiddleware,
  roleMiddleware(['super_admin'])
], async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const userId = req.user.id;

    const configs = await SystemConfiguration.createDefaultConfigurations(organizationId, userId);

    // Log the initialization
    await SystemLog.logEvent({
      organizationId,
      level: 'info',
      category: 'system',
      message: `System initialized with ${configs.length} default configurations`,
      userId,
      action: 'initialize',
      resource: 'system_configuration',
      metadata: {
        configCount: configs.length,
        configKeys: configs.map(c => c.key)
      }
    });

    res.json({
      success: true,
      message: `System initialized with ${configs.length} configurations`,
      data: { configurations: configs }
    });
  } catch (error) {
    console.error('System initialization error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize system'
    });
  }
});

// Helper Functions
async function checkDatabaseHealth() {
  try {
    // Simple database connectivity test
    await SystemConfiguration.findOne().limit(1);
    return {
      status: 'healthy',
      message: 'Database connection successful'
    };
  } catch (error) {
    return {
      status: 'critical',
      message: `Database connection failed: ${error.message}`
    };
  }
}

async function checkFileSystemHealth() {
  try {
    const uploadsDir = path.join(__dirname, '../../uploads');
    await fs.access(uploadsDir);

    const stats = await fs.stat(uploadsDir);
    return {
      status: 'healthy',
      message: 'File system accessible',
      details: {
        uploadsDirectory: uploadsDir,
        accessible: true,
        isDirectory: stats.isDirectory()
      }
    };
  } catch (error) {
    return {
      status: 'warning',
      message: `File system check failed: ${error.message}`
    };
  }
}

module.exports = router;