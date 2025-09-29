const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  type: {
    type: String,
    required: true,
    enum: ['info', 'warning', 'success', 'urgent', 'alert', 'reminder'],
    index: true
  },
  category: {
    type: String,
    required: true,
    enum: [
      'academic', 'attendance', 'exam', 'fee', 'event',
      'assignment', 'announcement', 'emergency', 'system',
      'library', 'transport', 'health', 'meeting', 'holiday'
    ],
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
    index: true
  },
  recipients: {
    type: {
      type: String,
      enum: ['all', 'role', 'class', 'individual', 'group', 'custom'],
      required: true
    },
    roles: [{
      type: String,
      enum: ['student', 'teacher', 'parent', 'school_admin', 'staff']
    }],
    classes: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class'
    }],
    users: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    groups: [{
      type: String
    }],
    customQuery: {
      type: mongoose.Schema.Types.Mixed
    }
  },
  readBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    readAt: {
      type: Date,
      default: Date.now
    },
    device: String,
    ipAddress: String
  }],
  dismissedBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    dismissedAt: {
      type: Date,
      default: Date.now
    }
  }],
  metadata: {
    source: {
      type: String,
      enum: ['manual', 'system', 'automated', 'api', 'scheduled'],
      default: 'manual'
    },
    sourceId: mongoose.Schema.Types.ObjectId,
    sourceType: String,
    relatedId: mongoose.Schema.Types.ObjectId,
    relatedType: String,
    actionUrl: String,
    actionLabel: String,
    icon: String,
    color: String,
    attachments: [{
      name: String,
      url: String,
      type: String,
      size: Number
    }],
    tags: [String],
    templateId: mongoose.Schema.Types.ObjectId,
    scheduledFor: Date,
    expiresAt: Date,
    reminderCount: {
      type: Number,
      default: 0
    },
    lastReminderAt: Date
  },
  channels: [{
    type: String,
    enum: ['in-app', 'email', 'sms', 'push', 'webhook'],
    default: 'in-app'
  }],
  deliveryStatus: [{
    channel: {
      type: String,
      enum: ['in-app', 'email', 'sms', 'push', 'webhook'],
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'delivered', 'failed', 'bounced'],
      default: 'pending'
    },
    sentAt: Date,
    deliveredAt: Date,
    failureReason: String,
    attempts: {
      type: Number,
      default: 0
    },
    lastAttemptAt: Date
  }],
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  isPinned: {
    type: Boolean,
    default: false,
    index: true
  },
  requiresAcknowledgment: {
    type: Boolean,
    default: false
  },
  acknowledgedBy: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    acknowledgedAt: {
      type: Date,
      default: Date.now
    },
    comment: String
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for performance
notificationSchema.index({ organizationId: 1, type: 1, isActive: 1 });
notificationSchema.index({ organizationId: 1, category: 1, priority: 1 });
notificationSchema.index({ organizationId: 1, 'recipients.users': 1, isActive: 1 });
notificationSchema.index({ organizationId: 1, createdAt: -1 });
notificationSchema.index({ 'metadata.expiresAt': 1 }, { expireAfterSeconds: 0 });
notificationSchema.index({ 'metadata.scheduledFor': 1, 'deliveryStatus.status': 1 });

// Virtual for read count
notificationSchema.virtual('readCount').get(function() {
  return this.readBy ? this.readBy.length : 0;
});

// Virtual for acknowledgment count
notificationSchema.virtual('acknowledgmentCount').get(function() {
  return this.acknowledgedBy ? this.acknowledgedBy.length : 0;
});

// Virtual for delivery success rate
notificationSchema.virtual('deliverySuccessRate').get(function() {
  if (!this.deliveryStatus || this.deliveryStatus.length === 0) return 0;
  const delivered = this.deliveryStatus.filter(d => d.status === 'delivered').length;
  return (delivered / this.deliveryStatus.length) * 100;
});

// Method to mark as read
notificationSchema.methods.markAsRead = async function(userId, metadata = {}) {
  // Check if already read
  const alreadyRead = this.readBy.find(r => r.userId.toString() === userId.toString());
  if (alreadyRead) {
    return { alreadyRead: true, readAt: alreadyRead.readAt };
  }

  this.readBy.push({
    userId,
    readAt: new Date(),
    device: metadata.device,
    ipAddress: metadata.ipAddress
  });

  await this.save();
  return { alreadyRead: false, readAt: new Date() };
};

// Method to acknowledge notification
notificationSchema.methods.acknowledge = async function(userId, comment) {
  if (!this.requiresAcknowledgment) {
    throw new Error('This notification does not require acknowledgment');
  }

  const alreadyAcknowledged = this.acknowledgedBy.find(
    a => a.userId.toString() === userId.toString()
  );

  if (alreadyAcknowledged) {
    return { alreadyAcknowledged: true, acknowledgedAt: alreadyAcknowledged.acknowledgedAt };
  }

  this.acknowledgedBy.push({
    userId,
    acknowledgedAt: new Date(),
    comment
  });

  await this.save();
  return { alreadyAcknowledged: false, acknowledgedAt: new Date() };
};

// Method to dismiss notification
notificationSchema.methods.dismiss = async function(userId) {
  const alreadyDismissed = this.dismissedBy.find(
    d => d.userId.toString() === userId.toString()
  );

  if (alreadyDismissed) {
    return { alreadyDismissed: true, dismissedAt: alreadyDismissed.dismissedAt };
  }

  this.dismissedBy.push({
    userId,
    dismissedAt: new Date()
  });

  await this.save();
  return { alreadyDismissed: false, dismissedAt: new Date() };
};

// Static method to get unread notifications for a user
notificationSchema.statics.getUnreadForUser = async function(organizationId, userId, options = {}) {
  const {
    limit = 20,
    skip = 0,
    category,
    priority,
    type
  } = options;

  const filter = {
    organizationId,
    isActive: true,
    $or: [
      { 'recipients.type': 'all' },
      { 'recipients.users': userId }
    ],
    'readBy.userId': { $ne: userId },
    'dismissedBy.userId': { $ne: userId }
  };

  if (category) filter.category = category;
  if (priority) filter.priority = priority;
  if (type) filter.type = type;

  // Add expiry check
  filter.$or.push({ 'metadata.expiresAt': { $exists: false } });
  filter.$or.push({ 'metadata.expiresAt': { $gt: new Date() } });

  const notifications = await this.find(filter)
    .sort({ priority: -1, createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return notifications;
};

// Static method to send bulk notifications
notificationSchema.statics.sendBulk = async function(notifications, createdBy) {
  const created = [];
  const errors = [];

  for (const notificationData of notifications) {
    try {
      const notification = new this({
        ...notificationData,
        createdBy
      });
      await notification.save();
      created.push(notification);
    } catch (error) {
      errors.push({
        data: notificationData,
        error: error.message
      });
    }
  }

  return { created, errors };
};

// Static method to get notification statistics
notificationSchema.statics.getStatistics = async function(organizationId, dateRange = {}) {
  const { startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), endDate = new Date() } = dateRange;

  const stats = await this.aggregate([
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $facet: {
        byType: [
          { $group: { _id: '$type', count: { $sum: 1 } } }
        ],
        byCategory: [
          { $group: { _id: '$category', count: { $sum: 1 } } }
        ],
        byPriority: [
          { $group: { _id: '$priority', count: { $sum: 1 } } }
        ],
        byDeliveryStatus: [
          { $unwind: '$deliveryStatus' },
          { $group: { _id: '$deliveryStatus.status', count: { $sum: 1 } } }
        ],
        readRate: [
          {
            $project: {
              total: 1,
              read: { $size: '$readBy' }
            }
          },
          {
            $group: {
              _id: null,
              totalNotifications: { $sum: 1 },
              totalReads: { $sum: '$read' }
            }
          }
        ],
        timeline: [
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              count: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ]
      }
    }
  ]);

  return stats[0];
};

// Pre-save hook to validate recipients
notificationSchema.pre('save', function(next) {
  if (this.recipients.type === 'role' && (!this.recipients.roles || this.recipients.roles.length === 0)) {
    return next(new Error('Roles must be specified for role-based recipients'));
  }
  if (this.recipients.type === 'class' && (!this.recipients.classes || this.recipients.classes.length === 0)) {
    return next(new Error('Classes must be specified for class-based recipients'));
  }
  if (this.recipients.type === 'individual' && (!this.recipients.users || this.recipients.users.length === 0)) {
    return next(new Error('Users must be specified for individual recipients'));
  }
  next();
});

// Method to schedule notification
notificationSchema.methods.schedule = async function(scheduledFor) {
  this.metadata.scheduledFor = scheduledFor;
  this.metadata.source = 'scheduled';
  await this.save();
};

// Method to update delivery status
notificationSchema.methods.updateDeliveryStatus = async function(channel, status, details = {}) {
  const deliveryIndex = this.deliveryStatus.findIndex(d => d.channel === channel);

  if (deliveryIndex === -1) {
    this.deliveryStatus.push({
      channel,
      status,
      ...details
    });
  } else {
    this.deliveryStatus[deliveryIndex] = {
      ...this.deliveryStatus[deliveryIndex],
      status,
      ...details
    };
  }

  await this.save();
};

module.exports = mongoose.model('Notification', notificationSchema);