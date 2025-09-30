const mongoose = require('mongoose');

const systemHealthSchema = new mongoose.Schema({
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

  // System Metrics
  metrics: {
    cpu: {
      usage: Number,
      cores: Number,
      loadAverage: [Number]
    },
    memory: {
      total: Number,
      used: Number,
      free: Number,
      percentage: Number
    },
    disk: {
      total: Number,
      used: Number,
      free: Number,
      percentage: Number
    },
    network: {
      incoming: Number,
      outgoing: Number,
      connections: Number
    }
  },

  // Database Metrics
  database: {
    status: {
      type: String,
      enum: ['connected', 'disconnected', 'error', 'maintenance'],
      default: 'connected'
    },
    connections: {
      active: Number,
      idle: Number,
      total: Number
    },
    performance: {
      avgQueryTime: Number,
      slowQueries: Number,
      totalQueries: Number
    },
    size: Number,
    collections: Number
  },

  // Application Metrics
  application: {
    status: {
      type: String,
      enum: ['healthy', 'degraded', 'critical', 'maintenance'],
      default: 'healthy'
    },
    uptime: Number, // in seconds
    version: String,
    environment: String,
    activeUsers: Number,
    activeSessions: Number,
    requestsPerMinute: Number,
    avgResponseTime: Number,
    errorRate: Number
  },

  // Service Health
  services: [{
    name: String,
    status: {
      type: String,
      enum: ['running', 'stopped', 'error', 'degraded'],
      default: 'running'
    },
    uptime: Number,
    lastError: String,
    lastErrorTime: Date,
    responseTime: Number,
    healthEndpoint: String
  }],

  // Security Metrics
  security: {
    failedLoginAttempts: Number,
    suspiciousActivities: Number,
    blockedIPs: [String],
    lastSecurityScan: Date,
    vulnerabilities: {
      critical: Number,
      high: Number,
      medium: Number,
      low: Number
    },
    sslCertExpiry: Date,
    firewallStatus: String
  },

  // Backup Status
  backup: {
    lastBackup: Date,
    lastSuccessfulBackup: Date,
    nextScheduledBackup: Date,
    backupSize: Number,
    backupLocation: String,
    status: {
      type: String,
      enum: ['success', 'failed', 'in_progress', 'scheduled'],
      default: 'scheduled'
    }
  },

  // Error Tracking
  errors: [{
    timestamp: Date,
    level: {
      type: String,
      enum: ['critical', 'error', 'warning', 'info']
    },
    message: String,
    stack: String,
    service: String,
    userId: mongoose.Schema.Types.ObjectId
  }],

  // Performance Alerts
  alerts: [{
    type: {
      type: String,
      enum: ['cpu', 'memory', 'disk', 'database', 'security', 'service', 'custom']
    },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low']
    },
    message: String,
    threshold: Number,
    currentValue: Number,
    timestamp: Date,
    resolved: Boolean,
    resolvedAt: Date
  }],

  // Usage Statistics
  usage: {
    totalUsers: Number,
    activeUsers: {
      daily: Number,
      weekly: Number,
      monthly: Number
    },
    totalStudents: Number,
    totalTeachers: Number,
    totalClasses: Number,
    storageUsed: Number,
    apiCalls: {
      today: Number,
      thisWeek: Number,
      thisMonth: Number
    },
    peakConcurrentUsers: Number,
    avgSessionDuration: Number
  },

  // Branch-specific metrics
  branchMetrics: [{
    branchId: mongoose.Schema.Types.ObjectId,
    branchName: String,
    activeUsers: Number,
    totalStudents: Number,
    totalTeachers: Number,
    status: String,
    lastSync: Date
  }],

  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Indexes for performance
systemHealthSchema.index({ organizationId: 1, timestamp: -1 });
systemHealthSchema.index({ 'application.status': 1, timestamp: -1 });
systemHealthSchema.index({ 'alerts.resolved': 1, 'alerts.severity': 1 });

// Static method to get latest health status
systemHealthSchema.statics.getLatestHealth = async function(organizationId) {
  return this.findOne({ organizationId })
    .sort({ timestamp: -1 })
    .lean();
};

// Static method to calculate overall health score
systemHealthSchema.statics.calculateHealthScore = function(health) {
  let score = 100;

  // Deduct points based on various metrics
  if (health.metrics.cpu.percentage > 80) score -= 10;
  if (health.metrics.cpu.percentage > 90) score -= 10;
  if (health.metrics.memory.percentage > 80) score -= 10;
  if (health.metrics.memory.percentage > 90) score -= 10;
  if (health.metrics.disk.percentage > 80) score -= 15;
  if (health.metrics.disk.percentage > 90) score -= 15;

  if (health.database.status !== 'connected') score -= 30;
  if (health.application.status === 'degraded') score -= 20;
  if (health.application.status === 'critical') score -= 40;
  if (health.application.errorRate > 0.05) score -= 15;

  // Consider unresolved alerts
  const unresolvedCritical = health.alerts.filter(a => !a.resolved && a.severity === 'critical').length;
  const unresolvedHigh = health.alerts.filter(a => !a.resolved && a.severity === 'high').length;
  score -= unresolvedCritical * 20;
  score -= unresolvedHigh * 10;

  return Math.max(0, Math.min(100, score));
};

// Instance method to check if system needs attention
systemHealthSchema.methods.needsAttention = function() {
  return this.application.status !== 'healthy' ||
         this.database.status !== 'connected' ||
         this.alerts.some(a => !a.resolved && ['critical', 'high'].includes(a.severity)) ||
         this.metrics.cpu.percentage > 90 ||
         this.metrics.memory.percentage > 90 ||
         this.metrics.disk.percentage > 90;
};

const SystemHealth = mongoose.model('SystemHealth', systemHealthSchema);

module.exports = SystemHealth;