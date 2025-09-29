const mongoose = require('mongoose');

const systemBackupSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },

  // Backup Identification
  backupId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },

  // Backup Type and Scope
  type: {
    type: String,
    required: true,
    enum: ['full', 'incremental', 'differential', 'selective'],
    index: true
  },
  scope: {
    type: String,
    required: true,
    enum: ['all_data', 'user_data', 'configuration', 'files_only', 'database_only'],
    default: 'all_data'
  },
  collections: [{
    name: String,
    included: {
      type: Boolean,
      default: true
    },
    filters: mongoose.Schema.Types.Mixed
  }],

  // Backup Status and Progress
  status: {
    type: String,
    required: true,
    enum: ['scheduled', 'in_progress', 'completed', 'failed', 'cancelled', 'expired'],
    default: 'scheduled',
    index: true
  },
  progress: {
    percentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    currentStep: String,
    totalSteps: Number,
    completedSteps: Number,
    estimatedTimeRemaining: Number, // in seconds
    startedAt: Date,
    completedAt: Date
  },

  // Backup Scheduling
  schedule: {
    frequency: {
      type: String,
      enum: ['manual', 'daily', 'weekly', 'monthly', 'custom'],
      default: 'manual'
    },
    dayOfWeek: Number, // 0 = Sunday, 1 = Monday, etc.
    dayOfMonth: Number, // 1-31
    hour: {
      type: Number,
      min: 0,
      max: 23,
      default: 2
    },
    minute: {
      type: Number,
      min: 0,
      max: 59,
      default: 0
    },
    timezone: {
      type: String,
      default: 'UTC'
    },
    cronExpression: String,
    nextRunAt: Date,
    lastRunAt: Date
  },

  // Storage Information
  storage: {
    location: {
      type: String,
      required: true,
      enum: ['local', 'aws_s3', 'azure_blob', 'google_cloud', 'ftp', 'sftp']
    },
    path: {
      type: String,
      required: true
    },
    bucket: String, // for cloud storage
    region: String, // for cloud storage
    accessKey: String, // encrypted
    secretKey: String, // encrypted
    endpoint: String,
    compression: {
      type: String,
      enum: ['none', 'gzip', 'zip', 'tar.gz'],
      default: 'gzip'
    },
    encryption: {
      enabled: {
        type: Boolean,
        default: true
      },
      algorithm: {
        type: String,
        enum: ['AES256', 'AES128'],
        default: 'AES256'
      },
      keyId: String
    }
  },

  // File Information
  files: [{
    name: String,
    path: String,
    size: Number, // in bytes
    checksum: String, // MD5 or SHA256
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  totalSize: {
    type: Number, // in bytes
    default: 0
  },
  compressedSize: {
    type: Number, // in bytes
    default: 0
  },
  compressionRatio: {
    type: Number, // percentage
    default: 0
  },

  // Verification and Integrity
  verification: {
    status: {
      type: String,
      enum: ['pending', 'passed', 'failed', 'skipped'],
      default: 'pending'
    },
    checksum: String,
    verifiedAt: Date,
    errors: [String]
  },

  // Retention Policy
  retention: {
    keepForDays: {
      type: Number,
      default: 30
    },
    expiresAt: {
      type: Date,
      index: true
    },
    autoDelete: {
      type: Boolean,
      default: true
    }
  },

  // Performance Metrics
  performance: {
    duration: Number, // in seconds
    throughput: Number, // bytes per second
    recordsProcessed: Number,
    recordsSkipped: Number,
    memoryUsage: {
      peak: Number,
      average: Number
    },
    cpuUsage: {
      peak: Number,
      average: Number
    }
  },

  // Error Handling
  errors: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    level: {
      type: String,
      enum: ['warning', 'error', 'critical'],
      default: 'error'
    },
    message: String,
    details: mongoose.Schema.Types.Mixed,
    resolved: {
      type: Boolean,
      default: false
    }
  }],
  warnings: [String],

  // Metadata and Audit
  metadata: {
    createdAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    triggeredBy: {
      type: String,
      enum: ['manual', 'scheduled', 'system', 'api'],
      default: 'manual'
    },
    version: {
      type: String,
      default: '1.0'
    },
    tags: [String],
    environment: {
      type: String,
      enum: ['development', 'staging', 'production'],
      default: 'production'
    }
  }
});

// Instance Methods
systemBackupSchema.methods.updateProgress = function(percentage, currentStep, details = {}) {
  this.progress.percentage = Math.min(100, Math.max(0, percentage));
  this.progress.currentStep = currentStep;

  if (details.completedSteps) {
    this.progress.completedSteps = details.completedSteps;
  }

  if (details.estimatedTimeRemaining) {
    this.progress.estimatedTimeRemaining = details.estimatedTimeRemaining;
  }

  if (percentage === 100) {
    this.status = 'completed';
    this.progress.completedAt = new Date();
  }

  return this.save();
};

systemBackupSchema.methods.markAsFailed = function(error) {
  this.status = 'failed';
  this.errors.push({
    level: 'critical',
    message: error.message || 'Backup failed',
    details: error
  });
  return this.save();
};

systemBackupSchema.methods.calculateNextRun = function() {
  if (this.schedule.frequency === 'manual') return null;

  const now = new Date();
  let nextRun = new Date(now);

  switch (this.schedule.frequency) {
    case 'daily':
      nextRun.setDate(nextRun.getDate() + 1);
      nextRun.setHours(this.schedule.hour, this.schedule.minute, 0, 0);
      break;

    case 'weekly':
      const targetDay = this.schedule.dayOfWeek || 0;
      const currentDay = nextRun.getDay();
      const daysUntilTarget = (targetDay - currentDay + 7) % 7 || 7;
      nextRun.setDate(nextRun.getDate() + daysUntilTarget);
      nextRun.setHours(this.schedule.hour, this.schedule.minute, 0, 0);
      break;

    case 'monthly':
      const targetDate = this.schedule.dayOfMonth || 1;
      nextRun.setMonth(nextRun.getMonth() + 1);
      nextRun.setDate(targetDate);
      nextRun.setHours(this.schedule.hour, this.schedule.minute, 0, 0);
      break;
  }

  this.schedule.nextRunAt = nextRun;
  return nextRun;
};

systemBackupSchema.methods.isExpired = function() {
  if (!this.retention.expiresAt) return false;
  return new Date() > this.retention.expiresAt;
};

// Static Methods
systemBackupSchema.statics.generateBackupId = function() {
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `BKP-${timestamp}-${random}`;
};

systemBackupSchema.statics.createBackup = async function(organizationId, config, userId) {
  const backup = new this({
    organizationId,
    backupId: this.generateBackupId(),
    ...config,
    status: 'scheduled',
    metadata: {
      createdBy: userId,
      triggeredBy: config.triggeredBy || 'manual'
    }
  });

  // Calculate retention expiry
  if (backup.retention.keepForDays) {
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + backup.retention.keepForDays);
    backup.retention.expiresAt = expiryDate;
  }

  // Calculate next run for scheduled backups
  if (backup.schedule.frequency !== 'manual') {
    backup.calculateNextRun();
  }

  return await backup.save();
};

systemBackupSchema.statics.getScheduledBackups = function(organizationId) {
  return this.find({
    organizationId,
    'schedule.frequency': { $ne: 'manual' },
    status: { $in: ['scheduled', 'in_progress'] },
    'schedule.nextRunAt': { $lte: new Date() }
  }).sort({ 'schedule.nextRunAt': 1 });
};

systemBackupSchema.statics.getExpiredBackups = function(organizationId) {
  return this.find({
    organizationId,
    'retention.autoDelete': true,
    'retention.expiresAt': { $lte: new Date() },
    status: { $in: ['completed', 'failed'] }
  });
};

systemBackupSchema.statics.getBackupStats = async function(organizationId, days = 30) {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const stats = await this.aggregate([
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        'metadata.createdAt': { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalSize: { $sum: '$totalSize' },
        avgDuration: { $avg: '$performance.duration' }
      }
    }
  ]);

  return {
    stats,
    totalBackups: stats.reduce((sum, stat) => sum + stat.count, 0),
    totalSize: stats.reduce((sum, stat) => sum + (stat.totalSize || 0), 0),
    successRate: (() => {
      const completed = stats.find(s => s._id === 'completed')?.count || 0;
      const total = stats.reduce((sum, stat) => sum + stat.count, 0);
      return total > 0 ? (completed / total) * 100 : 0;
    })()
  };
};

// Pre-save middleware
systemBackupSchema.pre('save', function(next) {
  // Calculate compression ratio
  if (this.totalSize && this.compressedSize) {
    this.compressionRatio = ((this.totalSize - this.compressedSize) / this.totalSize) * 100;
  }

  next();
});

// Indexes
systemBackupSchema.index({ organizationId: 1, 'metadata.createdAt': -1 });
systemBackupSchema.index({ organizationId: 1, status: 1 });
systemBackupSchema.index({ organizationId: 1, type: 1 });
systemBackupSchema.index({ organizationId: 1, 'schedule.nextRunAt': 1 });
systemBackupSchema.index({ 'retention.expiresAt': 1 });

const SystemBackup = mongoose.model('SystemBackup', systemBackupSchema);

module.exports = SystemBackup;