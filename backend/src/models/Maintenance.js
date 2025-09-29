const mongoose = require('mongoose');

const maintenanceSchema = new mongoose.Schema({
  // Organization and Branch Information
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true,
    index: true
  },

  // Maintenance Identification
  maintenanceId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },

  // Asset Reference
  asset: {
    assetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      required: true,
      index: true
    },
    assetName: {
      type: String,
      required: true
    },
    assetCode: {
      type: String,
      required: true
    },
    assetCategory: {
      type: String,
      required: true
    },
    serialNumber: String,
    model: String,
    manufacturer: String
  },

  // Maintenance Type and Priority
  maintenanceType: {
    type: String,
    required: true,
    enum: [
      'preventive',
      'corrective',
      'predictive',
      'emergency',
      'routine',
      'calibration',
      'inspection',
      'upgrade',
      'replacement'
    ],
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent', 'critical'],
    default: 'medium',
    index: true
  },
  category: {
    type: String,
    enum: [
      'electrical',
      'mechanical',
      'software',
      'hardware',
      'plumbing',
      'hvac',
      'general',
      'safety',
      'cleaning',
      'other'
    ],
    default: 'general'
  },

  // Schedule Information
  schedule: {
    scheduledDate: {
      type: Date,
      required: true,
      index: true
    },
    scheduledStartTime: Date,
    scheduledEndTime: Date,
    estimatedDuration: {
      value: Number,
      unit: {
        type: String,
        enum: ['minutes', 'hours', 'days'],
        default: 'hours'
      }
    },
    frequency: {
      type: String,
      enum: ['once', 'daily', 'weekly', 'monthly', 'quarterly', 'semi-annually', 'annually', 'custom'],
      default: 'once'
    },
    recurrence: {
      interval: Number,
      unit: {
        type: String,
        enum: ['days', 'weeks', 'months', 'years']
      },
      endDate: Date,
      occurrences: Number
    },
    nextScheduledDate: Date
  },

  // Execution Details
  execution: {
    startDate: Date,
    completedDate: Date,
    actualDuration: {
      value: Number,
      unit: {
        type: String,
        enum: ['minutes', 'hours', 'days'],
        default: 'hours'
      }
    },
    downtime: {
      value: Number,
      unit: {
        type: String,
        enum: ['minutes', 'hours', 'days'],
        default: 'hours'
      }
    }
  },

  // Status and Progress
  status: {
    type: String,
    enum: [
      'scheduled',
      'pending',
      'in_progress',
      'on_hold',
      'completed',
      'cancelled',
      'overdue',
      'rescheduled'
    ],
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
    checkpoints: [{
      name: String,
      completed: Boolean,
      completedAt: Date,
      completedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      notes: String
    }]
  },

  // Technician Information
  technician: {
    primary: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    team: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    external: {
      company: String,
      contactPerson: String,
      phone: String,
      email: String,
      serviceContract: String
    }
  },

  // Cost Information
  cost: {
    estimated: {
      labor: {
        type: Number,
        min: 0,
        default: 0
      },
      parts: {
        type: Number,
        min: 0,
        default: 0
      },
      other: {
        type: Number,
        min: 0,
        default: 0
      },
      total: {
        type: Number,
        min: 0,
        default: 0
      }
    },
    actual: {
      labor: {
        type: Number,
        min: 0,
        default: 0
      },
      parts: {
        type: Number,
        min: 0,
        default: 0
      },
      other: {
        type: Number,
        min: 0,
        default: 0
      },
      total: {
        type: Number,
        min: 0,
        default: 0
      }
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },

  // Parts and Supplies Used
  partsUsed: [{
    partId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supply'
    },
    name: String,
    partNumber: String,
    quantity: Number,
    unit: String,
    unitCost: Number,
    totalCost: Number,
    supplier: String,
    warranty: {
      duration: Number,
      unit: String,
      expiryDate: Date
    }
  }],

  // Work Performed
  workPerformed: {
    tasks: [{
      description: String,
      completed: Boolean,
      performedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      timeSpent: Number,
      notes: String
    }],
    findings: String,
    recommendations: String,
    followUpRequired: Boolean,
    followUpNotes: String
  },

  // Issues and Resolution
  issues: [{
    description: String,
    severity: {
      type: String,
      enum: ['minor', 'major', 'critical']
    },
    discoveredAt: Date,
    resolvedAt: Date,
    resolution: String,
    preventiveMeasures: String
  }],

  // Documentation
  documentation: {
    workOrder: {
      number: String,
      issuedAt: Date,
      issuedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    },
    serviceReport: {
      number: String,
      generatedAt: Date,
      approvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      approvedAt: Date
    },
    attachments: [{
      name: String,
      type: String,
      url: String,
      uploadedAt: Date,
      uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    }],
    images: {
      before: [{
        url: String,
        caption: String,
        takenAt: Date
      }],
      during: [{
        url: String,
        caption: String,
        takenAt: Date
      }],
      after: [{
        url: String,
        caption: String,
        takenAt: Date
      }]
    }
  },

  // Compliance and Certification
  compliance: {
    requiresCertification: {
      type: Boolean,
      default: false
    },
    certificationDetails: {
      certifyingBody: String,
      certificateNumber: String,
      issuedDate: Date,
      expiryDate: Date,
      standards: [String]
    },
    safetyCompliance: {
      checklistCompleted: Boolean,
      hazardsIdentified: [String],
      safetyMeasuresTaken: [String],
      incidents: [{
        date: Date,
        description: String,
        severity: String,
        actionTaken: String
      }]
    }
  },

  // Performance Metrics
  metrics: {
    meanTimeBetweenFailures: Number,
    meanTimeToRepair: Number,
    availability: Number,
    reliability: Number,
    overallEquipmentEffectiveness: Number
  },

  // Approval Workflow
  approval: {
    required: {
      type: Boolean,
      default: false
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    requestedAt: Date,
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: Date,
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rejectedAt: Date,
    rejectionReason: String,
    comments: String
  },

  // Notifications
  notifications: {
    remindersSent: [{
      sentAt: Date,
      sentTo: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }],
      method: {
        type: String,
        enum: ['email', 'sms', 'push', 'in-app']
      }
    }],
    escalations: [{
      level: Number,
      escalatedAt: Date,
      escalatedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      reason: String
    }]
  },

  // Notes and Comments
  notes: String,
  internalNotes: String,

  // Custom Fields
  customFields: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },

  // Audit Trail
  audit: {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },

  // Metadata
  metadata: {
    tags: [String],
    isDeleted: {
      type: Boolean,
      default: false
    },
    deletedAt: Date,
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
maintenanceSchema.index({ organizationId: 1, branchId: 1, status: 1 });
maintenanceSchema.index({ organizationId: 1, 'asset.assetId': 1 });
maintenanceSchema.index({ organizationId: 1, 'schedule.scheduledDate': 1 });
maintenanceSchema.index({ organizationId: 1, maintenanceType: 1, status: 1 });
maintenanceSchema.index({ 'technician.primary': 1, status: 1 });
maintenanceSchema.index({ 'metadata.isDeleted': 1 });

// Virtual for total estimated cost
maintenanceSchema.virtual('cost.estimated.calculated').get(function() {
  return (this.cost.estimated.labor || 0) +
         (this.cost.estimated.parts || 0) +
         (this.cost.estimated.other || 0);
});

// Virtual for total actual cost
maintenanceSchema.virtual('cost.actual.calculated').get(function() {
  return (this.cost.actual.labor || 0) +
         (this.cost.actual.parts || 0) +
         (this.cost.actual.other || 0);
});

// Virtual for cost variance
maintenanceSchema.virtual('cost.variance').get(function() {
  const estimated = this.cost.estimated.total || 0;
  const actual = this.cost.actual.total || 0;
  return actual - estimated;
});

// Virtual for is overdue
maintenanceSchema.virtual('isOverdue').get(function() {
  if (this.status === 'completed' || this.status === 'cancelled') return false;
  return this.schedule.scheduledDate < new Date();
});

// Pre-save middleware
maintenanceSchema.pre('save', async function(next) {
  // Generate maintenance ID if not exists
  if (!this.maintenanceId) {
    const prefix = 'MNT';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.maintenanceId = `${prefix}-${timestamp}-${random}`;
  }

  // Calculate total costs
  this.cost.estimated.total = (this.cost.estimated.labor || 0) +
                              (this.cost.estimated.parts || 0) +
                              (this.cost.estimated.other || 0);

  this.cost.actual.total = (this.cost.actual.labor || 0) +
                          (this.cost.actual.parts || 0) +
                          (this.cost.actual.other || 0);

  // Update status based on dates
  if (this.status === 'scheduled' && this.schedule.scheduledDate < new Date()) {
    this.status = 'overdue';
  }

  // Calculate next scheduled date for recurring maintenance
  if (this.schedule.frequency !== 'once' && this.status === 'completed') {
    this.calculateNextScheduledDate();
  }

  // Calculate progress percentage based on checkpoints
  if (this.progress.checkpoints && this.progress.checkpoints.length > 0) {
    const completed = this.progress.checkpoints.filter(cp => cp.completed).length;
    this.progress.percentage = Math.round((completed / this.progress.checkpoints.length) * 100);
  }

  next();
});

// Method to calculate next scheduled date
maintenanceSchema.methods.calculateNextScheduledDate = function() {
  if (!this.schedule.recurrence) return;

  const lastDate = this.execution.completedDate || this.schedule.scheduledDate;
  const interval = this.schedule.recurrence.interval;
  const unit = this.schedule.recurrence.unit;

  const nextDate = new Date(lastDate);

  switch(unit) {
    case 'days':
      nextDate.setDate(nextDate.getDate() + interval);
      break;
    case 'weeks':
      nextDate.setDate(nextDate.getDate() + (interval * 7));
      break;
    case 'months':
      nextDate.setMonth(nextDate.getMonth() + interval);
      break;
    case 'years':
      nextDate.setFullYear(nextDate.getFullYear() + interval);
      break;
  }

  // Check if within recurrence limits
  if (this.schedule.recurrence.endDate && nextDate > this.schedule.recurrence.endDate) {
    return null;
  }

  this.schedule.nextScheduledDate = nextDate;
  return nextDate;
};

// Method to start maintenance
maintenanceSchema.methods.startMaintenance = function(userId) {
  this.status = 'in_progress';
  this.execution.startDate = new Date();
  this.audit.lastModifiedBy = userId;
  return this.save();
};

// Method to complete maintenance
maintenanceSchema.methods.completeMaintenance = function(userId, details = {}) {
  this.status = 'completed';
  this.execution.completedDate = new Date();
  this.progress.percentage = 100;

  if (details.actualDuration) {
    this.execution.actualDuration = details.actualDuration;
  }

  if (details.findings) {
    this.workPerformed.findings = details.findings;
  }

  if (details.recommendations) {
    this.workPerformed.recommendations = details.recommendations;
  }

  this.audit.lastModifiedBy = userId;

  // Calculate next scheduled date for recurring maintenance
  if (this.schedule.frequency !== 'once') {
    this.calculateNextScheduledDate();
  }

  return this.save();
};

// Method to add issue
maintenanceSchema.methods.addIssue = function(issue) {
  this.issues.push({
    ...issue,
    discoveredAt: new Date()
  });
  return this.save();
};

// Method to resolve issue
maintenanceSchema.methods.resolveIssue = function(issueIndex, resolution) {
  if (this.issues[issueIndex]) {
    this.issues[issueIndex].resolvedAt = new Date();
    this.issues[issueIndex].resolution = resolution;
  }
  return this.save();
};

// Method to update progress
maintenanceSchema.methods.updateProgress = function(checkpointName, userId) {
  const checkpoint = this.progress.checkpoints.find(cp => cp.name === checkpointName);
  if (checkpoint) {
    checkpoint.completed = true;
    checkpoint.completedAt = new Date();
    checkpoint.completedBy = userId;
  }

  // Recalculate progress percentage
  const completed = this.progress.checkpoints.filter(cp => cp.completed).length;
  this.progress.percentage = Math.round((completed / this.progress.checkpoints.length) * 100);

  return this.save();
};

// Static method to find overdue maintenance
maintenanceSchema.statics.findOverdue = function(organizationId, branchId) {
  return this.find({
    organizationId,
    branchId,
    'metadata.isDeleted': false,
    status: { $in: ['scheduled', 'pending', 'overdue'] },
    'schedule.scheduledDate': { $lt: new Date() }
  });
};

// Static method to find upcoming maintenance
maintenanceSchema.statics.findUpcoming = function(organizationId, branchId, days = 7) {
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);

  return this.find({
    organizationId,
    branchId,
    'metadata.isDeleted': false,
    status: { $in: ['scheduled', 'pending'] },
    'schedule.scheduledDate': {
      $gte: startDate,
      $lte: endDate
    }
  });
};

// Static method to get maintenance statistics
maintenanceSchema.statics.getStatistics = async function(organizationId, branchId, startDate, endDate) {
  const pipeline = [
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        branchId: mongoose.Types.ObjectId(branchId),
        'metadata.isDeleted': false,
        'schedule.scheduledDate': {
          $gte: startDate,
          $lte: endDate
        }
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalCost: { $sum: '$cost.actual.total' }
      }
    },
    {
      $project: {
        status: '$_id',
        count: 1,
        totalCost: 1,
        _id: 0
      }
    }
  ];

  return this.aggregate(pipeline);
};

const Maintenance = mongoose.model('Maintenance', maintenanceSchema);

module.exports = Maintenance;