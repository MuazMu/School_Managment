const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  isbn: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true,
    validate: {
      validator: function(v) {
        // Validate ISBN-10 or ISBN-13
        const isbn = v.replace(/[-\s]/g, '');
        return isbn.length === 10 || isbn.length === 13;
      },
      message: 'Invalid ISBN format'
    }
  },
  title: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  authors: [{
    type: String,
    required: true,
    trim: true
  }],
  publisher: {
    type: String,
    required: true,
    trim: true
  },
  publishYear: {
    type: Number,
    required: true,
    min: 1000,
    max: new Date().getFullYear() + 1
  },
  edition: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: [
      'Fiction', 'Non-Fiction', 'Science', 'Mathematics', 'History',
      'Geography', 'Literature', 'Technology', 'Arts', 'Reference',
      'Biography', 'Comics', 'Textbook', 'Magazine', 'Newspaper'
    ],
    index: true
  },
  subCategory: {
    type: String,
    trim: true
  },
  language: {
    type: String,
    default: 'English',
    trim: true
  },
  totalCopies: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  },
  availableCopies: {
    type: Number,
    required: true,
    min: 0,
    default: function() {
      return this.totalCopies;
    }
  },
  borrowedCopies: {
    type: Number,
    default: 0,
    min: 0
  },
  location: {
    shelf: {
      type: String,
      required: true,
      trim: true
    },
    row: {
      type: String,
      trim: true
    },
    section: {
      type: String,
      trim: true
    },
    floor: {
      type: String,
      trim: true
    }
  },
  description: {
    type: String,
    trim: true,
    maxlength: 2000
  },
  coverImage: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  pageCount: {
    type: Number,
    min: 1
  },
  price: {
    amount: {
      type: Number,
      min: 0
    },
    currency: {
      type: String,
      default: 'USD'
    }
  },
  replacementCost: {
    type: Number,
    min: 0
  },
  condition: {
    type: String,
    enum: ['New', 'Good', 'Fair', 'Poor', 'Damaged'],
    default: 'Good'
  },
  acquisitionDate: {
    type: Date,
    default: Date.now
  },
  acquisitionMethod: {
    type: String,
    enum: ['Purchase', 'Donation', 'Exchange', 'Gift'],
    default: 'Purchase'
  },
  donor: {
    name: String,
    contact: String
  },
  barcode: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  qrCode: {
    type: String,
    trim: true
  },
  digitalCopy: {
    available: {
      type: Boolean,
      default: false
    },
    url: String,
    format: {
      type: String,
      enum: ['PDF', 'EPUB', 'MOBI', 'HTML']
    }
  },
  reservations: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reservedAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: Date,
    status: {
      type: String,
      enum: ['Active', 'Fulfilled', 'Cancelled', 'Expired'],
      default: 'Active'
    }
  }],
  borrowHistory: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    borrowedAt: Date,
    dueDate: Date,
    returnedAt: Date,
    fine: Number,
    condition: String,
    notes: String
  }],
  ratings: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    review: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  isReference: {
    type: Boolean,
    default: false
  },
  maxBorrowDays: {
    type: Number,
    default: 14,
    min: 1
  },
  finePerDay: {
    type: Number,
    default: 1,
    min: 0
  },
  metadata: {
    timesBorowwed: {
      type: Number,
      default: 0
    },
    totalFinesCollected: {
      type: Number,
      default: 0
    },
    lastBorrowedAt: Date,
    popularityScore: {
      type: Number,
      default: 0
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for performance
bookSchema.index({ organizationId: 1, isbn: 1 });
bookSchema.index({ organizationId: 1, title: 'text', authors: 'text', tags: 'text' });
bookSchema.index({ organizationId: 1, category: 1, isActive: 1 });
bookSchema.index({ organizationId: 1, availableCopies: 1 });
bookSchema.index({ 'reservations.userId': 1, 'reservations.status': 1 });

// Virtual for average rating
bookSchema.virtual('averageRating').get(function() {
  if (!this.ratings || this.ratings.length === 0) return 0;
  const sum = this.ratings.reduce((acc, r) => acc + r.rating, 0);
  return (sum / this.ratings.length).toFixed(1);
});

// Virtual for availability status
bookSchema.virtual('availabilityStatus').get(function() {
  if (this.availableCopies > 0) return 'Available';
  if (this.reservations.some(r => r.status === 'Active')) return 'Reserved';
  return 'Borrowed';
});

// Pre-save hook to update borrowed copies
bookSchema.pre('save', function(next) {
  this.borrowedCopies = this.totalCopies - this.availableCopies;

  // Update popularity score
  const borrowCount = this.metadata.timesBorrowed || 0;
  const avgRating = this.averageRating || 0;
  const recencyFactor = this.metadata.lastBorrowedAt
    ? Math.max(0, 1 - (Date.now() - this.metadata.lastBorrowedAt) / (365 * 24 * 60 * 60 * 1000))
    : 0;

  this.metadata.popularityScore = (borrowCount * 0.4) + (avgRating * 10 * 0.4) + (recencyFactor * 100 * 0.2);

  next();
});

// Method to check availability
bookSchema.methods.checkAvailability = function() {
  return {
    available: this.availableCopies > 0,
    availableCopies: this.availableCopies,
    totalCopies: this.totalCopies,
    nextAvailableDate: this.getNextAvailableDate()
  };
};

// Method to get next available date
bookSchema.methods.getNextAvailableDate = async function() {
  if (this.availableCopies > 0) return new Date();

  const BorrowingRecord = mongoose.model('BorrowingRecord');
  const activeBorrows = await BorrowingRecord.find({
    bookId: this._id,
    status: 'Borrowed'
  }).sort('dueDate');

  if (activeBorrows.length > 0) {
    return activeBorrows[0].dueDate;
  }

  return null;
};

// Method to reserve book
bookSchema.methods.reserve = async function(userId) {
  // Check if user already has active reservation
  const existingReservation = this.reservations.find(
    r => r.userId.toString() === userId.toString() && r.status === 'Active'
  );

  if (existingReservation) {
    throw new Error('You already have an active reservation for this book');
  }

  const reservation = {
    userId,
    reservedAt: new Date(),
    expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days
    status: 'Active'
  };

  this.reservations.push(reservation);
  await this.save();

  return reservation;
};

// Static method to search books
bookSchema.statics.searchBooks = async function(organizationId, query, options = {}) {
  const {
    category,
    author,
    available,
    page = 1,
    limit = 20
  } = options;

  const filter = {
    organizationId,
    isActive: true
  };

  if (query) {
    filter.$text = { $search: query };
  }

  if (category) filter.category = category;
  if (author) filter.authors = { $regex: author, $options: 'i' };
  if (available) filter.availableCopies = { $gt: 0 };

  const skip = (page - 1) * limit;

  const [books, total] = await Promise.all([
    this.find(filter)
      .select('-borrowHistory')
      .sort(query ? { score: { $meta: 'textScore' } } : { title: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    this.countDocuments(filter)
  ]);

  return {
    books,
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit
    }
  };
};

// Static method to get popular books
bookSchema.statics.getPopularBooks = async function(organizationId, limit = 10) {
  return this.find({
    organizationId,
    isActive: true
  })
  .sort({ 'metadata.popularityScore': -1 })
  .limit(limit)
  .select('-borrowHistory')
  .lean();
};

// Static method to get overdue books
bookSchema.statics.getOverdueBooks = async function(organizationId) {
  const BorrowingRecord = mongoose.model('BorrowingRecord');

  return BorrowingRecord.find({
    organizationId,
    status: 'Borrowed',
    dueDate: { $lt: new Date() }
  })
  .populate('bookId', 'title isbn')
  .populate('userId', 'firstName lastName email')
  .lean();
};

module.exports = mongoose.model('Book', bookSchema);