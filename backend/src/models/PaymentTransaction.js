const mongoose = require('mongoose');

const paymentTransactionSchema = new mongoose.Schema({
  transactionId: {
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
  paymentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment',
    required: true,
    index: true
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
    index: true
  },
  transactionType: {
    type: String,
    enum: ['payment', 'refund', 'adjustment', 'reversal', 'partial_payment', 'advance'],
    required: true
  },
  transactionStatus: {
    type: String,
    enum: ['initiated', 'processing', 'completed', 'failed', 'cancelled', 'pending_approval', 'approved', 'rejected'],
    default: 'initiated',
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'INR',
    uppercase: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'cheque', 'bank_transfer', 'online', 'card', 'upi', 'wallet', 'neft', 'rtgs', 'imps'],
    required: true
  },
  gatewayDetails: {
    gatewayName: String,
    gatewayTransactionId: String,
    gatewayOrderId: String,
    gatewayStatus: String,
    gatewayResponse: mongoose.Schema.Types.Mixed,
    gatewaySignature: String,
    gatewayFee: Number,
    gatewayTax: Number
  },
  bankDetails: {
    bankName: String,
    bankBranch: String,
    accountNumber: String,
    ifscCode: String,
    chequeNumber: String,
    chequeDate: Date,
    depositSlipNumber: String,
    transactionReferenceNumber: String
  },
  cardDetails: {
    cardType: {
      type: String,
      enum: ['credit', 'debit', 'prepaid']
    },
    cardNetwork: {
      type: String,
      enum: ['visa', 'mastercard', 'amex', 'rupay', 'maestro']
    },
    cardLastFourDigits: String,
    cardHolderName: String,
    authorizationCode: String
  },
  upiDetails: {
    upiId: String,
    upiTransactionId: String,
    upiApp: String
  },
  walletDetails: {
    walletName: String,
    walletTransactionId: String,
    walletBalance: Number
  },
  transactionDate: {
    type: Date,
    required: true,
    index: true
  },
  settlementDate: Date,
  reconciliationDate: Date,
  reconciliationStatus: {
    type: String,
    enum: ['pending', 'reconciled', 'disputed', 'resolved'],
    default: 'pending'
  },
  feeBreakdown: [{
    feeCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FeeCategory'
    },
    feeName: String,
    amount: Number,
    discount: Number,
    fine: Number,
    netAmount: Number,
    dueDate: Date,
    period: String
  }],
  taxDetails: {
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    gstNumber: String,
    totalTax: { type: Number, default: 0 }
  },
  processingFees: {
    type: Number,
    default: 0
  },
  convenienceFees: {
    type: Number,
    default: 0
  },
  netAmount: {
    type: Number,
    required: true
  },
  approvalDetails: {
    requiredApproval: {
      type: Boolean,
      default: false
    },
    approvalLevel: Number,
    approvers: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      approvalStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected']
      },
      approvalDate: Date,
      comments: String
    }],
    finalApprovalDate: Date,
    finalApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  reversalDetails: {
    isReversed: {
      type: Boolean,
      default: false
    },
    reversalDate: Date,
    reversalReason: String,
    reversalTransactionId: String,
    reversedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  errorDetails: {
    errorCode: String,
    errorMessage: String,
    errorStack: String,
    failureReason: String,
    retryCount: {
      type: Number,
      default: 0
    },
    lastRetryAt: Date
  },
  notificationStatus: {
    emailSent: {
      type: Boolean,
      default: false
    },
    emailSentAt: Date,
    smsSent: {
      type: Boolean,
      default: false
    },
    smsSentAt: Date,
    whatsappSent: {
      type: Boolean,
      default: false
    },
    whatsappSentAt: Date,
    pushNotificationSent: {
      type: Boolean,
      default: false
    },
    pushNotificationSentAt: Date
  },
  deviceInfo: {
    ipAddress: String,
    userAgent: String,
    deviceType: String,
    deviceId: String,
    appVersion: String,
    platform: String,
    location: {
      latitude: Number,
      longitude: Number,
      city: String,
      country: String
    }
  },
  sessionInfo: {
    sessionId: String,
    loginTime: Date,
    requestId: String
  },
  remarks: String,
  internalNotes: String,
  tags: [String],
  customFields: mongoose.Schema.Types.Mixed,
  auditLog: [{
    action: String,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    performedAt: {
      type: Date,
      default: Date.now
    },
    details: String,
    previousValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    ipAddress: String
  }],
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance optimization
paymentTransactionSchema.index({ organizationId: 1, transactionDate: -1 });
paymentTransactionSchema.index({ organizationId: 1, studentId: 1, transactionStatus: 1 });
paymentTransactionSchema.index({ organizationId: 1, branchId: 1, transactionDate: -1 });
paymentTransactionSchema.index({ paymentMethod: 1, transactionStatus: 1 });
paymentTransactionSchema.index({ 'gatewayDetails.gatewayTransactionId': 1 });
paymentTransactionSchema.index({ reconciliationStatus: 1, settlementDate: 1 });
paymentTransactionSchema.index({ 'approvalDetails.approvalLevel': 1, 'approvalDetails.approvers.approvalStatus': 1 });

// Virtual for student details
paymentTransactionSchema.virtual('student', {
  ref: 'Student',
  localField: 'studentId',
  foreignField: '_id',
  justOne: true
});

// Virtual for payment details
paymentTransactionSchema.virtual('payment', {
  ref: 'Payment',
  localField: 'paymentId',
  foreignField: '_id',
  justOne: true
});

// Pre-save middleware to generate transaction ID
paymentTransactionSchema.pre('save', function(next) {
  if (!this.transactionId) {
    const date = new Date();
    const timestamp = date.getTime().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.transactionId = `TXN-${this.branchId}-${timestamp}-${random}`;
  }

  // Calculate net amount
  if (this.feeBreakdown && this.feeBreakdown.length > 0) {
    const totalFees = this.feeBreakdown.reduce((sum, fee) => sum + fee.netAmount, 0);
    this.netAmount = totalFees + this.processingFees + this.convenienceFees + this.taxDetails.totalTax;
  }

  next();
});

// Method to add audit log entry
paymentTransactionSchema.methods.addAuditLog = function(action, userId, details, previousValue, newValue, ipAddress) {
  this.auditLog.push({
    action,
    performedBy: userId,
    performedAt: new Date(),
    details,
    previousValue,
    newValue,
    ipAddress
  });
  return this.save();
};

// Method to process transaction
paymentTransactionSchema.methods.processTransaction = async function(status, details = {}) {
  const previousStatus = this.transactionStatus;
  this.transactionStatus = status;

  if (status === 'completed') {
    this.settlementDate = new Date();
  } else if (status === 'failed' && details.error) {
    this.errorDetails = {
      errorCode: details.error.code,
      errorMessage: details.error.message,
      errorStack: details.error.stack,
      failureReason: details.reason,
      retryCount: this.errorDetails.retryCount + 1,
      lastRetryAt: new Date()
    };
  }

  await this.addAuditLog(
    `transaction_${status}`,
    details.userId,
    `Transaction status changed from ${previousStatus} to ${status}`,
    previousStatus,
    status,
    details.ipAddress
  );

  return this.save();
};

// Method to approve transaction
paymentTransactionSchema.methods.approveTransaction = async function(userId, comments) {
  const approverIndex = this.approvalDetails.approvers.findIndex(
    approver => approver.userId.toString() === userId.toString()
  );

  if (approverIndex === -1) {
    throw new Error('User is not an authorized approver for this transaction');
  }

  this.approvalDetails.approvers[approverIndex].approvalStatus = 'approved';
  this.approvalDetails.approvers[approverIndex].approvalDate = new Date();
  this.approvalDetails.approvers[approverIndex].comments = comments;

  // Check if all approvals are complete
  const allApproved = this.approvalDetails.approvers.every(
    approver => approver.approvalStatus === 'approved'
  );

  if (allApproved) {
    this.transactionStatus = 'approved';
    this.approvalDetails.finalApprovalDate = new Date();
    this.approvalDetails.finalApprovedBy = userId;
  }

  return this.save();
};

// Method to reverse transaction
paymentTransactionSchema.methods.reverseTransaction = async function(userId, reason, reversalTransactionId) {
  if (this.reversalDetails.isReversed) {
    throw new Error('Transaction is already reversed');
  }

  this.reversalDetails = {
    isReversed: true,
    reversalDate: new Date(),
    reversalReason: reason,
    reversalTransactionId: reversalTransactionId,
    reversedBy: userId
  };

  this.transactionStatus = 'cancelled';

  await this.addAuditLog(
    'transaction_reversed',
    userId,
    `Transaction reversed: ${reason}`,
    null,
    reversalTransactionId
  );

  return this.save();
};

// Method to reconcile transaction
paymentTransactionSchema.methods.reconcileTransaction = async function(status, details = {}) {
  this.reconciliationStatus = status;
  this.reconciliationDate = new Date();

  if (details.notes) {
    this.internalNotes = details.notes;
  }

  return this.save();
};

// Static method to get transaction statistics
paymentTransactionSchema.statics.getTransactionStats = async function(organizationId, filters = {}) {
  const matchQuery = {
    organizationId,
    isDeleted: false
  };

  if (filters.branchId) matchQuery.branchId = filters.branchId;
  if (filters.startDate || filters.endDate) {
    matchQuery.transactionDate = {};
    if (filters.startDate) matchQuery.transactionDate.$gte = new Date(filters.startDate);
    if (filters.endDate) matchQuery.transactionDate.$lte = new Date(filters.endDate);
  }
  if (filters.status) matchQuery.transactionStatus = filters.status;
  if (filters.paymentMethod) matchQuery.paymentMethod = filters.paymentMethod;

  const stats = await this.aggregate([
    { $match: matchQuery },
    {
      $facet: {
        overview: [
          {
            $group: {
              _id: null,
              totalTransactions: { $sum: 1 },
              totalAmount: { $sum: '$amount' },
              totalNetAmount: { $sum: '$netAmount' },
              avgTransactionAmount: { $avg: '$amount' },
              totalProcessingFees: { $sum: '$processingFees' },
              totalConvenienceFees: { $sum: '$convenienceFees' }
            }
          }
        ],
        byStatus: [
          {
            $group: {
              _id: '$transactionStatus',
              count: { $sum: 1 },
              totalAmount: { $sum: '$amount' }
            }
          }
        ],
        byPaymentMethod: [
          {
            $group: {
              _id: '$paymentMethod',
              count: { $sum: 1 },
              totalAmount: { $sum: '$amount' }
            }
          }
        ],
        byDay: [
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$transactionDate' }
              },
              count: { $sum: 1 },
              totalAmount: { $sum: '$amount' }
            }
          },
          { $sort: { _id: 1 } },
          { $limit: 30 }
        ],
        recentTransactions: [
          { $sort: { transactionDate: -1 } },
          { $limit: 10 },
          {
            $lookup: {
              from: 'students',
              localField: 'studentId',
              foreignField: '_id',
              as: 'studentInfo'
            }
          },
          {
            $project: {
              transactionId: 1,
              amount: 1,
              paymentMethod: 1,
              transactionStatus: 1,
              transactionDate: 1,
              studentName: { $arrayElemAt: ['$studentInfo.name', 0] }
            }
          }
        ]
      }
    }
  ]);

  return stats[0];
};

// Static method to check for duplicate transactions
paymentTransactionSchema.statics.checkDuplicateTransaction = async function(studentId, amount, paymentMethod, timeWindow = 60) {
  const cutoffTime = new Date(Date.now() - timeWindow * 1000); // timeWindow in seconds

  const duplicate = await this.findOne({
    studentId,
    amount,
    paymentMethod,
    transactionStatus: { $in: ['completed', 'processing', 'initiated'] },
    transactionDate: { $gte: cutoffTime }
  });

  return duplicate;
};

const PaymentTransaction = mongoose.model('PaymentTransaction', paymentTransactionSchema);
module.exports = PaymentTransaction;