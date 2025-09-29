const mongoose = require('mongoose');

const assignedFeeSchema = new mongoose.Schema({
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FeeCategory',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  dueDate: {
    type: Date,
    required: true,
    index: true
  },
  frequency: {
    type: String,
    enum: ['monthly', 'quarterly', 'half-yearly', 'annually', 'one-time'],
    required: true
  },
  discount: {
    type: {
      type: String,
      enum: ['percentage', 'fixed'],
      default: 'percentage'
    },
    value: {
      type: Number,
      default: 0,
      min: 0
    },
    reason: String,
    appliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    appliedAt: Date
  },
  discountAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  scholarshipAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  scholarshipDetails: {
    name: String,
    percentage: Number,
    appliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    appliedAt: Date,
    validUntil: Date
  },
  finalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  paidAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  balanceAmount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'overdue', 'waived', 'cancelled'],
    default: 'pending',
    index: true
  },
  installments: [{
    installmentNumber: {
      type: Number,
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    dueDate: {
      type: Date,
      required: true
    },
    paidAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    balanceAmount: {
      type: Number,
      required: true,
      min: 0
    },
    status: {
      type: String,
      enum: ['pending', 'partial', 'paid', 'overdue'],
      default: 'pending'
    },
    lateFeeApplied: {
      type: Boolean,
      default: false
    },
    lateFeeAmount: {
      type: Number,
      default: 0,
      min: 0
    }
  }],
  lateFee: {
    applicable: {
      type: Boolean,
      default: true
    },
    amount: {
      type: Number,
      default: 0,
      min: 0
    },
    percentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    gracePeriodsInDays: {
      type: Number,
      default: 7,
      min: 0
    },
    appliedDate: Date,
    appliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  isOptional: {
    type: Boolean,
    default: false
  },
  isWaived: {
    type: Boolean,
    default: false
  },
  waivedDetails: {
    reason: String,
    waivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    waivedAt: Date,
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
});

const studentFeeSchema = new mongoose.Schema({
  studentFeeId: {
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
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
    index: true
  },
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true,
    index: true
  },
  feeStructureId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FeeStructure',
    required: true,
    index: true
  },
  academicYear: {
    type: String,
    required: true,
    index: true
  },
  assignedFees: [assignedFeeSchema],
  totalAmount: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  totalDiscountAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  totalScholarshipAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  totalPaidAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  totalOutstandingAmount: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  totalLateFeeAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  overallStatus: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'overdue', 'waived'],
    default: 'pending',
    index: true
  },
  paymentHistory: [{
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    paymentDate: {
      type: Date,
      required: true
    },
    allocatedFees: [{
      categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FeeCategory'
      },
      amount: {
        type: Number,
        min: 0
      }
    }]
  }],
  communications: [{
    type: {
      type: String,
      enum: ['reminder', 'overdue-notice', 'receipt', 'discount-notification', 'scholarship-notification'],
      required: true
    },
    method: {
      type: String,
      enum: ['email', 'sms', 'notification', 'letter', 'whatsapp'],
      required: true
    },
    recipient: {
      type: String,
      enum: ['student', 'parent', 'guardian'],
      required: true
    },
    sentAt: {
      type: Date,
      default: Date.now
    },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    status: {
      type: String,
      enum: ['sent', 'delivered', 'read', 'failed'],
      default: 'sent'
    },
    message: String,
    templateUsed: String,
    response: String
  }],
  settings: {
    allowPartialPayment: {
      type: Boolean,
      default: true
    },
    autoReminders: {
      enabled: {
        type: Boolean,
        default: true
      },
      daysBefore: {
        type: Number,
        default: 7
      },
      reminderFrequency: {
        type: Number,
        default: 3
      }
    },
    paymentPlan: {
      type: String,
      enum: ['full', 'installment'],
      default: 'full'
    },
    preferredPaymentMethod: {
      type: String,
      enum: ['cash', 'cheque', 'bank_transfer', 'dd', 'online', 'card'],
      default: 'cash'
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
    }
  }],
  assignedAt: {
    type: Date,
    default: Date.now
  },
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for performance
studentFeeSchema.index({ organizationId: 1, branchId: 1, academicYear: 1 });
studentFeeSchema.index({ studentId: 1, academicYear: 1 });
studentFeeSchema.index({ organizationId: 1, overallStatus: 1, 'assignedFees.dueDate': 1 });
studentFeeSchema.index({ classId: 1, overallStatus: 1 });
studentFeeSchema.index({ 'assignedFees.dueDate': 1, overallStatus: 1 });

// Virtual properties
studentFeeSchema.virtual('overdueAmount').get(function() {
  const now = new Date();
  return this.assignedFees
    .filter(fee => fee.dueDate < now && fee.balanceAmount > 0)
    .reduce((sum, fee) => sum + fee.balanceAmount, 0);
});

studentFeeSchema.virtual('upcomingAmount').get(function() {
  const now = new Date();
  const future = new Date(now.getTime() + (30 * 24 * 60 * 60 * 1000)); // Next 30 days

  return this.assignedFees
    .filter(fee => fee.dueDate >= now && fee.dueDate <= future && fee.balanceAmount > 0)
    .reduce((sum, fee) => sum + fee.balanceAmount, 0);
});

studentFeeSchema.virtual('isOverdue').get(function() {
  return this.overdueAmount > 0;
});

// Pre-save middleware for calculations
studentFeeSchema.pre('save', function(next) {
  // Generate studentFeeId for new documents
  if (this.isNew && !this.studentFeeId) {
    this.studentFeeId = `${this.organizationId}-${this.branchId}-SF-${Date.now()}`;
  }

  // Calculate totals
  this.totalAmount = this.assignedFees.reduce((sum, fee) => sum + fee.amount, 0);
  this.totalDiscountAmount = this.assignedFees.reduce((sum, fee) => sum + (fee.discountAmount || 0), 0);
  this.totalScholarshipAmount = this.assignedFees.reduce((sum, fee) => sum + (fee.scholarshipAmount || 0), 0);
  this.totalPaidAmount = this.assignedFees.reduce((sum, fee) => sum + fee.paidAmount, 0);
  this.totalLateFeeAmount = this.assignedFees.reduce((sum, fee) => sum + (fee.lateFee.amount || 0), 0);

  // Calculate final amounts and balance for each fee
  this.assignedFees.forEach(fee => {
    // Calculate discount amount
    if (fee.discount && fee.discount.value > 0) {
      if (fee.discount.type === 'percentage') {
        fee.discountAmount = Math.round((fee.amount * fee.discount.value / 100) * 100) / 100;
      } else {
        fee.discountAmount = fee.discount.value;
      }
    }

    // Calculate final amount
    fee.finalAmount = fee.amount - (fee.discountAmount || 0) - (fee.scholarshipAmount || 0);

    // Add late fee if applicable
    const now = new Date();
    if (fee.lateFee.applicable && fee.dueDate < now && fee.balanceAmount > 0) {
      const daysPastDue = Math.floor((now - fee.dueDate) / (1000 * 60 * 60 * 24));
      if (daysPastDue > fee.lateFee.gracePeriodsInDays) {
        if (fee.lateFee.percentage > 0) {
          fee.lateFee.amount = Math.round((fee.finalAmount * fee.lateFee.percentage / 100) * 100) / 100;
        }
        fee.finalAmount += fee.lateFee.amount;
      }
    }

    // Calculate balance amount
    fee.balanceAmount = Math.max(0, fee.finalAmount - fee.paidAmount);

    // Update fee status
    if (fee.isWaived) {
      fee.status = 'waived';
    } else if (fee.balanceAmount <= 0) {
      fee.status = 'paid';
    } else if (fee.paidAmount > 0) {
      fee.status = 'partial';
    } else if (now > fee.dueDate) {
      fee.status = 'overdue';
    } else {
      fee.status = 'pending';
    }

    // Update installment status if applicable
    if (fee.installments && fee.installments.length > 0) {
      fee.installments.forEach(installment => {
        installment.balanceAmount = Math.max(0, installment.amount - installment.paidAmount);

        if (installment.balanceAmount <= 0) {
          installment.status = 'paid';
        } else if (installment.paidAmount > 0) {
          installment.status = 'partial';
        } else if (now > installment.dueDate) {
          installment.status = 'overdue';
        } else {
          installment.status = 'pending';
        }
      });
    }
  });

  // Calculate total outstanding
  this.totalOutstandingAmount = this.assignedFees.reduce((sum, fee) => sum + fee.balanceAmount, 0);

  // Update overall status
  const overdueAmount = this.overdueAmount;
  const totalBalance = this.totalOutstandingAmount;

  if (totalBalance <= 0) {
    this.overallStatus = 'paid';
  } else if (this.totalPaidAmount > 0) {
    this.overallStatus = overdueAmount > 0 ? 'overdue' : 'partial';
  } else if (overdueAmount > 0) {
    this.overallStatus = 'overdue';
  } else {
    this.overallStatus = 'pending';
  }

  next();
});

// Instance methods
studentFeeSchema.methods.allocatePayment = function(paymentAmount, paymentId, allocationStrategy = 'oldest-first') {
  const allocation = [];
  let remainingAmount = paymentAmount;

  // Sort fees based on allocation strategy
  let feesToAllocate = [...this.assignedFees];
  switch (allocationStrategy) {
    case 'oldest-first':
      feesToAllocate.sort((a, b) => a.dueDate - b.dueDate);
      break;
    case 'newest-first':
      feesToAllocate.sort((a, b) => b.dueDate - a.dueDate);
      break;
    case 'highest-first':
      feesToAllocate.sort((a, b) => b.balanceAmount - a.balanceAmount);
      break;
    case 'lowest-first':
      feesToAllocate.sort((a, b) => a.balanceAmount - b.balanceAmount);
      break;
  }

  // Allocate payment to fees
  for (const fee of feesToAllocate) {
    if (remainingAmount <= 0 || fee.balanceAmount <= 0) continue;

    const allocatedAmount = Math.min(remainingAmount, fee.balanceAmount);
    fee.paidAmount += allocatedAmount;
    remainingAmount -= allocatedAmount;

    allocation.push({
      categoryId: fee.categoryId,
      amount: allocatedAmount
    });

    if (remainingAmount <= 0) break;
  }

  // Add payment history entry
  this.paymentHistory.push({
    paymentId: paymentId,
    amount: paymentAmount - remainingAmount,
    paymentDate: new Date(),
    allocatedFees: allocation
  });

  return {
    allocated: paymentAmount - remainingAmount,
    remaining: remainingAmount,
    allocation: allocation
  };
};

studentFeeSchema.methods.applyDiscount = function(categoryId, discountType, discountValue, reason, appliedBy) {
  const fee = this.assignedFees.find(f => f.categoryId.toString() === categoryId.toString());
  if (!fee) {
    throw new Error('Fee category not found');
  }

  fee.discount = {
    type: discountType,
    value: discountValue,
    reason: reason,
    appliedBy: appliedBy,
    appliedAt: new Date()
  };

  this.lastUpdatedBy = appliedBy;
  return this.save();
};

studentFeeSchema.methods.applyScholarship = function(categoryId, scholarshipAmount, scholarshipDetails, appliedBy) {
  const fee = this.assignedFees.find(f => f.categoryId.toString() === categoryId.toString());
  if (!fee) {
    throw new Error('Fee category not found');
  }

  fee.scholarshipAmount = scholarshipAmount;
  fee.scholarshipDetails = {
    ...scholarshipDetails,
    appliedBy: appliedBy,
    appliedAt: new Date()
  };

  this.lastUpdatedBy = appliedBy;
  return this.save();
};

studentFeeSchema.methods.waiveFee = function(categoryId, reason, waivedBy, approvedBy) {
  const fee = this.assignedFees.find(f => f.categoryId.toString() === categoryId.toString());
  if (!fee) {
    throw new Error('Fee category not found');
  }

  fee.isWaived = true;
  fee.waivedDetails = {
    reason: reason,
    waivedBy: waivedBy,
    waivedAt: new Date(),
    approvedBy: approvedBy
  };

  this.lastUpdatedBy = waivedBy;
  return this.save();
};

studentFeeSchema.methods.addNote = function(note, addedBy, isPrivate = false) {
  this.notes.push({
    note: note,
    addedBy: addedBy,
    isPrivate: isPrivate
  });

  this.lastUpdatedBy = addedBy;
  return this.save();
};

studentFeeSchema.methods.sendReminder = function(type, method, recipient, sentBy, message, templateUsed) {
  this.communications.push({
    type: type,
    method: method,
    recipient: recipient,
    sentBy: sentBy,
    message: message,
    templateUsed: templateUsed
  });

  return this.save();
};

// Static methods
studentFeeSchema.statics.findByStudent = function(studentId, academicYear, filters = {}) {
  return this.find({
    studentId,
    academicYear,
    isActive: true,
    ...filters
  }).populate('assignedFees.categoryId feeStructureId classId studentId');
};

studentFeeSchema.statics.findOverdueByBranch = function(organizationId, branchId, filters = {}) {
  return this.find({
    organizationId,
    branchId,
    overallStatus: { $in: ['overdue', 'partial'] },
    totalOutstandingAmount: { $gt: 0 },
    isActive: true,
    ...filters
  }).populate('studentId assignedFees.categoryId');
};

studentFeeSchema.statics.findUpcomingDues = function(organizationId, days = 7, filters = {}) {
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);

  return this.find({
    organizationId,
    'assignedFees.dueDate': {
      $gte: startDate,
      $lte: endDate
    },
    'assignedFees.balanceAmount': { $gt: 0 },
    isActive: true,
    ...filters
  }).populate('studentId assignedFees.categoryId');
};

studentFeeSchema.statics.generateFeeReport = async function(organizationId, academicYear, filters = {}) {
  const pipeline = [
    {
      $match: {
        organizationId,
        academicYear,
        isActive: true,
        ...filters
      }
    },
    {
      $group: {
        _id: '$overallStatus',
        count: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' },
        totalPaid: { $sum: '$totalPaidAmount' },
        totalOutstanding: { $sum: '$totalOutstandingAmount' }
      }
    }
  ];

  const results = await this.aggregate(pipeline);

  const report = {
    totalStudents: 0,
    totalFeeAmount: 0,
    totalCollected: 0,
    totalOutstanding: 0,
    statusWise: {},
    collectionPercentage: 0
  };

  results.forEach(result => {
    report.totalStudents += result.count;
    report.totalFeeAmount += result.totalAmount;
    report.totalCollected += result.totalPaid;
    report.totalOutstanding += result.totalOutstanding;
    report.statusWise[result._id] = result;
  });

  report.collectionPercentage = report.totalFeeAmount > 0
    ? Math.round((report.totalCollected / report.totalFeeAmount) * 100 * 100) / 100
    : 0;

  return report;
};

module.exports = mongoose.model('StudentFee', studentFeeSchema);