const mongoose = require('mongoose');

const feeCategorySchema = new mongoose.Schema({
  categoryId: {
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
  name: {
    type: String,
    required: true,
    trim: true,
    maxLength: 100
  },
  description: {
    type: String,
    trim: true,
    maxLength: 500
  },
  category: {
    type: String,
    required: true,
    enum: ['academic', 'transport', 'library', 'laboratory', 'sports', 'hostel', 'uniform', 'books', 'activities', 'examination', 'development', 'admission', 'miscellaneous', 'other'],
    index: true
  },
  code: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    maxLength: 10
  },
  glCode: {
    type: String,
    trim: true,
    maxLength: 20
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  frequency: {
    type: String,
    enum: ['one-time', 'monthly', 'quarterly', 'semester', 'annual', 'custom'],
    default: 'one-time'
  },
  dueDate: {
    type: Date
  },
  dueDateSettings: {
    dayOfMonth: {
      type: Number,
      min: 1,
      max: 31
    },
    monthsInAdvance: {
      type: Number,
      default: 0
    },
    reminderDays: {
      type: Number,
      default: 7
    }
  },
  applicableGrades: [{
    type: String
  }],
  applicableAcademicYears: [{
    type: String
  }],
  fineSettings: {
    applicable: {
      type: Boolean,
      default: false
    },
    type: {
      type: String,
      enum: ['fixed', 'percentage', 'daily'],
      default: 'fixed'
    },
    amount: {
      type: Number,
      default: 0
    },
    maxAmount: {
      type: Number
    },
    gracePeriod: {
      type: Number,
      default: 0
    }
  },
  discountSettings: {
    allowDiscount: {
      type: Boolean,
      default: true
    },
    maxDiscountPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    earlyPaymentDiscount: {
      type: Number,
      default: 0
    },
    earlyPaymentDays: {
      type: Number,
      default: 0
    }
  },
  taxApplicable: {
    type: Boolean,
    default: false
  },
  taxPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  taxDetails: {
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    hsnCode: String,
    sacCode: String
  },
  isRefundable: {
    type: Boolean,
    default: true
  },
  refundPolicy: {
    type: String,
    maxLength: 1000
  },
  isOptional: {
    type: Boolean,
    default: false
  },
  isMandatory: {
    type: Boolean,
    default: true
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  displayOrder: {
    type: Number,
    default: 0
  },
  metadata: {
    color: {
      type: String,
      default: '#3B82F6'
    },
    icon: String,
    tags: [String]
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
feeCategorySchema.index({ organizationId: 1, branchId: 1 });
feeCategorySchema.index({ organizationId: 1, category: 1, isActive: 1 });
feeCategorySchema.index({ code: 1, organizationId: 1 }, { unique: true });
feeCategorySchema.index({ displayOrder: 1, isActive: 1 });

// Virtual for full category display name
feeCategorySchema.virtual('displayName').get(function() {
  return `${this.code} - ${this.name}`;
});

// Pre-save middleware to generate categoryId and code
feeCategorySchema.pre('save', function(next) {
  if (this.isNew && !this.categoryId) {
    this.categoryId = `${this.organizationId}-${this.branchId}-CAT-${Date.now()}`;
  }

  if (this.isNew && !this.code) {
    // Generate code from name (first 6 characters, uppercase, remove spaces)
    this.code = this.name.replace(/\s+/g, '').substring(0, 6).toUpperCase();
  }

  next();
});

// Static methods
feeCategorySchema.statics.findByOrganization = function(organizationId, filters = {}) {
  return this.find({
    organizationId,
    isActive: true,
    ...filters
  }).sort({ displayOrder: 1, name: 1 });
};

feeCategorySchema.statics.findByBranch = function(organizationId, branchId, filters = {}) {
  return this.find({
    organizationId,
    branchId,
    isActive: true,
    ...filters
  }).sort({ displayOrder: 1, name: 1 });
};

feeCategorySchema.statics.findByCategory = function(organizationId, category, filters = {}) {
  return this.find({
    organizationId,
    category,
    isActive: true,
    ...filters
  }).sort({ displayOrder: 1, name: 1 });
};

// Instance methods
feeCategorySchema.methods.deactivate = function(userId) {
  this.isActive = false;
  this.updatedBy = userId;
  return this.save();
};

feeCategorySchema.methods.activate = function(userId) {
  this.isActive = true;
  this.updatedBy = userId;
  return this.save();
};

module.exports = mongoose.model('FeeCategory', feeCategorySchema);