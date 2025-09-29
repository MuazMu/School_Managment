const mongoose = require('mongoose');

const bulkImportJobSchema = new mongoose.Schema({
  jobId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  organizationId: {
    type: String,
    required: true,
    index: true
  },
  branchId: {
    type: String,
    required: true,
    index: true
  },
  jobDetails: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: String,
    type: {
      type: String,
      enum: ['student-fees', 'payments', 'fee-structures', 'fee-categories', 'student-data', 'discount-assignments'],
      required: true,
      index: true
    },
    subType: String, // e.g., 'academic-year-fees', 'monthly-payments', etc.
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    }
  },
  fileInfo: {
    originalFilename: {
      type: String,
      required: true
    },
    filename: String,
    filePath: String,
    fileSize: {
      type: Number,
      required: true
    },
    mimeType: String,
    encoding: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    checksumMD5: String,
    checksumSHA1: String
  },
  configuration: {
    headers: {
      hasHeader: {
        type: Boolean,
        default: true
      },
      headerRow: {
        type: Number,
        default: 1
      },
      dataStartRow: {
        type: Number,
        default: 2
      }
    },
    columnMapping: [{
      sourceColumn: String, // Column name or index in source file
      targetField: String, // Target field in database
      dataType: {
        type: String,
        enum: ['string', 'number', 'date', 'boolean', 'objectid', 'email', 'phone'],
        default: 'string'
      },
      required: {
        type: Boolean,
        default: false
      },
      validation: {
        pattern: String, // Regex pattern for validation
        minLength: Number,
        maxLength: Number,
        minValue: Number,
        maxValue: Number,
        allowedValues: [String]
      },
      transformation: {
        type: String,
        enum: ['none', 'uppercase', 'lowercase', 'trim', 'phone-format', 'date-format'],
        default: 'trim'
      },
      defaultValue: mongoose.Schema.Types.Mixed
    }],
    importRules: {
      duplicateHandling: {
        type: String,
        enum: ['skip', 'update', 'replace', 'create-new'],
        default: 'skip'
      },
      duplicateCheckFields: [String],
      batchSize: {
        type: Number,
        default: 100,
        min: 1,
        max: 1000
      },
      continueOnError: {
        type: Boolean,
        default: true
      },
      maxErrors: {
        type: Number,
        default: 100
      },
      autoCorrect: {
        type: Boolean,
        default: false
      }
    },
    businessRules: {
      academicYear: String,
      defaultValues: mongoose.Schema.Types.Mixed,
      customValidations: [String],
      postProcessingRules: [String]
    }
  },
  execution: {
    status: {
      type: String,
      enum: ['queued', 'processing', 'completed', 'failed', 'cancelled', 'paused'],
      default: 'queued',
      index: true
    },
    startedAt: Date,
    completedAt: Date,
    pausedAt: Date,
    resumedAt: Date,
    cancelledAt: Date,
    estimatedDuration: Number, // in seconds
    actualDuration: Number, // in seconds
    progressPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  },
  statistics: {
    totalRows: {
      type: Number,
      default: 0
    },
    processedRows: {
      type: Number,
      default: 0
    },
    successfulRows: {
      type: Number,
      default: 0
    },
    skippedRows: {
      type: Number,
      default: 0
    },
    errorRows: {
      type: Number,
      default: 0
    },
    duplicateRows: {
      type: Number,
      default: 0
    },
    createdRecords: {
      type: Number,
      default: 0
    },
    updatedRecords: {
      type: Number,
      default: 0
    },
    deletedRecords: {
      type: Number,
      default: 0
    }
  },
  results: {
    successfulRecords: [{
      rowNumber: Number,
      recordId: mongoose.Schema.Types.Mixed,
      action: {
        type: String,
        enum: ['created', 'updated', 'skipped']
      },
      data: mongoose.Schema.Types.Mixed,
      message: String
    }],
    errors: [{
      rowNumber: Number,
      errorType: {
        type: String,
        enum: ['validation', 'duplicate', 'business-rule', 'system', 'data-format']
      },
      errorCode: String,
      errorMessage: String,
      fieldName: String,
      fieldValue: mongoose.Schema.Types.Mixed,
      originalData: mongoose.Schema.Types.Mixed,
      suggestion: String,
      severity: {
        type: String,
        enum: ['error', 'warning', 'info'],
        default: 'error'
      },
      isAutoFixable: {
        type: Boolean,
        default: false
      }
    }],
    warnings: [{
      rowNumber: Number,
      warningType: String,
      warningMessage: String,
      fieldName: String,
      fieldValue: mongoose.Schema.Types.Mixed
    }],
    duplicates: [{
      rowNumber: Number,
      duplicateFields: [String],
      existingRecordId: mongoose.Schema.Types.Mixed,
      action: String,
      data: mongoose.Schema.Types.Mixed
    }]
  },
  reports: {
    summaryReport: {
      generated: {
        type: Boolean,
        default: false
      },
      filePath: String,
      generatedAt: Date
    },
    errorReport: {
      generated: {
        type: Boolean,
        default: false
      },
      filePath: String,
      generatedAt: Date
    },
    successReport: {
      generated: {
        type: Boolean,
        default: false
      },
      filePath: String,
      generatedAt: Date
    },
    reconciliationReport: {
      generated: {
        type: Boolean,
        default: false
      },
      filePath: String,
      generatedAt: Date
    }
  },
  rollback: {
    isRollbackable: {
      type: Boolean,
      default: true
    },
    rollbackData: [{
      recordId: mongoose.Schema.Types.Mixed,
      originalData: mongoose.Schema.Types.Mixed,
      action: String,
      rollbackAction: String
    }],
    rollbackStatus: {
      type: String,
      enum: ['none', 'partial', 'complete', 'failed']
    },
    rollbackInitiatedAt: Date,
    rollbackCompletedAt: Date,
    rollbackInitiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  notifications: {
    onStart: {
      enabled: {
        type: Boolean,
        default: true
      },
      sent: {
        type: Boolean,
        default: false
      },
      sentAt: Date
    },
    onCompletion: {
      enabled: {
        type: Boolean,
        default: true
      },
      sent: {
        type: Boolean,
        default: false
      },
      sentAt: Date
    },
    onError: {
      enabled: {
        type: Boolean,
        default: true
      },
      sent: {
        type: Boolean,
        default: false
      },
      sentAt: Date
    },
    recipients: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      email: String,
      phone: String,
      notificationMethod: {
        type: String,
        enum: ['email', 'sms', 'both'],
        default: 'email'
      }
    }]
  },
  audit: {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: Date,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    ipAddress: String,
    userAgent: String,
    sessionId: String
  },
  metadata: {
    tags: [String],
    category: String,
    customFields: mongoose.Schema.Types.Mixed,
    externalReference: String,
    sourceSystem: String,
    batchReference: String
  },
  dependencies: {
    dependsOn: [{
      jobId: String,
      jobType: String,
      status: String
    }],
    dependents: [{
      jobId: String,
      jobType: String
    }]
  },
  scheduledExecution: {
    isScheduled: {
      type: Boolean,
      default: false
    },
    scheduledFor: Date,
    cronExpression: String,
    isRecurring: {
      type: Boolean,
      default: false
    },
    nextRun: Date,
    lastRun: Date,
    maxRuns: Number,
    runCount: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for performance
bulkImportJobSchema.index({ organizationId: 1, branchId: 1, createdAt: -1 });
bulkImportJobSchema.index({ organizationId: 1, 'execution.status': 1, createdAt: -1 });
bulkImportJobSchema.index({ 'jobDetails.type': 1, 'execution.status': 1 });
bulkImportJobSchema.index({ 'audit.uploadedBy': 1, createdAt: -1 });
bulkImportJobSchema.index({ 'scheduledExecution.scheduledFor': 1, 'scheduledExecution.isScheduled': 1 });

// Virtual properties
bulkImportJobSchema.virtual('successRate').get(function() {
  if (this.statistics.totalRows === 0) return 0;
  return Math.round((this.statistics.successfulRows / this.statistics.totalRows) * 100 * 100) / 100;
});

bulkImportJobSchema.virtual('errorRate').get(function() {
  if (this.statistics.totalRows === 0) return 0;
  return Math.round((this.statistics.errorRows / this.statistics.totalRows) * 100 * 100) / 100;
});

bulkImportJobSchema.virtual('isCompleted').get(function() {
  return ['completed', 'failed', 'cancelled'].includes(this.execution.status);
});

bulkImportJobSchema.virtual('isRunning').get(function() {
  return ['queued', 'processing'].includes(this.execution.status);
});

bulkImportJobSchema.virtual('canRollback').get(function() {
  return this.rollback.isRollbackable &&
         this.execution.status === 'completed' &&
         this.statistics.createdRecords + this.statistics.updatedRecords > 0;
});

// Pre-save middleware
bulkImportJobSchema.pre('save', function(next) {
  // Generate jobId for new documents
  if (this.isNew && !this.jobId) {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.jobId = `${this.organizationId}-${this.branchId}-BULK-${timestamp}-${random}`;
  }

  // Update progress percentage
  if (this.statistics.totalRows > 0) {
    this.execution.progressPercentage = Math.round(
      (this.statistics.processedRows / this.statistics.totalRows) * 100 * 100
    ) / 100;
  }

  // Calculate actual duration if completed
  if (this.execution.completedAt && this.execution.startedAt) {
    this.execution.actualDuration = Math.round(
      (this.execution.completedAt - this.execution.startedAt) / 1000
    );
  }

  // Auto-complete job when all rows are processed
  if (this.statistics.totalRows > 0 &&
      this.statistics.processedRows >= this.statistics.totalRows &&
      this.execution.status === 'processing') {
    this.execution.status = this.statistics.errorRows > 0 &&
                            this.statistics.successfulRows === 0 ? 'failed' : 'completed';
    this.execution.completedAt = new Date();
  }

  next();
});

// Instance methods
bulkImportJobSchema.methods.start = function(processedBy) {
  if (this.execution.status !== 'queued') {
    throw new Error('Job can only be started from queued status');
  }

  this.execution.status = 'processing';
  this.execution.startedAt = new Date();
  this.audit.processedBy = processedBy;

  return this.save();
};

bulkImportJobSchema.methods.pause = function(pausedBy) {
  if (this.execution.status !== 'processing') {
    throw new Error('Only running jobs can be paused');
  }

  this.execution.status = 'paused';
  this.execution.pausedAt = new Date();
  this.audit.processedBy = pausedBy;

  return this.save();
};

bulkImportJobSchema.methods.resume = function(resumedBy) {
  if (this.execution.status !== 'paused') {
    throw new Error('Only paused jobs can be resumed');
  }

  this.execution.status = 'processing';
  this.execution.resumedAt = new Date();
  this.audit.processedBy = resumedBy;

  return this.save();
};

bulkImportJobSchema.methods.cancel = function(cancelledBy, reason) {
  if (!['queued', 'processing', 'paused'].includes(this.execution.status)) {
    throw new Error('Only queued, processing, or paused jobs can be cancelled');
  }

  this.execution.status = 'cancelled';
  this.execution.cancelledAt = new Date();
  this.audit.cancelledBy = cancelledBy;

  if (reason) {
    this.metadata.cancellationReason = reason;
  }

  return this.save();
};

bulkImportJobSchema.methods.complete = function(finalStats) {
  if (this.execution.status !== 'processing') {
    throw new Error('Only processing jobs can be completed');
  }

  this.execution.status = finalStats.errorRows > 0 && finalStats.successfulRows === 0 ? 'failed' : 'completed';
  this.execution.completedAt = new Date();

  // Update final statistics
  Object.assign(this.statistics, finalStats);

  return this.save();
};

bulkImportJobSchema.methods.addError = function(rowNumber, errorType, errorMessage, fieldName, fieldValue, originalData, suggestion) {
  this.results.errors.push({
    rowNumber,
    errorType,
    errorMessage,
    fieldName,
    fieldValue,
    originalData,
    suggestion,
    severity: 'error'
  });

  this.statistics.errorRows += 1;
  return this.save();
};

bulkImportJobSchema.methods.addSuccess = function(rowNumber, recordId, action, data, message) {
  this.results.successfulRecords.push({
    rowNumber,
    recordId,
    action,
    data,
    message
  });

  this.statistics.successfulRows += 1;

  if (action === 'created') {
    this.statistics.createdRecords += 1;
  } else if (action === 'updated') {
    this.statistics.updatedRecords += 1;
  } else if (action === 'skipped') {
    this.statistics.skippedRows += 1;
  }

  return this.save();
};

bulkImportJobSchema.methods.addWarning = function(rowNumber, warningType, warningMessage, fieldName, fieldValue) {
  this.results.warnings.push({
    rowNumber,
    warningType,
    warningMessage,
    fieldName,
    fieldValue
  });

  return this.save();
};

bulkImportJobSchema.methods.updateProgress = function(processedRows) {
  this.statistics.processedRows = processedRows;

  if (this.statistics.totalRows > 0) {
    this.execution.progressPercentage = Math.round(
      (processedRows / this.statistics.totalRows) * 100 * 100
    ) / 100;
  }

  return this.save();
};

bulkImportJobSchema.methods.initiateRollback = function(rollbackBy) {
  if (!this.canRollback) {
    throw new Error('Job cannot be rolled back');
  }

  this.rollback.rollbackStatus = 'partial';
  this.rollback.rollbackInitiatedAt = new Date();
  this.rollback.rollbackInitiatedBy = rollbackBy;

  return this.save();
};

bulkImportJobSchema.methods.completeRollback = function() {
  this.rollback.rollbackStatus = 'complete';
  this.rollback.rollbackCompletedAt = new Date();

  return this.save();
};

bulkImportJobSchema.methods.generateSummaryReport = function() {
  const summary = {
    jobId: this.jobId,
    jobName: this.jobDetails.name,
    jobType: this.jobDetails.type,
    status: this.execution.status,
    duration: this.execution.actualDuration,
    statistics: this.statistics,
    successRate: this.successRate,
    errorRate: this.errorRate,
    totalErrors: this.results.errors.length,
    totalWarnings: this.results.warnings.length,
    createdAt: this.createdAt,
    completedAt: this.execution.completedAt
  };

  return summary;
};

// Static methods
bulkImportJobSchema.statics.findByOrganization = function(organizationId, filters = {}) {
  return this.find({
    organizationId,
    ...filters
  }).populate('audit.uploadedBy audit.processedBy audit.approvedBy')
    .sort({ createdAt: -1 });
};

bulkImportJobSchema.statics.findActive = function(organizationId, branchId) {
  return this.find({
    organizationId,
    branchId,
    'execution.status': { $in: ['queued', 'processing'] }
  }).sort({ createdAt: 1 });
};

bulkImportJobSchema.statics.findCompleted = function(organizationId, startDate, endDate, filters = {}) {
  const query = {
    organizationId,
    'execution.status': { $in: ['completed', 'failed'] },
    ...filters
  };

  if (startDate || endDate) {
    query['execution.completedAt'] = {};
    if (startDate) query['execution.completedAt'].$gte = startDate;
    if (endDate) query['execution.completedAt'].$lte = endDate;
  }

  return this.find(query)
    .populate('audit.uploadedBy')
    .sort({ 'execution.completedAt': -1 });
};

bulkImportJobSchema.statics.findPendingApproval = function(organizationId, branchId) {
  return this.find({
    organizationId,
    branchId,
    'execution.status': 'queued',
    'audit.approvedBy': { $exists: false }
  }).populate('audit.uploadedBy')
    .sort({ createdAt: 1 });
};

bulkImportJobSchema.statics.getStatistics = async function(organizationId, branchId, period = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - period);

  const stats = await this.aggregate([
    {
      $match: {
        organizationId,
        branchId,
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$jobDetails.type',
        totalJobs: { $sum: 1 },
        completedJobs: {
          $sum: { $cond: [{ $eq: ['$execution.status', 'completed'] }, 1, 0] }
        },
        failedJobs: {
          $sum: { $cond: [{ $eq: ['$execution.status', 'failed'] }, 1, 0] }
        },
        totalRecordsProcessed: { $sum: '$statistics.processedRows' },
        totalRecordsCreated: { $sum: '$statistics.createdRecords' },
        totalRecordsUpdated: { $sum: '$statistics.updatedRecords' },
        totalErrors: { $sum: '$statistics.errorRows' },
        avgProcessingTime: { $avg: '$execution.actualDuration' }
      }
    }
  ]);

  return stats;
};

bulkImportJobSchema.statics.findScheduledJobs = function(uptoDate = new Date()) {
  return this.find({
    'scheduledExecution.isScheduled': true,
    'scheduledExecution.scheduledFor': { $lte: uptoDate },
    'execution.status': 'queued'
  }).sort({ 'scheduledExecution.scheduledFor': 1 });
};

module.exports = mongoose.model('BulkImportJob', bulkImportJobSchema);