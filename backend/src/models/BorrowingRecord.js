const mongoose = require('mongoose');

const borrowingRecordSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  bookId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  userType: {
    type: String,
    enum: ['student', 'teacher', 'staff', 'parent'],
    required: true
  },
  borrowDate: {
    type: Date,
    default: Date.now,
    required: true,
    index: true
  },
  dueDate: {
    type: Date,
    required: true,
    index: true
  },
  returnDate: {
    type: Date,
    index: true
  },
  status: {
    type: String,
    enum: ['Borrowed', 'Returned', 'Overdue', 'Lost', 'Damaged'],
    default: 'Borrowed',
    index: true
  },
  renewalCount: {
    type: Number,
    default: 0,
    max: 3
  },
  renewalHistory: [{
    renewedAt: Date,
    previousDueDate: Date,
    newDueDate: Date,
    renewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  fine: {
    amount: {
      type: Number,
      default: 0,
      min: 0
    },
    paid: {
      type: Boolean,
      default: false
    },
    paidAt: Date,
    paymentMethod: String,
    receiptNumber: String,
    waivedAmount: {
      type: Number,
      default: 0
    },
    waivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    waivedReason: String
  },
  bookCondition: {
    atBorrow: {
      type: String,
      enum: ['New', 'Good', 'Fair', 'Poor', 'Damaged'],
      required: true
    },
    atReturn: {
      type: String,
      enum: ['New', 'Good', 'Fair', 'Poor', 'Damaged', 'Lost']
    },
    damageNotes: String,
    damageCharge: {
      type: Number,
      default: 0
    }
  },
  notes: {
    type: String,
    maxlength: 500
  },
  issuedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  returnedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  remindersSent: [{
    sentAt: Date,
    type: {
      type: String,
      enum: ['DueSoon', 'Overdue', 'Fine']
    },
    channel: {
      type: String,
      enum: ['Email', 'SMS', 'InApp']
    }
  }],
  metadata: {
    borrowingMethod: {
      type: String,
      enum: ['InPerson', 'Online', 'SelfCheckout'],
      default: 'InPerson'
    },
    returnMethod: {
      type: String,
      enum: ['InPerson', 'DropBox', 'SelfCheckout']
    },
    ipAddress: String,
    userAgent: String,
    location: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for performance
borrowingRecordSchema.index({ organizationId: 1, userId: 1, status: 1 });
borrowingRecordSchema.index({ organizationId: 1, bookId: 1, status: 1 });
borrowingRecordSchema.index({ organizationId: 1, dueDate: 1, status: 1 });
borrowingRecordSchema.index({ organizationId: 1, 'fine.paid': 1, 'fine.amount': 1 });

// Virtual for days borrowed
borrowingRecordSchema.virtual('daysBorrowed').get(function() {
  const endDate = this.returnDate || new Date();
  return Math.floor((endDate - this.borrowDate) / (1000 * 60 * 60 * 24));
});

// Virtual for days overdue
borrowingRecordSchema.virtual('daysOverdue').get(function() {
  if (this.status !== 'Borrowed' && this.status !== 'Overdue') return 0;
  const today = new Date();
  if (today <= this.dueDate) return 0;
  return Math.floor((today - this.dueDate) / (1000 * 60 * 60 * 24));
});

// Virtual for total amount due
borrowingRecordSchema.virtual('totalAmountDue').get(function() {
  const fineAmount = this.fine.amount - this.fine.waivedAmount;
  const damageCharge = this.bookCondition.damageCharge || 0;
  return fineAmount + damageCharge;
});

// Pre-save hook to calculate fines
borrowingRecordSchema.pre('save', async function(next) {
  if (this.status === 'Borrowed' || this.status === 'Overdue') {
    const daysOverdue = this.daysOverdue;
    if (daysOverdue > 0) {
      const Book = mongoose.model('Book');
      const book = await Book.findById(this.bookId);
      if (book) {
        this.fine.amount = daysOverdue * (book.finePerDay || 1);
        this.status = 'Overdue';
      }
    }
  }
  next();
});

// Method to renew borrowing
borrowingRecordSchema.methods.renew = async function(renewedBy, additionalDays = 14) {
  if (this.renewalCount >= 3) {
    throw new Error('Maximum renewal limit reached');
  }

  if (this.status === 'Overdue') {
    throw new Error('Cannot renew overdue books. Please return and pay fines first.');
  }

  const Book = mongoose.model('Book');
  const book = await Book.findById(this.bookId);

  // Check if book has reservations
  if (book.reservations.some(r => r.status === 'Active')) {
    throw new Error('Cannot renew. This book has active reservations.');
  }

  const previousDueDate = this.dueDate;
  const newDueDate = new Date(this.dueDate.getTime() + additionalDays * 24 * 60 * 60 * 1000);

  this.renewalHistory.push({
    renewedAt: new Date(),
    previousDueDate,
    newDueDate,
    renewedBy
  });

  this.dueDate = newDueDate;
  this.renewalCount += 1;

  await this.save();
  return this;
};

// Method to return book
borrowingRecordSchema.methods.returnBook = async function(returnedTo, condition, notes) {
  if (this.status === 'Returned') {
    throw new Error('Book already returned');
  }

  const Book = mongoose.model('Book');
  const book = await Book.findById(this.bookId);

  if (!book) {
    throw new Error('Book not found');
  }

  this.returnDate = new Date();
  this.status = 'Returned';
  this.returnedTo = returnedTo;
  this.bookCondition.atReturn = condition;

  if (notes) {
    this.notes = notes;
  }

  // Calculate damage charge if applicable
  const conditionValues = { 'New': 5, 'Good': 4, 'Fair': 3, 'Poor': 2, 'Damaged': 1, 'Lost': 0 };
  const borrowConditionValue = conditionValues[this.bookCondition.atBorrow];
  const returnConditionValue = conditionValues[condition];

  if (returnConditionValue < borrowConditionValue) {
    const damageLevels = borrowConditionValue - returnConditionValue;
    this.bookCondition.damageCharge = damageLevels * (book.replacementCost * 0.2 || 10);
  }

  // Update book availability
  book.availableCopies += 1;
  await book.save();

  await this.save();
  return this;
};

// Method to mark as lost
borrowingRecordSchema.methods.markAsLost = async function(notes) {
  const Book = mongoose.model('Book');
  const book = await Book.findById(this.bookId);

  if (!book) {
    throw new Error('Book not found');
  }

  this.status = 'Lost';
  this.bookCondition.atReturn = 'Lost';
  this.bookCondition.damageCharge = book.replacementCost || book.price?.amount || 50;
  if (notes) {
    this.notes = notes;
  }

  await this.save();
  return this;
};

// Static method to get user's borrowing history
borrowingRecordSchema.statics.getUserHistory = async function(organizationId, userId, options = {}) {
  const { status, page = 1, limit = 20 } = options;

  const filter = {
    organizationId,
    userId
  };

  if (status) filter.status = status;

  const skip = (page - 1) * limit;

  const [records, total] = await Promise.all([
    this.find(filter)
      .populate('bookId', 'title isbn authors coverImage')
      .sort({ borrowDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    this.countDocuments(filter)
  ]);

  return {
    records,
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit
    }
  };
};

// Static method to get overdue records
borrowingRecordSchema.statics.getOverdueRecords = async function(organizationId) {
  return this.find({
    organizationId,
    status: { $in: ['Borrowed', 'Overdue'] },
    dueDate: { $lt: new Date() }
  })
  .populate('bookId', 'title isbn')
  .populate('userId', 'firstName lastName email')
  .lean();
};

// Static method to send reminders
borrowingRecordSchema.statics.sendReminders = async function(organizationId) {
  const twoDaysFromNow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

  // Due soon reminders
  const dueSoon = await this.find({
    organizationId,
    status: 'Borrowed',
    dueDate: {
      $gte: new Date(),
      $lte: twoDaysFromNow
    },
    'remindersSent.type': { $ne: 'DueSoon' }
  }).populate('userId bookId');

  // Overdue reminders
  const overdue = await this.find({
    organizationId,
    status: { $in: ['Borrowed', 'Overdue'] },
    dueDate: { $lt: new Date() },
    $or: [
      { 'remindersSent.type': { $ne: 'Overdue' } },
      { 'remindersSent.sentAt': { $lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }
    ]
  }).populate('userId bookId');

  return { dueSoon, overdue };
};

module.exports = mongoose.model('BorrowingRecord', borrowingRecordSchema);