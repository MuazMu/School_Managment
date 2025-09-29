const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  paymentId: {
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
  receiptNumber: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  academicYear: {
    type: String,
    required: true,
    index: true
  },
  paymentType: {
    type: String,
    enum: ['fee_payment', 'fine', 'refund', 'advance', 'adjustment'],
    default: 'fee_payment'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled', 'refunded', 'partial'],
    default: 'completed',
    index: true
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'cheque', 'bank_transfer', 'online', 'card', 'upi', 'wallet'],
    required: true
  },
  paymentDetails: [{
    feeCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FeeCategory',
      required: true
    },
    feeName: String,
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    discount: {
      type: Number,
      default: 0,
      min: 0
    },
    fine: {
      type: Number,
      default: 0,
      min: 0
    },
    netAmount: {
      type: Number,
      required: true
    },
    description: String
  }],
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  totalDiscount: {
    type: Number,
    default: 0,
    min: 0
  },
  totalFine: {
    type: Number,
    default: 0,
    min: 0
  },
  netAmount: {
    type: Number,
    required: true,
    min: 0
  },
  paymentDate: {
    type: Date,
    required: true,
    index: true
  },
  transactionDetails: {
    referenceNumber: String,
    chequeNumber: String,
    chequeDate: Date,
    bankName: String,
    bankBranch: String,
    onlineTransactionId: String,
    paymentGateway: String,
    cardLastFourDigits: String,
    upiId: String,
    walletName: String
  },
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  cancellationDetails: {
    cancelledAt: Date,
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    cancellationReason: String,
    cancellationRemarks: String
  },
  refundDetails: {
    refundedAt: Date,
    refundedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    refundAmount: Number,
    refundMethod: String,
    refundReason: String,
    refundTransactionId: String
  },
  receiptDetails: {
    receiptUrl: String,
    receiptGeneratedAt: Date,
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
    printCount: {
      type: Number,
      default: 0
    },
    lastPrintedAt: Date
  },
  remarks: String,
  metadata: {
    ipAddress: String,
    userAgent: String,
    deviceType: String,
    location: String,
    sessionId: String
  },
  tags: [String],
  attachments: [{
    fileName: String,
    fileUrl: String,
    fileType: String,
    uploadedAt: Date,
    uploadedBy: mongoose.Schema.Types.ObjectId
  }],
  auditLog: [{
    action: String,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    performedAt: Date,
    details: String,
    ipAddress: String
  }],
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  deletedBy: mongoose.Schema.Types.ObjectId
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for common queries
paymentSchema.index({ organizationId: 1, paymentDate: -1 });
paymentSchema.index({ organizationId: 1, studentId: 1 });
paymentSchema.index({ organizationId: 1, branchId: 1, paymentDate: -1 });
paymentSchema.index({ organizationId: 1, paymentStatus: 1 });
paymentSchema.index({ organizationId: 1, academicYear: 1, studentId: 1 });
paymentSchema.index({ processedBy: 1, paymentDate: -1 });

// Virtual for student details
paymentSchema.virtual('student', {
  ref: 'Student',
  localField: 'studentId',
  foreignField: '_id',
  justOne: true
});

// Virtual for user details
paymentSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true
});

// Pre-save middleware to calculate totals
paymentSchema.pre('save', function(next) {
  if (this.paymentDetails && this.paymentDetails.length > 0) {
    this.totalAmount = this.paymentDetails.reduce((sum, detail) => sum + detail.amount, 0);
    this.totalDiscount = this.paymentDetails.reduce((sum, detail) => sum + (detail.discount || 0), 0);
    this.totalFine = this.paymentDetails.reduce((sum, detail) => sum + (detail.fine || 0), 0);
    this.netAmount = this.totalAmount - this.totalDiscount + this.totalFine;

    // Calculate net amount for each detail
    this.paymentDetails.forEach(detail => {
      detail.netAmount = detail.amount - (detail.discount || 0) + (detail.fine || 0);
    });
  }
  next();
});

// Method to generate receipt number
paymentSchema.methods.generateReceiptNumber = function() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `RCP-${this.branchId}-${year}${month}${day}-${random}`;
};

// Method to add audit log entry
paymentSchema.methods.addAuditLog = function(action, userId, details, ipAddress) {
  this.auditLog.push({
    action,
    performedBy: userId,
    performedAt: new Date(),
    details,
    ipAddress
  });
  return this.save();
};

// Method to cancel payment
paymentSchema.methods.cancelPayment = async function(userId, reason, remarks) {
  if (this.paymentStatus === 'cancelled') {
    throw new Error('Payment is already cancelled');
  }

  this.paymentStatus = 'cancelled';
  this.cancellationDetails = {
    cancelledAt: new Date(),
    cancelledBy: userId,
    cancellationReason: reason,
    cancellationRemarks: remarks
  };

  await this.addAuditLog('payment_cancelled', userId, `Payment cancelled: ${reason}`);
  return this.save();
};

// Method to process refund
paymentSchema.methods.processRefund = async function(userId, amount, method, reason, transactionId) {
  if (this.paymentStatus === 'refunded') {
    throw new Error('Payment is already refunded');
  }

  if (amount > this.netAmount) {
    throw new Error('Refund amount cannot exceed payment amount');
  }

  this.paymentStatus = amount === this.netAmount ? 'refunded' : 'partial';
  this.refundDetails = {
    refundedAt: new Date(),
    refundedBy: userId,
    refundAmount: amount,
    refundMethod: method,
    refundReason: reason,
    refundTransactionId: transactionId
  };

  await this.addAuditLog('payment_refunded', userId, `Refund processed: ${amount}`);
  return this.save();
};

// Static method to get payment statistics
paymentSchema.statics.getPaymentStats = async function(organizationId, branchId, startDate, endDate) {
  const matchQuery = {
    organizationId,
    paymentStatus: 'completed',
    isDeleted: false
  };

  if (branchId) {
    matchQuery.branchId = branchId;
  }

  if (startDate || endDate) {
    matchQuery.paymentDate = {};
    if (startDate) matchQuery.paymentDate.$gte = new Date(startDate);
    if (endDate) matchQuery.paymentDate.$lte = new Date(endDate);
  }

  const stats = await this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: null,
        totalPayments: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' },
        totalDiscount: { $sum: '$totalDiscount' },
        totalFine: { $sum: '$totalFine' },
        netAmount: { $sum: '$netAmount' },
        avgPayment: { $avg: '$netAmount' },
        paymentMethods: {
          $push: '$paymentMethod'
        }
      }
    },
    {
      $project: {
        _id: 0,
        totalPayments: 1,
        totalAmount: 1,
        totalDiscount: 1,
        totalFine: 1,
        netAmount: 1,
        avgPayment: { $round: ['$avgPayment', 2] },
        paymentMethodDistribution: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: ['$paymentMethods', []] },
              as: 'method',
              in: {
                k: '$$method',
                v: {
                  $size: {
                    $filter: {
                      input: '$paymentMethods',
                      cond: { $eq: ['$$this', '$$method'] }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  ]);

  return stats[0] || {
    totalPayments: 0,
    totalAmount: 0,
    totalDiscount: 0,
    totalFine: 0,
    netAmount: 0,
    avgPayment: 0,
    paymentMethodDistribution: {}
  };
};

// Static method to get defaulters
paymentSchema.statics.getDefaulters = async function(organizationId, branchId, minAmount = 0) {
  const Student = mongoose.model('Student');

  const matchQuery = {
    organizationId,
    status: 'active'
  };

  if (branchId) {
    matchQuery.branchId = branchId;
  }

  const defaulters = await Student.aggregate([
    { $match: matchQuery },
    {
      $lookup: {
        from: 'payments',
        let: { studentId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$studentId', '$$studentId'] },
                  { $eq: ['$paymentStatus', 'completed'] }
                ]
              }
            }
          },
          {
            $group: {
              _id: null,
              totalPaid: { $sum: '$netAmount' }
            }
          }
        ],
        as: 'paymentInfo'
      }
    },
    {
      $addFields: {
        totalPaid: {
          $ifNull: [{ $arrayElemAt: ['$paymentInfo.totalPaid', 0] }, 0]
        },
        totalFees: {
          $sum: '$feeRecords.feeStructure.total'
        }
      }
    },
    {
      $addFields: {
        pendingAmount: { $subtract: ['$totalFees', '$totalPaid'] }
      }
    },
    {
      $match: {
        pendingAmount: { $gt: minAmount }
      }
    },
    {
      $lookup: {
        from: 'users',
        localField: 'userId',
        foreignField: '_id',
        as: 'userInfo'
      }
    },
    { $unwind: '$userInfo' },
    {
      $project: {
        studentId: 1,
        studentName: {
          $concat: ['$userInfo.personalInfo.firstName', ' ', '$userInfo.personalInfo.lastName']
        },
        email: '$userInfo.personalInfo.email',
        phone: '$userInfo.personalInfo.phone',
        gradeLevel: '$currentGrade.gradeLevel',
        section: '$currentGrade.section',
        totalFees: 1,
        totalPaid: 1,
        pendingAmount: 1
      }
    },
    { $sort: { pendingAmount: -1 } }
  ]);

  return defaulters;
};

const Payment = mongoose.model('Payment', paymentSchema);
module.exports = Payment;