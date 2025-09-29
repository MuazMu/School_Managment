const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema({
  feeId: {
    type: String,
    required: true,
    unique: true
  },
  organizationId: {
    type: String,
    required: true,
    index: true
  },
  branchId: {
    type: String,
    required: true
  },
  studentId: {
    type: String,
    required: true,
    index: true
  },
  academicYear: {
    type: String,
    required: true
  },
  term: {
    type: String,
    required: true
  },
  feeStructure: [{
    feeType: {
      type: String,
      enum: ['tuition', 'admission', 'exam', 'library', 'laboratory',
             'sports', 'transport', 'hostel', 'uniform', 'books', 'other'],
      required: true
    },
    description: String,
    amount: {
      type: Number,
      required: true
    },
    mandatory: {
      type: Boolean,
      default: true
    },
    dueDate: Date
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  discount: {
    type: {
      type: String,
      enum: ['percentage', 'fixed']
    },
    value: Number,
    reason: String,
    approvedBy: String,
    approvedAt: Date
  },
  discountAmount: {
    type: Number,
    default: 0
  },
  netAmount: {
    type: Number,
    required: true
  },
  payments: [{
    paymentId: {
      type: String,
      required: true
    },
    amount: {
      type: Number,
      required: true
    },
    paymentDate: {
      type: Date,
      required: true
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'check', 'bank_transfer', 'credit_card', 'debit_card',
             'online', 'upi', 'wallet'],
      required: true
    },
    transactionReference: String,
    receiptNumber: String,
    collectedBy: String,
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    remarks: String
  }],
  paidAmount: {
    type: Number,
    default: 0
  },
  balanceAmount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'partial', 'paid', 'overdue', 'waived', 'cancelled'],
    default: 'pending'
  },
  dueDate: {
    type: Date,
    required: true,
    index: true
  },
  lateFee: {
    applicable: {
      type: Boolean,
      default: false
    },
    amount: Number,
    appliedDate: Date
  },
  installments: [{
    installmentNumber: Number,
    amount: Number,
    dueDate: Date,
    paidAmount: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'partial', 'overdue'],
      default: 'pending'
    }
  }],
  reminders: [{
    sentAt: Date,
    sentBy: String,
    method: {
      type: String,
      enum: ['email', 'sms', 'notification', 'letter']
    },
    status: String,
    response: String
  }],
  parentId: String,
  classId: String,
  invoiceNumber: String,
  invoiceDate: Date,
  notes: String,
  attachments: [{
    filename: String,
    fileUrl: String,
    fileType: String,
    uploadedAt: Date
  }]
}, {
  timestamps: true
});

// Compound indexes for performance
feeSchema.index({ organizationId: 1, academicYear: 1, term: 1 });
feeSchema.index({ studentId: 1, status: 1 });
feeSchema.index({ organizationId: 1, status: 1, dueDate: 1 });
feeSchema.index({ parentId: 1, status: 1 });

// Calculate amounts before saving
feeSchema.pre('save', function(next) {
  // Calculate total amount
  if (this.feeStructure && this.feeStructure.length > 0) {
    this.totalAmount = this.feeStructure.reduce((sum, fee) =>
      sum + (fee.amount || 0), 0
    );
  }

  // Calculate discount amount
  if (this.discount) {
    if (this.discount.type === 'percentage') {
      this.discountAmount = Math.round(
        (this.totalAmount * (this.discount.value / 100)) * 100
      ) / 100;
    } else if (this.discount.type === 'fixed') {
      this.discountAmount = this.discount.value || 0;
    }
  }

  // Calculate net amount
  this.netAmount = this.totalAmount - (this.discountAmount || 0);

  // Calculate late fee if applicable
  if (this.lateFee && this.lateFee.applicable && new Date() > this.dueDate) {
    this.netAmount += this.lateFee.amount || 0;
  }

  // Calculate paid amount from payments
  if (this.payments && this.payments.length > 0) {
    this.paidAmount = this.payments
      .filter(p => p.status === 'completed')
      .reduce((sum, payment) => sum + payment.amount, 0);
  }

  // Calculate balance amount
  this.balanceAmount = this.netAmount - this.paidAmount;

  // Update status based on payments
  if (this.balanceAmount <= 0) {
    this.status = 'paid';
  } else if (this.paidAmount > 0) {
    this.status = 'partial';
  } else if (new Date() > this.dueDate && this.balanceAmount > 0) {
    this.status = 'overdue';
  }

  // Update installment status
  if (this.installments && this.installments.length > 0) {
    this.installments.forEach(installment => {
      if (installment.paidAmount >= installment.amount) {
        installment.status = 'paid';
      } else if (installment.paidAmount > 0) {
        installment.status = 'partial';
      } else if (new Date() > installment.dueDate) {
        installment.status = 'overdue';
      } else {
        installment.status = 'pending';
      }
    });
  }

  next();
});

// Instance methods
feeSchema.methods.addPayment = function(paymentData) {
  const payment = {
    paymentId: `PAY_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    paymentDate: new Date(),
    status: 'completed',
    ...paymentData
  };

  this.payments.push(payment);
  return this.save();
};

feeSchema.methods.applyLateFee = function(amount) {
  this.lateFee = {
    applicable: true,
    amount: amount,
    appliedDate: new Date()
  };
  return this.save();
};

feeSchema.methods.sendReminder = function(method, sentBy) {
  this.reminders.push({
    sentAt: new Date(),
    sentBy,
    method,
    status: 'sent'
  });
  return this.save();
};

// Static methods
feeSchema.statics.findByStudent = function(studentId, filters = {}) {
  return this.find({
    studentId,
    ...filters
  }).sort({ dueDate: -1 });
};

feeSchema.statics.findByParent = function(parentId, filters = {}) {
  return this.find({
    parentId,
    ...filters
  }).sort({ dueDate: -1 });
};

feeSchema.statics.getOverdueFees = function(organizationId) {
  return this.find({
    organizationId,
    status: { $in: ['pending', 'partial'] },
    dueDate: { $lt: new Date() }
  }).sort({ dueDate: 1 });
};

feeSchema.statics.getUpcomingDues = function(organizationId, days = 7) {
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);

  return this.find({
    organizationId,
    status: { $in: ['pending', 'partial'] },
    dueDate: {
      $gte: startDate,
      $lte: endDate
    }
  }).sort({ dueDate: 1 });
};

feeSchema.statics.calculateRevenue = async function(organizationId, startDate, endDate) {
  const fees = await this.find({
    organizationId,
    'payments.paymentDate': {
      $gte: startDate,
      $lte: endDate
    },
    'payments.status': 'completed'
  });

  let totalRevenue = 0;
  let revenueByType = {};
  let revenueByMethod = {};

  fees.forEach(fee => {
    fee.payments.forEach(payment => {
      if (
        payment.status === 'completed' &&
        payment.paymentDate >= startDate &&
        payment.paymentDate <= endDate
      ) {
        totalRevenue += payment.amount;

        // Revenue by payment method
        if (!revenueByMethod[payment.paymentMethod]) {
          revenueByMethod[payment.paymentMethod] = 0;
        }
        revenueByMethod[payment.paymentMethod] += payment.amount;
      }
    });

    // Revenue by fee type
    fee.feeStructure.forEach(feeItem => {
      if (!revenueByType[feeItem.feeType]) {
        revenueByType[feeItem.feeType] = 0;
      }
      const proportion = feeItem.amount / fee.totalAmount;
      revenueByType[feeItem.feeType] += fee.paidAmount * proportion;
    });
  });

  return {
    totalRevenue,
    revenueByType,
    revenueByMethod,
    transactionCount: fees.reduce((count, fee) =>
      count + fee.payments.filter(p =>
        p.status === 'completed' &&
        p.paymentDate >= startDate &&
        p.paymentDate <= endDate
      ).length, 0
    )
  };
};

module.exports = mongoose.model('Fee', feeSchema);