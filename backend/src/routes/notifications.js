const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { body, query, param, validationResult } = require('express-validator');
const mongoose = require('mongoose');

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({ field: err.param, message: err.msg }))
    });
  }
  next();
};

// Get notifications for current user
router.get('/my',
  authenticateToken,
  [
    query('type').optional().isIn(['info', 'warning', 'success', 'urgent', 'alert', 'reminder']),
    query('category').optional().isString(),
    query('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
    query('unreadOnly').optional().isBoolean().toBoolean(),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const {
        type,
        category,
        priority,
        unreadOnly = false,
        page = 1,
        limit = 20
      } = req.query;

      const filter = {
        organizationId: req.user.organizationId,
        isActive: true,
        $or: [
          { 'recipients.type': 'all' },
          { 'recipients.users': req.user.userId },
          { 'recipients.roles': { $in: [req.user.role] } }
        ]
      };

      if (type) filter.type = type;
      if (category) filter.category = category;
      if (priority) filter.priority = priority;

      if (unreadOnly) {
        filter['readBy.userId'] = { $ne: req.user.userId };
      }

      // Exclude dismissed notifications
      filter['dismissedBy.userId'] = { $ne: req.user.userId };

      // Check expiry
      filter.$and = [
        {
          $or: [
            { 'metadata.expiresAt': { $exists: false } },
            { 'metadata.expiresAt': { $gt: new Date() } }
          ]
        }
      ];

      const skip = (page - 1) * limit;

      const [notifications, total] = await Promise.all([
        Notification.find(filter)
          .sort({ isPinned: -1, priority: -1, createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('createdBy', 'firstName lastName')
          .lean(),
        Notification.countDocuments(filter)
      ]);

      // Add read status for each notification
      const notificationsWithStatus = notifications.map(notification => ({
        ...notification,
        isRead: notification.readBy?.some(r => r.userId.toString() === req.user.userId.toString()) || false,
        isAcknowledged: notification.acknowledgedBy?.some(a => a.userId.toString() === req.user.userId.toString()) || false
      }));

      res.json({
        success: true,
        data: notificationsWithStatus,
        pagination: {
          total,
          page,
          pages: Math.ceil(total / limit),
          limit
        }
      });
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching notifications',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Get unread count
router.get('/unread-count',
  authenticateToken,
  async (req, res) => {
    try {
      const count = await Notification.countDocuments({
        organizationId: req.user.organizationId,
        isActive: true,
        $or: [
          { 'recipients.type': 'all' },
          { 'recipients.users': req.user.userId },
          { 'recipients.roles': { $in: [req.user.role] } }
        ],
        'readBy.userId': { $ne: req.user.userId },
        'dismissedBy.userId': { $ne: req.user.userId },
        $or: [
          { 'metadata.expiresAt': { $exists: false } },
          { 'metadata.expiresAt': { $gt: new Date() } }
        ]
      });

      res.json({
        success: true,
        data: { unreadCount: count }
      });
    } catch (error) {
      console.error('Error getting unread count:', error);
      res.status(500).json({
        success: false,
        message: 'Error getting unread count',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Mark notification as read
router.patch('/:id/read',
  authenticateToken,
  [param('id').isMongoId()],
  validateRequest,
  async (req, res) => {
    try {
      const notification = await Notification.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      });

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      const result = await notification.markAsRead(req.user.userId, {
        device: req.headers['user-agent'],
        ipAddress: req.ip
      });

      res.json({
        success: true,
        message: result.alreadyRead ? 'Already marked as read' : 'Marked as read',
        data: result
      });
    } catch (error) {
      console.error('Error marking as read:', error);
      res.status(500).json({
        success: false,
        message: 'Error marking notification as read',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Mark multiple notifications as read
router.patch('/mark-read',
  authenticateToken,
  [body('notificationIds').isArray({ min: 1 }).custom(ids => ids.every(id => mongoose.isValidObjectId(id)))],
  validateRequest,
  async (req, res) => {
    try {
      const { notificationIds } = req.body;
      const results = [];

      for (const id of notificationIds) {
        const notification = await Notification.findOne({
          _id: id,
          organizationId: req.user.organizationId
        });

        if (notification) {
          const result = await notification.markAsRead(req.user.userId, {
            device: req.headers['user-agent'],
            ipAddress: req.ip
          });
          results.push({ id, ...result });
        }
      }

      res.json({
        success: true,
        message: `Marked ${results.length} notifications as read`,
        data: results
      });
    } catch (error) {
      console.error('Error marking multiple as read:', error);
      res.status(500).json({
        success: false,
        message: 'Error marking notifications as read',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Acknowledge notification
router.patch('/:id/acknowledge',
  authenticateToken,
  [
    param('id').isMongoId(),
    body('comment').optional().isString().trim()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const notification = await Notification.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      });

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      const result = await notification.acknowledge(req.user.userId, req.body.comment);

      res.json({
        success: true,
        message: result.alreadyAcknowledged ? 'Already acknowledged' : 'Acknowledged successfully',
        data: result
      });
    } catch (error) {
      console.error('Error acknowledging:', error);
      res.status(500).json({
        success: false,
        message: 'Error acknowledging notification',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Dismiss notification
router.patch('/:id/dismiss',
  authenticateToken,
  [param('id').isMongoId()],
  validateRequest,
  async (req, res) => {
    try {
      const notification = await Notification.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      });

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      const result = await notification.dismiss(req.user.userId);

      res.json({
        success: true,
        message: result.alreadyDismissed ? 'Already dismissed' : 'Dismissed successfully',
        data: result
      });
    } catch (error) {
      console.error('Error dismissing:', error);
      res.status(500).json({
        success: false,
        message: 'Error dismissing notification',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Create notification (Admin only)
router.post('/',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [
    body('type').notEmpty().isIn(['info', 'warning', 'success', 'urgent', 'alert', 'reminder']),
    body('category').notEmpty().isString(),
    body('title').notEmpty().isString().trim().isLength({ max: 200 }),
    body('message').notEmpty().isString().trim().isLength({ max: 2000 }),
    body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
    body('recipients.type').notEmpty().isIn(['all', 'role', 'class', 'individual', 'group', 'custom']),
    body('channels').optional().isArray()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const notification = new Notification({
        ...req.body,
        organizationId: req.user.organizationId,
        createdBy: req.user.userId
      });

      await notification.save();

      res.status(201).json({
        success: true,
        message: 'Notification created successfully',
        data: notification
      });
    } catch (error) {
      console.error('Error creating notification:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating notification',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Send bulk notifications
router.post('/bulk',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [body('notifications').isArray({ min: 1 })],
  validateRequest,
  async (req, res) => {
    try {
      const { notifications } = req.body;

      // Add organizationId to each notification
      const notificationsWithOrg = notifications.map(n => ({
        ...n,
        organizationId: req.user.organizationId
      }));

      const { created, errors } = await Notification.sendBulk(
        notificationsWithOrg,
        req.user.userId
      );

      res.json({
        success: true,
        message: `Sent ${created.length} notifications`,
        data: {
          sent: created.length,
          failed: errors.length,
          errors: errors.length > 0 ? errors : undefined
        }
      });
    } catch (error) {
      console.error('Error sending bulk notifications:', error);
      res.status(500).json({
        success: false,
        message: 'Error sending bulk notifications',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Get notification statistics
router.get('/statistics',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const dateRange = {};
      if (req.query.startDate) dateRange.startDate = new Date(req.query.startDate);
      if (req.query.endDate) dateRange.endDate = new Date(req.query.endDate);

      const stats = await Notification.getStatistics(req.user.organizationId, dateRange);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error getting statistics:', error);
      res.status(500).json({
        success: false,
        message: 'Error getting notification statistics',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Update notification
router.put('/:id',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [
    param('id').isMongoId(),
    body('title').optional().isString().trim().isLength({ max: 200 }),
    body('message').optional().isString().trim().isLength({ max: 2000 }),
    body('priority').optional().isIn(['low', 'medium', 'high', 'critical'])
  ],
  validateRequest,
  async (req, res) => {
    try {
      const notification = await Notification.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      });

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      Object.keys(req.body).forEach(key => {
        if (req.body[key] !== undefined && key !== '_id' && key !== 'organizationId') {
          notification[key] = req.body[key];
        }
      });

      notification.updatedBy = req.user.userId;
      await notification.save();

      res.json({
        success: true,
        message: 'Notification updated successfully',
        data: notification
      });
    } catch (error) {
      console.error('Error updating notification:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating notification',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Delete notification (soft delete)
router.delete('/:id',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [param('id').isMongoId()],
  validateRequest,
  async (req, res) => {
    try {
      const notification = await Notification.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      });

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      notification.isActive = false;
      notification.updatedBy = req.user.userId;
      await notification.save();

      res.json({
        success: true,
        message: 'Notification deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting notification:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting notification',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

module.exports = router;