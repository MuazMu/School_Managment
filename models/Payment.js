const mongoose = require('mongoose');
const { Schema } = mongoose;

const paymentSchema = new Schema({
  organizationId: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  branchId: {
    type: Schema.Types.ObjectId,
    ref: 'Branch',
    required: [true, 'Branch ID is required'],
    index: true
  },
  studentId: {
    type: Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student ID is required'],
    index: true
  },
  payerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Payer ID is required'],
    validate: {
      validator: async function(value) {
        const User = mongoose.model('User');
        const payer = await User.findOne({
          _id: value,
          organizationId: this.organizationId,
          role: { $in: ['parent', 'admin', 'accountant'] },
          isActive: true
        });
        return !!payer;
      },
      message: 'Payer must be an active parent, admin, or accountant in the same organization'
    }
  },
  receiptNumber: {
    type: String,
    required: [true, 'Receipt number is required'],
    unique: true,
    uppercase: true,
    trim: true
  },
  type: {
    type: String,
    required: [true, 'Payment type is required'],
    enum: {
      values: ['tuition', 'admission', 'transport', 'hostel', 'meals', 'books', 'uniform', 'exam', 'library', 'sports', 'lab', 'misc'],
      message: 'Payment type must be tuition, admission, transport, hostel, meals, books, uniform, exam, library, sports, lab, or misc'
    },
    index: true
  },
  description: {
    type: String,
    required: [true, 'Payment description is required'],
    trim: true,
    maxlength: [200, 'Description cannot exceed 200 characters']
  },
  amount: {
    due: {
      type: Number,
      required: [true, 'Due amount is required'],
      min: [0, 'Due amount cannot be negative']
    },
    paid: {
      type: Number,
      required: [true, 'Paid amount is required'],
      min: [0, 'Paid amount cannot be negative']
    },
    balance: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      required: [true, 'Currency is required'],
      uppercase: true,
      match: [/^[A-Z]{3}$/, 'Currency must be a 3-letter ISO code'],
      default: 'USD'
    },
    discount: {
      type: Number,
      min: [0, 'Discount cannot be negative'],
      default: 0
    },
    tax: {
      type: Number,
      min: [0, 'Tax cannot be negative'],
      default: 0
    },
    lateFee: {
      type: Number,
      min: [0, 'Late fee cannot be negative'],
      default: 0
    }
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required'],
    index: true
  },
  paidDate: {
    type: Date,
    index: true
  },
  academicYear: {
    type: String,
    required: [true, 'Academic year is required'],
    match: [/^\d{4}-\d{4}$/, 'Academic year must be in format YYYY-YYYY'],
    index: true
  },
  term: {
    type: String,
    enum: {
      values: ['1st Term', '2nd Term', '3rd Term', 'Annual', 'One-time'],
      message: 'Term must be 1st Term, 2nd Term, 3rd Term, Annual, or One-time'
    },
    required: [true, 'Term is required'],
    index: true
  },
  paymentMethod: {
    type: String,
    enum: {
      values: ['cash', 'card', 'bank_transfer', 'online', 'cheque', 'mobile_money', 'upi'],
      message: 'Payment method must be cash, card, bank_transfer, online, cheque, mobile_money, or upi'
    },
    required: function() {
      return this.status === 'paid' || this.status === 'partial';
    }
  },
  transactionDetails: {
    transactionId: {
      type: String,
      trim: true,
      sparse: true // Allow null but ensure uniqueness when provided
    },
    bankName: {
      type: String,
      trim: true
    },
    chequeNumber: {
      type: String,
      trim: true
    },
    chequeDate: {
      type: Date
    },
    onlineGateway: {
      type: String,
      enum: ['razorpay', 'stripe', 'paypal', 'paytm', 'gpay', 'phonepe'],
      trim: true
    },
    gatewayTransactionId: {
      type: String,
      trim: true
    },
    cardLast4: {
      type: String,
      match: [/^\d{4}$/, 'Card last 4 digits must be exactly 4 numbers']
    }
  },
  receipt: {
    number: {
      type: String,
      trim: true
    },
    url: {
      type: String,
      match: [/^https?:\/\/.+/, 'Receipt URL must be valid']
    },
    generatedAt: {
      type: Date
    },
    generatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  status: {
    type: String,
    enum: {
      values: ['pending', 'paid', 'partial', 'overdue', 'cancelled', 'refunded'],
      message: 'Status must be pending, paid, partial, overdue, cancelled, or refunded'
    },
    default: 'pending',
    index: true
  },
  installments: [{
    installmentNumber: {
      type: Number,
      required: true,
      min: 1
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
    paidDate: {
      type: Date
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'overdue'],
      default: 'pending'
    },
    transactionId: String,
    receiptUrl: String
  }],
  refund: {
    amount: {
      type: Number,
      min: [0, 'Refund amount cannot be negative'],
      default: 0
    },
    reason: {
      type: String,
      trim: true
    },
    processedDate: {
      type: Date
    },
    processedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    refundTransactionId: {
      type: String,
      trim: true
    }
  },
  approval: {
    required: {
      type: Boolean,
      default: false
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: {
      type: Date
    },
    comments: {
      type: String,
      maxlength: [500, 'Approval comments cannot exceed 500 characters']
    }
  },
  notifications: {
    reminderSent: {
      type: Boolean,
      default: false
    },
    overdueSent: {
      type: Boolean,
      default: false
    },
    receiptSent: {
      type: Boolean,
      default: false
    },
    lastReminderDate: {
      type: Date
    }
  },
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for multi-tenant queries and performance
paymentSchema.index({ organizationId: 1, studentId: 1, academicYear: 1 });
paymentSchema.index({ organizationId: 1, branchId: 1, status: 1 });
paymentSchema.index({ organizationId: 1, type: 1, term: 1 });
paymentSchema.index({ organizationId: 1, dueDate: 1, status: 1 });
paymentSchema.index({ organizationId: 1, paidDate: 1 });
paymentSchema.index({ organizationId: 1, receiptNumber: 1 }, { unique: true });

// Sparse index for transaction ID
paymentSchema.index({ 'transactionDetails.transactionId': 1 }, { unique: true, sparse: true });

// Text index for search
paymentSchema.index({
  description: 'text',
  receiptNumber: 'text',
  'transactionDetails.transactionId': 'text'
});

// Virtuals
paymentSchema.virtual('isOverdue').get(function() {
  return this.status === 'pending' && this.dueDate < new Date();
});

paymentSchema.virtual('daysPastDue').get(function() {
  if (this.isOverdue) {
    return Math.ceil((new Date() - this.dueDate) / (1000 * 60 * 60 * 24));
  }
  return 0;
});

paymentSchema.virtual('totalAmount').get(function() {
  return this.amount.due + this.amount.tax + this.amount.lateFee - this.amount.discount;
});

paymentSchema.virtual('remainingAmount').get(function() {
  return Math.max(0, this.totalAmount - this.amount.paid);
});

paymentSchema.virtual('paymentProgress').get(function() {
  if (this.totalAmount === 0) return 100;
  return Math.round((this.amount.paid / this.totalAmount) * 100);
});

paymentSchema.virtual('isFullyPaid').get(function() {
  return this.amount.paid >= this.totalAmount;
});

paymentSchema.virtual('hasInstallments').get(function() {
  return this.installments && this.installments.length > 0;
});

// Pre-save middleware
paymentSchema.pre('save', async function(next) {
  try {
    // Generate receipt number if not provided
    if (!this.receiptNumber && this.isNew) {
      const currentYear = new Date().getFullYear();
      const count = await this.constructor.countDocuments({
        organizationId: this.organizationId,
        branchId: this.branchId,
        createdAt: {
          $gte: new Date(currentYear, 0, 1),
          $lt: new Date(currentYear + 1, 0, 1)
        }
      });

      this.receiptNumber = `REC${currentYear}${String(count + 1).padStart(6, '0')}`;
    }

    // Calculate balance
    this.amount.balance = Math.max(0, this.totalAmount - this.amount.paid);

    // Update status based on payment
    if (this.amount.paid >= this.totalAmount) {
      this.status = 'paid';
      if (!this.paidDate) this.paidDate = new Date();
    } else if (this.amount.paid > 0) {
      this.status = 'partial';
    } else if (this.dueDate < new Date() && this.status === 'pending') {
      this.status = 'overdue';
    }

    // Update installment statuses
    if (this.installments && this.installments.length > 0) {
      this.installments.forEach(installment => {
        if (!installment.paidDate && installment.dueDate < new Date()) {
          installment.status = 'overdue';
        }
      });
    }

    // Validate refund amount
    if (this.refund && this.refund.amount > this.amount.paid) {
      throw new Error('Refund amount cannot exceed paid amount');
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Instance methods
paymentSchema.methods.makePayment = function(amount, method, transactionDetails = {}) {
  this.amount.paid += amount;
  this.paymentMethod = method;
  this.transactionDetails = { ...this.transactionDetails, ...transactionDetails };

  if (this.amount.paid >= this.totalAmount) {
    this.status = 'paid';
    this.paidDate = new Date();
  } else {
    this.status = 'partial';
  }

  return this.save();
};

paymentSchema.methods.addInstallment = function(installmentNumber, amount, dueDate) {
  this.installments.push({
    installmentNumber,
    amount,
    dueDate,
    status: 'pending'
  });

  return this.save();
};

paymentSchema.methods.payInstallment = function(installmentNumber, transactionId = null, receiptUrl = null) {
  const installment = this.installments.find(inst => inst.installmentNumber === installmentNumber);

  if (!installment) {
    throw new Error('Installment not found');
  }

  if (installment.status === 'paid') {
    throw new Error('Installment already paid');
  }

  installment.paidDate = new Date();
  installment.status = 'paid';
  if (transactionId) installment.transactionId = transactionId;
  if (receiptUrl) installment.receiptUrl = receiptUrl;

  // Update main payment
  this.amount.paid += installment.amount;

  return this.save();
};

paymentSchema.methods.addLateFee = function(amount) {
  this.amount.lateFee += amount;
  return this.save();
};

paymentSchema.methods.applyDiscount = function(amount, reason = '') {
  this.amount.discount += amount;
  if (reason) {
    this.notes = this.notes ? `${this.notes}\nDiscount: ${reason}` : `Discount: ${reason}`;
  }
  return this.save();
};

paymentSchema.methods.processRefund = function(amount, reason, processedBy) {
  if (amount > this.amount.paid) {
    throw new Error('Refund amount cannot exceed paid amount');
  }

  this.refund = {
    amount,
    reason,
    processedDate: new Date(),
    processedBy
  };

  this.status = 'refunded';
  return this.save();
};

paymentSchema.methods.generateReceipt = function(generatedBy) {
  this.receipt = {
    number: this.receiptNumber,
    generatedAt: new Date(),
    generatedBy
  };

  return this.save();
};

paymentSchema.methods.approve = function(approvedBy, comments = '') {
  this.approval = {
    required: true,
    approvedBy,
    approvedAt: new Date(),
    comments
  };

  return this.save();
};

paymentSchema.methods.sendReminder = function() {
  this.notifications.reminderSent = true;
  this.notifications.lastReminderDate = new Date();

  return this.save();
};

paymentSchema.methods.markReceiptSent = function() {
  this.notifications.receiptSent = true;
  return this.save();
};

// Static methods
paymentSchema.statics.findByStudent = function(organizationId, studentId, academicYear = null, status = null) {
  const query = {
    organizationId,
    studentId,
    isActive: true
  };

  if (academicYear) query.academicYear = academicYear;
  if (status) query.status = status;

  return this.find(query)
    .populate('studentId', 'firstName lastName studentId')
    .populate('payerId', 'firstName lastName email')
    .sort({ dueDate: -1 });
};

paymentSchema.statics.findOverdue = function(organizationId, branchId = null) {
  const query = {
    organizationId,
    status: { $in: ['pending', 'partial'] },
    dueDate: { $lt: new Date() },
    isActive: true
  };

  if (branchId) query.branchId = branchId;

  return this.find(query)
    .populate('studentId', 'firstName lastName studentId')
    .populate('payerId', 'firstName lastName email phone')
    .sort({ dueDate: 1 });
};

paymentSchema.statics.findDueInDays = function(organizationId, days = 7, branchId = null) {
  const query = {
    organizationId,
    status: 'pending',
    dueDate: {
      $gte: new Date(),
      $lte: new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    },
    isActive: true
  };

  if (branchId) query.branchId = branchId;

  return this.find(query)
    .populate('studentId', 'firstName lastName studentId')
    .populate('payerId', 'firstName lastName email phone')
    .sort({ dueDate: 1 });
};

paymentSchema.statics.getPaymentStatistics = async function(organizationId, academicYear, branchId = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    academicYear,
    isActive: true
  };

  if (branchId) matchStage.branchId = mongoose.Types.ObjectId(branchId);

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalDue: { $sum: '$amount.due' },
        totalPaid: { $sum: '$amount.paid' },
        avgAmount: { $avg: '$amount.due' }
      }
    },
    {
      $group: {
        _id: null,
        statusBreakdown: {
          $push: {
            status: '$_id',
            count: '$count',
            totalDue: '$totalDue',
            totalPaid: '$totalPaid',
            avgAmount: '$avgAmount'
          }
        },
        totalPayments: { $sum: '$count' },
        grandTotalDue: { $sum: '$totalDue' },
        grandTotalPaid: { $sum: '$totalPaid' }
      }
    },
    {
      $project: {
        statusBreakdown: 1,
        totalPayments: 1,
        grandTotalDue: 1,
        grandTotalPaid: 1,
        collectionRate: {
          $round: [
            { $multiply: [{ $divide: ['$grandTotalPaid', '$grandTotalDue'] }, 100] },
            2
          ]
        },
        _id: 0
      }
    }
  ]);
};

paymentSchema.statics.getRevenueByType = async function(organizationId, startDate, endDate, branchId = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    paidDate: {
      $gte: startDate,
      $lte: endDate
    },
    status: { $in: ['paid', 'partial'] },
    isActive: true
  };

  if (branchId) matchStage.branchId = mongoose.Types.ObjectId(branchId);

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$type',
        totalRevenue: { $sum: '$amount.paid' },
        count: { $sum: 1 },
        avgAmount: { $avg: '$amount.paid' }
      }
    },
    {
      $project: {
        type: '$_id',
        totalRevenue: { $round: ['$totalRevenue', 2] },
        count: 1,
        avgAmount: { $round: ['$avgAmount', 2] },
        _id: 0
      }
    },
    { $sort: { totalRevenue: -1 } }
  ]);
};

paymentSchema.statics.getMonthlyRevenue = async function(organizationId, year, branchId = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    paidDate: {
      $gte: new Date(year, 0, 1),
      $lt: new Date(year + 1, 0, 1)
    },
    status: { $in: ['paid', 'partial'] },
    isActive: true
  };

  if (branchId) matchStage.branchId = mongoose.Types.ObjectId(branchId);

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: { $month: '$paidDate' },
        revenue: { $sum: '$amount.paid' },
        count: { $sum: 1 }
      }
    },
    {
      $project: {
        month: '$_id',
        revenue: { $round: ['$revenue', 2] },
        count: 1,
        _id: 0
      }
    },
    { $sort: { month: 1 } }
  ]);
};

module.exports = mongoose.model('Payment', paymentSchema);