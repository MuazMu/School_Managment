const mongoose = require('mongoose');
const { Schema } = mongoose;

const notificationSchema = new Schema({
  organizationId: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  branchId: {
    type: Schema.Types.ObjectId,
    ref: 'Branch',
    index: true
  },
  title: {
    type: String,
    required: [true, 'Notification title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  message: {
    type: String,
    required: [true, 'Notification message is required'],
    trim: true,
    maxlength: [2000, 'Message cannot exceed 2000 characters']
  },
  type: {
    type: String,
    required: [true, 'Notification type is required'],
    enum: {
      values: ['announcement', 'reminder', 'alert', 'exam', 'payment', 'attendance', 'holiday', 'event', 'emergency', 'maintenance'],
      message: 'Notification type must be announcement, reminder, alert, exam, payment, attendance, holiday, event, emergency, or maintenance'
    },
    index: true
  },
  priority: {
    type: String,
    required: [true, 'Priority is required'],
    enum: {
      values: ['low', 'medium', 'high', 'urgent'],
      message: 'Priority must be low, medium, high, or urgent'
    },
    default: 'medium',
    index: true
  },
  sender: {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender user ID is required']
    },
    role: {
      type: String,
      required: [true, 'Sender role is required'],
      enum: ['admin', 'principal', 'teacher', 'staff', 'system']
    },
    name: {
      type: String,
      required: [true, 'Sender name is required']
    }
  },
  recipients: {
    type: {
      type: String,
      required: [true, 'Recipient type is required'],
      enum: {
        values: ['all', 'class', 'grade', 'role', 'branch', 'specific', 'parents', 'students', 'teachers'],
        message: 'Recipient type must be all, class, grade, role, branch, specific, parents, students, or teachers'
      }
    },
    targets: [{
      type: Schema.Types.ObjectId,
      refPath: 'recipients.targetModel'
    }],
    targetModel: {
      type: String,
      enum: ['User', 'Student', 'Class', 'Branch']
    },
    filters: {
      roles: [{
        type: String,
        enum: ['admin', 'principal', 'teacher', 'parent', 'staff', 'accountant']
      }],
      grades: [{
        type: Number,
        min: 1,
        max: 12
      }],
      classes: [{
        type: Schema.Types.ObjectId,
        ref: 'Class'
      }],
      branches: [{
        type: Schema.Types.ObjectId,
        ref: 'Branch'
      }],
      sections: [String]
    },
    excludeTargets: [{
      type: Schema.Types.ObjectId,
      refPath: 'recipients.targetModel'
    }]
  },
  delivery: {
    channels: [{
      type: String,
      enum: ['app', 'email', 'sms', 'push', 'whatsapp'],
      required: true
    }],
    scheduledAt: {
      type: Date,
      default: Date.now
    },
    sentAt: {
      type: Date
    },
    deliveryStatus: {
      app: {
        sent: { type: Number, default: 0 },
        delivered: { type: Number, default: 0 },
        failed: { type: Number, default: 0 }
      },
      email: {
        sent: { type: Number, default: 0 },
        delivered: { type: Number, default: 0 },
        opened: { type: Number, default: 0 },
        failed: { type: Number, default: 0 }
      },
      sms: {
        sent: { type: Number, default: 0 },
        delivered: { type: Number, default: 0 },
        failed: { type: Number, default: 0 }
      },
      push: {
        sent: { type: Number, default: 0 },
        delivered: { type: Number, default: 0 },
        clicked: { type: Number, default: 0 },
        failed: { type: Number, default: 0 }
      }
    },
    retryCount: {
      type: Number,
      default: 0,
      max: 3
    },
    lastRetryAt: Date
  },
  content: {
    htmlContent: String,
    plainText: String,
    shortMessage: {
      type: String,
      maxlength: [160, 'Short message cannot exceed 160 characters']
    }
  },
  attachments: [{
    name: {
      type: String,
      required: [true, 'Attachment name is required'],
      trim: true
    },
    url: {
      type: String,
      required: [true, 'Attachment URL is required'],
      match: [/^https?:\/\/.+/, 'Attachment URL must be valid']
    },
    size: {
      type: Number,
      min: [0, 'File size cannot be negative']
    },
    type: {
      type: String,
      enum: ['image', 'document', 'video', 'audio', 'other'],
      required: [true, 'Attachment type is required']
    },
    mimeType: String
  }],
  readBy: [{
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    readAt: {
      type: Date,
      default: Date.now
    },
    channel: {
      type: String,
      enum: ['app', 'email', 'sms', 'push', 'whatsapp'],
      required: true
    }
  }],
  responses: [{
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    response: {
      type: String,
      required: true,
      trim: true,
      maxlength: [500, 'Response cannot exceed 500 characters']
    },
    responseType: {
      type: String,
      enum: ['acknowledgment', 'reply', 'feedback', 'question'],
      default: 'reply'
    },
    respondedAt: {
      type: Date,
      default: Date.now
    }
  }],
  analytics: {
    totalRecipients: {
      type: Number,
      default: 0
    },
    totalSent: {
      type: Number,
      default: 0
    },
    totalDelivered: {
      type: Number,
      default: 0
    },
    totalRead: {
      type: Number,
      default: 0
    },
    totalResponded: {
      type: Number,
      default: 0
    },
    deliveryRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    readRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    responseRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  },
  settings: {
    allowReplies: {
      type: Boolean,
      default: false
    },
    requireAcknowledgment: {
      type: Boolean,
      default: false
    },
    trackReads: {
      type: Boolean,
      default: true
    },
    autoDelete: {
      type: Boolean,
      default: false
    },
    deleteAfterDays: {
      type: Number,
      min: 1,
      max: 365
    }
  },
  status: {
    type: String,
    enum: {
      values: ['draft', 'scheduled', 'sending', 'sent', 'failed', 'cancelled'],
      message: 'Status must be draft, scheduled, sending, sent, failed, or cancelled'
    },
    default: 'draft',
    index: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  expiresAt: {
    type: Date,
    index: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for multi-tenant queries and performance
notificationSchema.index({ organizationId: 1, branchId: 1 });
notificationSchema.index({ organizationId: 1, type: 1, priority: 1 });
notificationSchema.index({ organizationId: 1, 'sender.userId': 1 });
notificationSchema.index({ organizationId: 1, status: 1, 'delivery.scheduledAt': 1 });
notificationSchema.index({ organizationId: 1, 'recipients.targets': 1 });
notificationSchema.index({ organizationId: 1, expiresAt: 1 });

// TTL index for auto-deletion
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Text index for search
notificationSchema.index({
  title: 'text',
  message: 'text',
  'content.plainText': 'text'
});

// Virtuals
notificationSchema.virtual('isExpired').get(function() {
  return this.expiresAt && this.expiresAt < new Date();
});

notificationSchema.virtual('isPending').get(function() {
  return this.status === 'scheduled' && this.delivery.scheduledAt > new Date();
});

notificationSchema.virtual('isOverdue').get(function() {
  return this.status === 'scheduled' && this.delivery.scheduledAt < new Date();
});

notificationSchema.virtual('totalAttachmentSize').get(function() {
  return this.attachments.reduce((total, attachment) => total + (attachment.size || 0), 0);
});

notificationSchema.virtual('hasAttachments').get(function() {
  return this.attachments && this.attachments.length > 0;
});

notificationSchema.virtual('hasResponses').get(function() {
  return this.responses && this.responses.length > 0;
});

// Pre-save middleware
notificationSchema.pre('save', function(next) {
  try {
    // Auto-generate short message from main message if not provided
    if (!this.content.shortMessage && this.message) {
      this.content.shortMessage = this.message.length > 160
        ? this.message.substring(0, 157) + '...'
        : this.message;
    }

    // Auto-generate plain text from HTML content
    if (this.content.htmlContent && !this.content.plainText) {
      this.content.plainText = this.content.htmlContent.replace(/<[^>]*>/g, '');
    }

    // Set expiry date based on auto-delete settings
    if (this.settings.autoDelete && this.settings.deleteAfterDays && !this.expiresAt) {
      this.expiresAt = new Date(Date.now() + this.settings.deleteAfterDays * 24 * 60 * 60 * 1000);
    }

    // Calculate analytics
    this.updateAnalytics();

    next();
  } catch (error) {
    next(error);
  }
});

// Instance methods
notificationSchema.methods.updateAnalytics = function() {
  this.analytics.totalRead = this.readBy.length;
  this.analytics.totalResponded = this.responses.length;

  if (this.analytics.totalSent > 0) {
    this.analytics.deliveryRate = Math.round((this.analytics.totalDelivered / this.analytics.totalSent) * 100);
  }

  if (this.analytics.totalDelivered > 0) {
    this.analytics.readRate = Math.round((this.analytics.totalRead / this.analytics.totalDelivered) * 100);
  }

  if (this.analytics.totalRead > 0) {
    this.analytics.responseRate = Math.round((this.analytics.totalResponded / this.analytics.totalRead) * 100);
  }
};

notificationSchema.methods.markAsRead = function(userId, channel = 'app') {
  // Check if already read by this user
  const existingRead = this.readBy.find(read => read.userId.toString() === userId.toString());

  if (!existingRead) {
    this.readBy.push({
      userId,
      readAt: new Date(),
      channel
    });

    this.updateAnalytics();
    return this.save();
  }

  return Promise.resolve(this);
};

notificationSchema.methods.addResponse = function(userId, response, responseType = 'reply') {
  this.responses.push({
    userId,
    response,
    responseType,
    respondedAt: new Date()
  });

  this.updateAnalytics();
  return this.save();
};

notificationSchema.methods.addAttachment = function(name, url, type, size = null, mimeType = null) {
  this.attachments.push({
    name,
    url,
    type,
    size,
    mimeType
  });

  return this.save();
};

notificationSchema.methods.removeAttachment = function(attachmentId) {
  this.attachments = this.attachments.filter(
    attachment => attachment._id.toString() !== attachmentId.toString()
  );

  return this.save();
};

notificationSchema.methods.updateDeliveryStatus = function(channel, status, count = 1) {
  if (!this.delivery.deliveryStatus[channel]) {
    this.delivery.deliveryStatus[channel] = { sent: 0, delivered: 0, failed: 0 };
  }

  this.delivery.deliveryStatus[channel][status] += count;

  // Update analytics
  this.analytics.totalSent = Object.values(this.delivery.deliveryStatus).reduce(
    (total, channelStatus) => total + channelStatus.sent, 0
  );

  this.analytics.totalDelivered = Object.values(this.delivery.deliveryStatus).reduce(
    (total, channelStatus) => total + channelStatus.delivered, 0
  );

  this.updateAnalytics();
  return this.save();
};

notificationSchema.methods.schedule = function(scheduledAt) {
  this.delivery.scheduledAt = scheduledAt;
  this.status = 'scheduled';

  return this.save();
};

notificationSchema.methods.send = function() {
  this.status = 'sending';
  this.delivery.sentAt = new Date();

  return this.save();
};

notificationSchema.methods.markAsSent = function() {
  this.status = 'sent';
  this.delivery.sentAt = new Date();

  return this.save();
};

notificationSchema.methods.markAsFailed = function() {
  this.status = 'failed';
  this.delivery.retryCount += 1;
  this.delivery.lastRetryAt = new Date();

  return this.save();
};

notificationSchema.methods.cancel = function() {
  if (this.status === 'scheduled' || this.status === 'draft') {
    this.status = 'cancelled';
    return this.save();
  }

  throw new Error('Cannot cancel notification that is already sent or being sent');
};

notificationSchema.methods.retry = function() {
  if (this.delivery.retryCount >= 3) {
    throw new Error('Maximum retry attempts reached');
  }

  this.status = 'scheduled';
  this.delivery.retryCount += 1;
  this.delivery.lastRetryAt = new Date();

  return this.save();
};

// Static methods
notificationSchema.statics.findByRecipient = function(organizationId, userId, userRole, unreadOnly = false) {
  const query = {
    organizationId,
    status: 'sent',
    isActive: true,
    $or: [
      { 'recipients.type': 'all' },
      { 'recipients.type': 'role', 'recipients.filters.roles': userRole },
      { 'recipients.targets': userId }
    ]
  };

  if (unreadOnly) {
    query['readBy.userId'] = { $ne: userId };
  }

  return this.find(query)
    .populate('sender.userId', 'firstName lastName')
    .sort({ 'delivery.sentAt': -1 });
};

notificationSchema.statics.findByClass = function(organizationId, classId, type = null, unreadOnly = false) {
  const query = {
    organizationId,
    status: 'sent',
    isActive: true,
    $or: [
      { 'recipients.type': 'class', 'recipients.targets': classId },
      { 'recipients.filters.classes': classId }
    ]
  };

  if (type) query.type = type;

  return this.find(query)
    .populate('sender.userId', 'firstName lastName')
    .sort({ 'delivery.sentAt': -1 });
};

notificationSchema.statics.findByBranch = function(organizationId, branchId, type = null) {
  const query = {
    organizationId,
    branchId,
    status: 'sent',
    isActive: true
  };

  if (type) query.type = type;

  return this.find(query)
    .populate('sender.userId', 'firstName lastName')
    .sort({ 'delivery.sentAt': -1 });
};

notificationSchema.statics.findScheduled = function(organizationId, overdue = false) {
  const query = {
    organizationId,
    status: 'scheduled',
    isActive: true
  };

  if (overdue) {
    query['delivery.scheduledAt'] = { $lt: new Date() };
  } else {
    query['delivery.scheduledAt'] = { $gte: new Date() };
  }

  return this.find(query).sort({ 'delivery.scheduledAt': 1 });
};

notificationSchema.statics.findByPriority = function(organizationId, priority, branchId = null) {
  const query = {
    organizationId,
    priority,
    status: 'sent',
    isActive: true
  };

  if (branchId) query.branchId = branchId;

  return this.find(query)
    .populate('sender.userId', 'firstName lastName')
    .sort({ 'delivery.sentAt': -1 });
};

notificationSchema.statics.getNotificationStats = async function(organizationId, startDate, endDate, branchId = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    'delivery.sentAt': {
      $gte: startDate,
      $lte: endDate
    },
    isActive: true
  };

  if (branchId) matchStage.branchId = mongoose.Types.ObjectId(branchId);

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: {
          type: '$type',
          priority: '$priority'
        },
        count: { $sum: 1 },
        avgDeliveryRate: { $avg: '$analytics.deliveryRate' },
        avgReadRate: { $avg: '$analytics.readRate' },
        avgResponseRate: { $avg: '$analytics.responseRate' },
        totalRecipients: { $sum: '$analytics.totalRecipients' },
        totalRead: { $sum: '$analytics.totalRead' }
      }
    },
    {
      $group: {
        _id: '$_id.type',
        priorities: {
          $push: {
            priority: '$_id.priority',
            count: '$count',
            avgDeliveryRate: '$avgDeliveryRate',
            avgReadRate: '$avgReadRate',
            avgResponseRate: '$avgResponseRate'
          }
        },
        totalNotifications: { $sum: '$count' },
        totalRecipients: { $sum: '$totalRecipients' },
        totalRead: { $sum: '$totalRead' }
      }
    },
    {
      $project: {
        type: '$_id',
        priorities: 1,
        totalNotifications: 1,
        totalRecipients: 1,
        totalRead: 1,
        overallReadRate: {
          $round: [
            { $multiply: [{ $divide: ['$totalRead', '$totalRecipients'] }, 100] },
            2
          ]
        },
        _id: 0
      }
    },
    { $sort: { totalNotifications: -1 } }
  ]);
};

notificationSchema.statics.getUserNotificationPreferences = async function(userId) {
  // This would typically come from a user preferences collection
  // For now, return default preferences
  return {
    channels: ['app', 'email'],
    types: {
      announcement: true,
      reminder: true,
      alert: true,
      exam: true,
      payment: true,
      attendance: false,
      holiday: true,
      event: true,
      emergency: true,
      maintenance: false
    },
    frequency: {
      immediate: ['emergency', 'alert'],
      daily: ['reminder', 'payment'],
      weekly: ['announcement', 'event']
    }
  };
};

notificationSchema.statics.cleanup = async function(organizationId, daysOld = 30) {
  const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);

  return this.deleteMany({
    organizationId,
    status: 'sent',
    'delivery.sentAt': { $lt: cutoffDate },
    'settings.autoDelete': true
  });
};

module.exports = mongoose.model('Notification', notificationSchema);