const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const SystemLog = require('../models/SystemLog');
const SystemConfig = require('../models/SystemConfig');
const SystemBackup = require('../models/SystemBackup');
const User = require('../models/User');
const Organization = require('../models/Organization');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

// Rate limiting for admin endpoints
const adminRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many admin requests from this IP'
});

router.use(adminRateLimit);

// =================================
// SYSTEM DASHBOARD & OVERVIEW
// =================================

// Get system dashboard overview
router.get('/dashboard', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin'])
], async (req, res) => {
  try {
    const { organizationId } = req.user;
    const timeRange = parseInt(req.query.timeRange) || 24;

    // System health metrics
    const healthData = await SystemLog.getSystemHealth(organizationId, timeRange);

    // Error trends
    const errorTrends = await SystemLog.getErrorTrends(organizationId, 7);

    // Top errors
    const topErrors = await SystemLog.getTopErrors(organizationId, 5);

    // User activity stats
    const userStats = await User.aggregate([
      { $match: { organizationId } },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
          active: {
            $sum: {
              $cond: [
                { $gte: ['$lastLogin', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)] },
                1, 0
              ]
            }
          }
        }
      }
    ]);

    // Backup stats
    const backupStats = await SystemBackup.getBackupStats(organizationId, 30);

    // System configuration count
    const configCount = await SystemConfig.countDocuments({ organizationId, status: 'active' });

    // Recent system logs
    const recentLogs = await SystemLog.find({ organizationId })
      .sort({ timestamp: -1 })
      .limit(10)
      .populate('userId', 'personalInfo.firstName personalInfo.lastName personalInfo.email');

    res.json({
      success: true,
      data: {
        systemHealth: healthData,
        errorTrends,
        topErrors,
        userStats,
        backupStats,
        configCount,
        recentLogs,
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Error fetching admin dashboard:', error);

    // Log the error
    await SystemLog.logEvent({
      organizationId: req.user.organizationId,
      level: 'error',
      category: 'system_error',
      message: 'Failed to fetch admin dashboard',
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      userId: req.user.id,
      requestInfo: {
        method: req.method,
        url: req.originalUrl,
        userAgent: req.get('User-Agent'),
        ipAddress: req.ip
      }
    });

    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: error.message
    });
  }
});

// =================================
// SYSTEM LOGS MANAGEMENT
// =================================

// Get system logs with filtering
router.get('/logs', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('level').optional().isIn(['debug', 'info', 'warning', 'error', 'critical']),
  query('category').optional().isString(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { organizationId } = req.user;
    const {
      page = 1,
      limit = 50,
      level,
      category,
      startDate,
      endDate,
      search,
      userId
    } = req.query;

    // Build filter
    const filter = { organizationId };

    if (level) filter.level = level;
    if (category) filter.category = category;
    if (userId) filter.userId = userId;

    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    if (search) {
      filter.$text = { $search: search };
    }

    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      SystemLog.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('userId', 'personalInfo.firstName personalInfo.lastName personalInfo.email')
        .populate('resolvedBy', 'personalInfo.firstName personalInfo.lastName'),
      SystemLog.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          currentPage: page,
          totalPages,
          totalItems: total,
          itemsPerPage: limit,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Error fetching system logs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system logs',
      error: error.message
    });
  }
});

// Update log status (resolve, ignore, etc.)
router.patch('/logs/:logId/status', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('logId').isMongoId(),
  body('status').isIn(['new', 'investigating', 'resolved', 'ignored']),
  body('resolution').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { logId } = req.params;
    const { status, resolution } = req.body;
    const { organizationId, id: userId } = req.user;

    const log = await SystemLog.findOne({
      _id: logId,
      organizationId
    });

    if (!log) {
      return res.status(404).json({
        success: false,
        message: 'Log entry not found'
      });
    }

    log.status = status;
    if (status === 'resolved' && resolution) {
      log.resolution = resolution;
      log.resolvedAt = new Date();
      log.resolvedBy = userId;
    }

    await log.save();

    res.json({
      success: true,
      data: log
    });

  } catch (error) {
    console.error('Error updating log status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update log status',
      error: error.message
    });
  }
});

// =================================
// SYSTEM CONFIGURATION MANAGEMENT
// =================================

// Get all system configurations
router.get('/config', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('category').optional().isString(),
  query('includeSecrets').optional().isBoolean()
], async (req, res) => {
  try {
    const { organizationId, role } = req.user;
    const { category, includeSecrets = false } = req.query;

    let configs;

    if (category) {
      configs = await SystemConfig.getConfigsByCategory(organizationId, category);
    } else {
      configs = await SystemConfig.getAllConfigs(organizationId, role === 'super_admin' && includeSecrets);
    }

    res.json({
      success: true,
      data: configs
    });

  } catch (error) {
    console.error('Error fetching system configs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system configurations',
      error: error.message
    });
  }
});

// Update system configuration
router.put('/config/:key', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('key').isString(),
  body('value').exists(),
  body('reason').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { key } = req.params;
    const { value, reason } = req.body;
    const { organizationId, id: userId } = req.user;

    const config = await SystemConfig.setConfig(organizationId, key, value, userId, { reason });

    res.json({
      success: true,
      message: 'Configuration updated successfully',
      data: config
    });

  } catch (error) {
    console.error('Error updating system config:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update system configuration',
      error: error.message
    });
  }
});

// Bulk update configurations
router.put('/config/bulk', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  body('updates').isArray(),
  body('updates.*.key').isString(),
  body('updates.*.value').exists(),
  body('updates.*.reason').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { updates } = req.body;
    const { organizationId, id: userId } = req.user;

    const results = await SystemConfig.bulkUpdate(organizationId, updates, userId);

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    res.json({
      success: true,
      message: `Bulk update completed. ${successful} successful, ${failed} failed.`,
      data: results
    });

  } catch (error) {
    console.error('Error bulk updating configs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to bulk update configurations',
      error: error.message
    });
  }
});

// =================================
// BACKUP MANAGEMENT
// =================================

// Get backup history
router.get('/backups', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('type').optional().isIn(['full', 'incremental', 'differential', 'selective']),
  query('status').optional().isIn(['scheduled', 'in_progress', 'completed', 'failed', 'cancelled', 'expired'])
], async (req, res) => {
  try {
    const { organizationId } = req.user;
    const {
      page = 1,
      limit = 20,
      type,
      status
    } = req.query;

    const filter = { organizationId };
    if (type) filter.type = type;
    if (status) filter.status = status;

    const skip = (page - 1) * limit;

    const [backups, total] = await Promise.all([
      SystemBackup.find(filter)
        .sort({ 'metadata.createdAt': -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('metadata.createdBy', 'personalInfo.firstName personalInfo.lastName'),
      SystemBackup.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: {
        backups,
        pagination: {
          currentPage: page,
          totalPages,
          totalItems: total,
          itemsPerPage: limit
        }
      }
    });

  } catch (error) {
    console.error('Error fetching backups:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch backup history',
      error: error.message
    });
  }
});

// Create new backup
router.post('/backups', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  body('name').isString().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().isString().trim(),
  body('type').isIn(['full', 'incremental', 'differential', 'selective']),
  body('scope').optional().isIn(['all_data', 'user_data', 'configuration', 'files_only', 'database_only']),
  body('collections').optional().isArray(),
  body('schedule').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { organizationId, id: userId } = req.user;
    const backupConfig = {
      ...req.body,
      storage: {
        location: 'local', // Default storage
        path: '/backups',
        compression: 'gzip'
      }
    };

    const backup = await SystemBackup.createBackup(organizationId, backupConfig, userId);

    // Log backup creation
    await SystemLog.logEvent({
      organizationId,
      level: 'info',
      category: 'backup',
      message: 'System backup created',
      description: `Backup "${backup.name}" created with type: ${backup.type}`,
      userId,
      action: 'create_backup',
      resource: 'backup',
      resourceId: backup._id.toString()
    });

    res.status(201).json({
      success: true,
      message: 'Backup created successfully',
      data: backup
    });

  } catch (error) {
    console.error('Error creating backup:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create backup',
      error: error.message
    });
  }
});

// Start backup execution
router.post('/backups/:backupId/start', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('backupId').isMongoId()
], async (req, res) => {
  try {
    const { backupId } = req.params;
    const { organizationId, id: userId } = req.user;

    const backup = await SystemBackup.findOne({
      _id: backupId,
      organizationId
    });

    if (!backup) {
      return res.status(404).json({
        success: false,
        message: 'Backup not found'
      });
    }

    if (backup.status !== 'scheduled') {
      return res.status(400).json({
        success: false,
        message: 'Backup cannot be started in current status'
      });
    }

    // Update backup status
    backup.status = 'in_progress';
    backup.progress.startedAt = new Date();
    await backup.save();

    // Log backup start
    await SystemLog.logEvent({
      organizationId,
      level: 'info',
      category: 'backup',
      message: 'System backup started',
      description: `Backup "${backup.name}" execution started`,
      userId,
      action: 'start_backup',
      resource: 'backup',
      resourceId: backup._id.toString()
    });

    // TODO: Implement actual backup logic here
    // This would involve creating backup files, compressing, uploading to storage, etc.

    res.json({
      success: true,
      message: 'Backup started successfully',
      data: backup
    });

  } catch (error) {
    console.error('Error starting backup:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start backup',
      error: error.message
    });
  }
});

// =================================
// USER MANAGEMENT
// =================================

// Get user management overview
router.get('/users', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('role').optional().isIn(['super_admin', 'admin', 'teacher', 'staff', 'student', 'parent']),
  query('status').optional().isIn(['active', 'inactive', 'suspended', 'pending']),
  query('search').optional().isString()
], async (req, res) => {
  try {
    const { organizationId } = req.user;
    const {
      page = 1,
      limit = 20,
      role,
      status,
      search
    } = req.query;

    const filter = { organizationId };
    if (role) filter.role = role;
    if (status) filter['accountStatus.status'] = status;

    if (search) {
      filter.$or = [
        { 'personalInfo.firstName': { $regex: search, $options: 'i' } },
        { 'personalInfo.lastName': { $regex: search, $options: 'i' } },
        { 'personalInfo.email': { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;

    const [users, total, roleStats] = await Promise.all([
      User.find(filter)
        .select('-password -securityQuestions')
        .sort({ 'metadata.createdAt': -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(filter),
      User.aggregate([
        { $match: { organizationId } },
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ])
    ]);

    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: {
        users,
        roleStats,
        pagination: {
          currentPage: page,
          totalPages,
          totalItems: total,
          itemsPerPage: limit
        }
      }
    });

  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
});

// Update user status
router.patch('/users/:userId/status', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('userId').isMongoId(),
  body('status').isIn(['active', 'inactive', 'suspended', 'pending']),
  body('reason').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { userId } = req.params;
    const { status, reason } = req.body;
    const { organizationId, id: adminUserId } = req.user;

    const user = await User.findOne({
      _id: userId,
      organizationId
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const previousStatus = user.accountStatus.status;
    user.accountStatus.status = status;
    user.accountStatus.lastUpdatedAt = new Date();

    if (status === 'suspended' && reason) {
      user.accountStatus.suspensionReason = reason;
    }

    await user.save();

    // Log user status change
    await SystemLog.logEvent({
      organizationId,
      level: 'info',
      category: 'user_action',
      message: 'User status changed',
      description: `User ${user.personalInfo.email} status changed from ${previousStatus} to ${status}`,
      userId: adminUserId,
      action: 'update_user_status',
      resource: 'user',
      resourceId: userId,
      metadata: {
        reason,
        previousStatus,
        newStatus: status
      }
    });

    res.json({
      success: true,
      message: 'User status updated successfully',
      data: user
    });

  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user status',
      error: error.message
    });
  }
});

module.exports = router;