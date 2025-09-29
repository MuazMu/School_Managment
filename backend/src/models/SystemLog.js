const mongoose = require('mongoose');

const systemLogSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    index: true
  },

  // Log Entry Details
  logId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  level: {
    type: String,
    required: true,
    enum: ['debug', 'info', 'warning', 'error', 'critical'],
    index: true
  },
  category: {
    type: String,
    required: true,
    enum: [
      'authentication',
      'authorization',
      'data_access',
      'system_error',
      'user_action',
      'api_call',
      'file_upload',
      'database',
      'security',
      'performance',
      'backup',
      'maintenance',
      'integration',
      'other'
    ],
    index: true
  },

  // Message and Context
  message: {
    type: String,
    required: true
  },
  description: {
    type: String,
    trim: true
  },

  // User and Action Context
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true
  },
  userEmail: String,
  userRole: String,
  action: {
    type: String,
    trim: true
  },
  resource: {
    type: String,
    trim: true
  },
  resourceId: String,

  // Request Information
  requestInfo: {
    method: String,
    url: String,
    userAgent: String,
    ipAddress: String,
    headers: mongoose.Schema.Types.Mixed,
    query: mongoose.Schema.Types.Mixed,
    body: mongoose.Schema.Types.Mixed
  },

  // Response Information
  responseInfo: {
    statusCode: Number,
    responseTime: Number, // in milliseconds
    contentLength: Number
  },

  // Error Information
  error: {
    name: String,
    message: String,
    stack: String,
    code: String
  },

  // System Performance Data
  performance: {
    memoryUsage: {
      rss: Number,
      heapTotal: Number,
      heapUsed: Number,
      external: Number
    },
    cpuUsage: {
      user: Number,
      system: Number
    },
    processingTime: Number
  },

  // Additional Metadata
  metadata: {
    environment: {
      type: String,
      enum: ['development', 'staging', 'production'],
      default: 'production'
    },
    version: String,
    tags: [String],
    correlationId: String,
    sessionId: String,
    traceId: String
  },

  // Timestamps
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  resolvedAt: Date,
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  resolution: String,

  // Status
  status: {
    type: String,
    enum: ['new', 'investigating', 'resolved', 'ignored'],
    default: 'new',
    index: true
  }
});

// Static Methods
systemLogSchema.statics.generateLogId = function() {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 15);
  return `LOG-${timestamp}-${random}`.toUpperCase();
};

systemLogSchema.statics.logEvent = async function(logData) {
  try {
    const log = new this({
      logId: this.generateLogId(),
      ...logData,
      timestamp: new Date()
    });

    await log.save();
    return log;
  } catch (error) {
    console.error('Failed to create log entry:', error);
    return null;
  }
};

systemLogSchema.statics.getSystemHealth = async function(organizationId, timeRange = 24) {
  const startTime = new Date(Date.now() - timeRange * 60 * 60 * 1000);

  const healthData = await this.aggregate([
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        timestamp: { $gte: startTime }
      }
    },
    {
      $group: {
        _id: {
          level: '$level',
          hour: { $hour: '$timestamp' }
        },
        count: { $sum: 1 },
        avgResponseTime: { $avg: '$responseInfo.responseTime' }
      }
    },
    {
      $group: {
        _id: '$_id.level',
        totalCount: { $sum: '$count' },
        hourlyData: {
          $push: {
            hour: '$_id.hour',
            count: '$count',
            avgResponseTime: '$avgResponseTime'
          }
        }
      }
    }
  ]);

  return healthData;
};

systemLogSchema.statics.getErrorTrends = async function(organizationId, days = 7) {
  const startTime = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  return await this.aggregate([
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        level: { $in: ['error', 'critical'] },
        timestamp: { $gte: startTime }
      }
    },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          category: '$category'
        },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.date': 1 }
    }
  ]);
};

systemLogSchema.statics.getTopErrors = async function(organizationId, limit = 10) {
  return await this.aggregate([
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        level: { $in: ['error', 'critical'] }
      }
    },
    {
      $group: {
        _id: {
          message: '$message',
          category: '$category'
        },
        count: { $sum: 1 },
        lastOccurrence: { $max: '$timestamp' },
        firstOccurrence: { $min: '$timestamp' }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: limit
    }
  ]);
};

// Indexes
systemLogSchema.index({ organizationId: 1, timestamp: -1 });
systemLogSchema.index({ organizationId: 1, level: 1, timestamp: -1 });
systemLogSchema.index({ organizationId: 1, category: 1, timestamp: -1 });
systemLogSchema.index({ organizationId: 1, userId: 1, timestamp: -1 });
systemLogSchema.index({ organizationId: 1, status: 1 });
systemLogSchema.index({ 'metadata.correlationId': 1 });
systemLogSchema.index({ 'requestInfo.ipAddress': 1 });

const SystemLog = mongoose.model('SystemLog', systemLogSchema);

module.exports = SystemLog;