const mongoose = require('mongoose');

const paymentDetailSchema = new mongoose.Schema({
  detailId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  paymentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment',
    required: true,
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
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
    index: true
  },
  studentFeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudentFee',
    required: true,
    index: true
  },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FeeCategory',
    required: true,
    index: true
  },
  academicYear: {
    type: String,
    required: true,
    index: true
  },
  feeDetails: {
    categoryName: {
      type: String,
      required: true
    },
    categoryCode: String,
    originalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    dueDate: Date,
    installmentNumber: Number,
    frequency: {
      type: String,
      enum: ['monthly', 'quarterly', 'half-yearly', 'annually', 'one-time'],
      default: 'one-time'
    }
  },
  amounts: {
    paidAmount: {
      type: Number,
      required: true,
      min: 0
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    discountPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    scholarshipAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    lateFeeAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    finalAmount: {
      type: Number,
      required: true,
      min: 0
    }
  },
  discountDetails: {
    type: {
      type: String,
      enum: ['percentage', 'fixed', 'scholarship', 'early-payment', 'sibling', 'bulk', 'other']
    },
    reason: String,
    referenceId: String,
    appliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    appliedAt: Date,
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvalDate: Date,
    validFrom: Date,
    validUntil: Date
  },
  scholarshipDetails: {
    scholarshipId: String,
    scholarshipName: String,
    sponsorName: String,
    percentage: Number,
    maxAmount: Number,
    criteria: String,
    appliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    appliedAt: Date,
    validUntil: Date
  },
  allocation: {
    allocationMethod: {
      type: String,
      enum: ['full-payment', 'partial-payment', 'installment', 'advance'],
      default: 'full-payment'
    },
    allocationDate: {
      type: Date,
      default: Date.now
    },
    allocationOrder: {
      type: Number,
      default: 1
    },
    remainingBalance: {
      type: Number,
      default: 0,
      min: 0
    },
    isFullyPaid: {
      type: Boolean,
      default: false
    }
  },
  reconciliation: {
    isReconciled: {
      type: Boolean,
      default: false
    },
    reconciledAt: Date,
    reconciledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reconciliationReference: String,
    adjustmentAmount: {
      type: Number,
      default: 0
    },
    adjustmentReason: String
  },
  taxDetails: {
    isTaxable: {
      type: Boolean,
      default: false
    },
    taxPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    taxAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    taxCategory: String,
    taxExemptionReason: String,
    hsnCode: String,
    sacCode: String
  },
  refund: {
    isRefunded: {
      type: Boolean,
      default: false
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    refundDate: Date,
    refundMethod: String,
    refundReference: String,
    refundReason: String,
    refundedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  status: {
    type: String,
    enum: ['active', 'cancelled', 'refunded', 'adjusted', 'transferred'],
    default: 'active',
    index: true
  },
  transferDetails: {
    transferredTo: {
      categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FeeCategory'
      },
      studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student'
      }
    },
    transferredAt: Date,
    transferredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    transferReason: String,
    transferAmount: {
      type: Number,
      min: 0
    }
  },
  notes: [{
    note: {
      type: String,
      required: true
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    addedAt: {
      type: Date,
      default: Date.now
    },
    isPrivate: {
      type: Boolean,
      default: false
    },
    category: {
      type: String,
      enum: ['general', 'discount', 'scholarship', 'adjustment', 'refund', 'transfer']
    }
  }],
  attachments: [{
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    type: {
      type: String,
      enum: ['receipt', 'voucher', 'approval', 'scholarship-certificate', 'other']
    }
  }],
  audit: {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    version: {
      type: Number,
      default: 1
    },
    changes: [{
      field: String,
      oldValue: mongoose.Schema.Types.Mixed,
      newValue: mongoose.Schema.Types.Mixed,
      changedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      changedAt: {
        type: Date,
        default: Date.now
      },
      reason: String,
      ipAddress: String
    }]
  },
  metadata: {
    source: {
      type: String,
      enum: ['manual', 'online', 'mobile', 'bulk-import', 'api', 'system'],
      default: 'manual'
    },
    batchId: String,
    importJobId: String,
    externalReference: String,
    tags: [String],
    customFields: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for performance
paymentDetailSchema.index({ paymentId: 1, categoryId: 1 });
paymentDetailSchema.index({ organizationId: 1, branchId: 1, academicYear: 1 });
paymentDetailSchema.index({ studentId: 1, academicYear: 1, status: 1 });
paymentDetailSchema.index({ categoryId: 1, status: 1, 'amounts.paidAmount': 1 });
paymentDetailSchema.index({ organizationId: 1, status: 1, createdAt: -1 });
paymentDetailSchema.index({ 'feeDetails.dueDate': 1, status: 1 });
paymentDetailSchema.index({ 'reconciliation.isReconciled': 1, createdAt: -1 });

// Virtual properties
paymentDetailSchema.virtual('effectiveAmount').get(function() {
  return this.amounts.finalAmount - (this.refund.refundAmount || 0);
});

paymentDetailSchema.virtual('totalDiscountAndScholarship').get(function() {
  return (this.amounts.discountAmount || 0) + (this.amounts.scholarshipAmount || 0);
});

paymentDetailSchema.virtual('isOverdue').get(function() {
  if (!this.feeDetails.dueDate) return false;
  return new Date() > this.feeDetails.dueDate && !this.allocation.isFullyPaid;
});

paymentDetailSchema.virtual('daysPastDue').get(function() {
  if (!this.isOverdue) return 0;
  const now = new Date();
  const dueDate = this.feeDetails.dueDate;
  return Math.floor((now - dueDate) / (1000 * 60 * 60 * 24));
});

// Pre-save middleware
paymentDetailSchema.pre('save', function(next) {
  // Generate detailId for new documents
  if (this.isNew && !this.detailId) {
    this.detailId = `PD-${this.organizationId}-${this.branchId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  }

  // Calculate final amount
  const baseAmount = this.amounts.paidAmount || 0;
  const discountAmount = this.amounts.discountAmount || 0;
  const scholarshipAmount = this.amounts.scholarshipAmount || 0;
  const lateFeeAmount = this.amounts.lateFeeAmount || 0;

  this.amounts.finalAmount = baseAmount - discountAmount - scholarshipAmount + lateFeeAmount;

  // Calculate discount percentage if not provided
  if (this.amounts.discountAmount > 0 && !this.amounts.discountPercentage && this.feeDetails.originalAmount > 0) {
    this.amounts.discountPercentage = Math.round((this.amounts.discountAmount / this.feeDetails.originalAmount) * 100 * 100) / 100;
  }

  // Set allocation status
  this.allocation.isFullyPaid = this.amounts.finalAmount >= this.feeDetails.originalAmount - this.totalDiscountAndScholarship;

  // Calculate remaining balance
  this.allocation.remainingBalance = Math.max(0, this.feeDetails.originalAmount - this.amounts.finalAmount - this.totalDiscountAndScholarship);

  // Calculate tax amount if taxable
  if (this.taxDetails.isTaxable && this.taxDetails.taxPercentage > 0) {
    this.taxDetails.taxAmount = Math.round((this.amounts.finalAmount * this.taxDetails.taxPercentage / 100) * 100) / 100;
  }

  // Update category name from populated data
  if (this.categoryId && this.categoryId.name && !this.feeDetails.categoryName) {
    this.feeDetails.categoryName = this.categoryId.name;
  }

  next();
});

// Instance methods
paymentDetailSchema.methods.applyDiscount = function(discountType, discountValue, reason, appliedBy, approvedBy) {
  this.amounts.discountAmount = discountType === 'percentage'
    ? Math.round((this.feeDetails.originalAmount * discountValue / 100) * 100) / 100
    : discountValue;

  this.amounts.discountPercentage = discountType === 'percentage'
    ? discountValue
    : Math.round((discountValue / this.feeDetails.originalAmount) * 100 * 100) / 100;

  this.discountDetails = {
    type: discountType,
    reason: reason,
    appliedBy: appliedBy,
    appliedAt: new Date(),
    approvedBy: approvedBy,
    approvalDate: new Date()
  };

  this.audit.version += 1;
  this.audit.updatedBy = appliedBy;

  return this.save();
};

paymentDetailSchema.methods.applyScholarship = function(scholarshipData, appliedBy) {
  this.amounts.scholarshipAmount = scholarshipData.amount;

  this.scholarshipDetails = {
    scholarshipId: scholarshipData.scholarshipId,
    scholarshipName: scholarshipData.name,
    sponsorName: scholarshipData.sponsor,
    percentage: scholarshipData.percentage,
    maxAmount: scholarshipData.maxAmount,
    criteria: scholarshipData.criteria,
    appliedBy: appliedBy,
    appliedAt: new Date(),
    validUntil: scholarshipData.validUntil
  };

  this.audit.version += 1;
  this.audit.updatedBy = appliedBy;

  return this.save();
};

paymentDetailSchema.methods.processRefund = function(refundAmount, refundMethod, refundReason, refundedBy, approvedBy) {
  if (refundAmount > this.amounts.finalAmount) {
    throw new Error('Refund amount cannot exceed paid amount');
  }

  this.refund = {
    isRefunded: true,
    refundAmount: refundAmount,
    refundDate: new Date(),
    refundMethod: refundMethod,
    refundReference: `REF-${Date.now()}`,
    refundReason: refundReason,
    refundedBy: refundedBy,
    approvedBy: approvedBy
  };

  if (refundAmount === this.amounts.finalAmount) {
    this.status = 'refunded';
  }

  this.audit.version += 1;
  this.audit.updatedBy = refundedBy;

  return this.save();
};

paymentDetailSchema.methods.transferToCategory = function(newCategoryId, transferAmount, transferReason, transferredBy) {
  if (transferAmount > this.amounts.finalAmount) {
    throw new Error('Transfer amount cannot exceed paid amount');
  }

  this.transferDetails = {
    transferredTo: {
      categoryId: newCategoryId
    },
    transferredAt: new Date(),
    transferredBy: transferredBy,
    transferReason: transferReason,
    transferAmount: transferAmount
  };

  if (transferAmount === this.amounts.finalAmount) {
    this.status = 'transferred';
  }

  this.audit.version += 1;
  this.audit.updatedBy = transferredBy;

  return this.save();
};

paymentDetailSchema.methods.addNote = function(note, addedBy, category = 'general', isPrivate = false) {
  this.notes.push({
    note: note,
    addedBy: addedBy,
    category: category,
    isPrivate: isPrivate
  });

  this.audit.updatedBy = addedBy;
  return this.save();
};

paymentDetailSchema.methods.markReconciled = function(reconciledBy, reconciliationReference, adjustmentAmount = 0, adjustmentReason) {
  this.reconciliation = {
    isReconciled: true,
    reconciledAt: new Date(),
    reconciledBy: reconciledBy,
    reconciliationReference: reconciliationReference,
    adjustmentAmount: adjustmentAmount,
    adjustmentReason: adjustmentReason
  };

  if (adjustmentAmount !== 0) {
    this.amounts.finalAmount += adjustmentAmount;
    this.status = 'adjusted';
  }

  this.audit.version += 1;
  this.audit.updatedBy = reconciledBy;

  return this.save();
};

// Static methods
paymentDetailSchema.statics.findByPayment = function(paymentId, filters = {}) {
  return this.find({
    paymentId,
    status: 'active',
    ...filters
  }).populate('categoryId studentId paymentId');
};

paymentDetailSchema.statics.findByStudent = function(studentId, academicYear, filters = {}) {
  return this.find({
    studentId,
    academicYear,
    status: 'active',
    ...filters
  }).populate('categoryId paymentId studentFeeId')
    .sort({ createdAt: -1 });
};

paymentDetailSchema.statics.findByCategory = function(organizationId, categoryId, startDate, endDate, filters = {}) {
  const query = {
    organizationId,
    categoryId,
    status: 'active',
    ...filters
  };

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = startDate;
    if (endDate) query.createdAt.$lte = endDate;
  }

  return this.find(query)
    .populate('studentId paymentId')
    .sort({ createdAt: -1 });
};

paymentDetailSchema.statics.generateCategoryReport = async function(organizationId, academicYear, filters = {}) {
  const pipeline = [
    {
      $match: {
        organizationId,
        academicYear,
        status: 'active',
        ...filters
      }
    },
    {
      $group: {
        _id: '$categoryId',
        totalCollected: { $sum: '$amounts.finalAmount' },
        totalDiscount: { $sum: '$amounts.discountAmount' },
        totalScholarship: { $sum: '$amounts.scholarshipAmount' },
        totalLateFee: { $sum: '$amounts.lateFeeAmount' },
        totalRefunded: { $sum: '$refund.refundAmount' },
        studentCount: { $addToSet: '$studentId' },
        transactionCount: { $sum: 1 },
        averageAmount: { $avg: '$amounts.finalAmount' }
      }
    },
    {
      $lookup: {
        from: 'feecategories',
        localField: '_id',
        foreignField: '_id',
        as: 'categoryInfo'
      }
    },
    {
      $unwind: '$categoryInfo'
    },
    {
      $project: {
        categoryName: '$categoryInfo.name',
        categoryCode: '$categoryInfo.code',
        totalCollected: 1,
        totalDiscount: 1,
        totalScholarship: 1,
        totalLateFee: 1,
        totalRefunded: 1,
        studentCount: { $size: '$studentCount' },
        transactionCount: 1,
        averageAmount: { $round: ['$averageAmount', 2] },
        netCollected: {
          $subtract: [
            { $add: ['$totalCollected', '$totalLateFee'] },
            { $add: ['$totalDiscount', '$totalScholarship', '$totalRefunded'] }
          ]
        }
      }
    },
    {
      $sort: { totalCollected: -1 }
    }
  ];

  return await this.aggregate(pipeline);
};

paymentDetailSchema.statics.findUnreconciled = function(organizationId, branchId, filters = {}) {
  return this.find({
    organizationId,
    branchId,
    'reconciliation.isReconciled': false,
    status: 'active',
    ...filters
  }).populate('categoryId studentId paymentId')
    .sort({ createdAt: -1 });
};

paymentDetailSchema.statics.findRefundable = function(organizationId, minAmount = 0, filters = {}) {
  return this.find({
    organizationId,
    'refund.isRefunded': false,
    'amounts.finalAmount': { $gte: minAmount },
    status: 'active',
    ...filters
  }).populate('categoryId studentId paymentId')
    .sort({ 'amounts.finalAmount': -1 });
};

module.exports = mongoose.model('PaymentDetail', paymentDetailSchema);