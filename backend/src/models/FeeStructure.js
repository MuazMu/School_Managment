const mongoose = require('mongoose');

const feeStructureSchema = new mongoose.Schema({
  structureId: {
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
    trim: true
  },
  academicYear: {
    type: String,
    required: true,
    index: true
  },
  applicableFor: {
    grades: [{
      type: String,
      required: true
    }],
    sections: [String],
    studentTypes: [{
      type: String,
      enum: ['new', 'existing', 'transfer', 'scholarship', 'all'],
      default: 'all'
    }],
    admissionTypes: [{
      type: String,
      enum: ['regular', 'management', 'nri', 'sports', 'all'],
      default: 'all'
    }]
  },
  feeComponents: [{
    feeCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FeeCategory',
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    isMandatory: {
      type: Boolean,
      default: true
    },
    installmentOptions: [{
      installmentNumber: Number,
      percentage: Number,
      amount: Number,
      dueDate: Date,
      description: String
    }],
    earlyPaymentDiscount: {
      enabled: Boolean,
      percentage: Number,
      validUntil: Date
    },
    latePaymentFine: {
      enabled: Boolean,
      type: {
        type: String,
        enum: ['fixed', 'percentage', 'daily']
      },
      amount: Number,
      percentage: Number,
      gracePeriodDays: Number,
      maxFine: Number
    }
  }],
  paymentSchedule: {
    type: {
      type: String,
      enum: ['one-time', 'installments', 'monthly', 'quarterly', 'custom'],
      default: 'one-time'
    },
    installments: [{
      installmentNumber: Number,
      name: String,
      percentage: Number,
      dueDate: Date,
      amount: Number,
      components: [{
        feeCategory: mongoose.Schema.Types.ObjectId,
        amount: Number
      }]
    }]
  },
  discountSchemes: [{
    name: String,
    type: {
      type: String,
      enum: ['sibling', 'merit', 'need_based', 'early_bird', 'staff', 'other']
    },
    discountType: {
      type: String,
      enum: ['percentage', 'fixed']
    },
    value: Number,
    maxDiscount: Number,
    criteria: String,
    validFrom: Date,
    validTo: Date,
    autoApply: Boolean
  }],
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  effectiveFrom: {
    type: Date,
    required: true
  },
  effectiveTo: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  approvalStatus: {
    type: String,
    enum: ['draft', 'pending_approval', 'approved', 'rejected'],
    default: 'draft'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: Date,
  rejectionReason: String,
  notes: String,
  tags: [String],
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

// Indexes
feeStructureSchema.index({ organizationId: 1, academicYear: 1 });
feeStructureSchema.index({ organizationId: 1, branchId: 1, academicYear: 1 });
feeStructureSchema.index({ organizationId: 1, 'applicableFor.grades': 1 });
feeStructureSchema.index({ approvalStatus: 1, isActive: 1 });

// Virtual for fee categories population
feeStructureSchema.virtual('categories', {
  ref: 'FeeCategory',
  localField: 'feeComponents.feeCategory',
  foreignField: '_id'
});

// Pre-save middleware to calculate total amount
feeStructureSchema.pre('save', function(next) {
  if (this.feeComponents && this.feeComponents.length > 0) {
    this.totalAmount = this.feeComponents
      .filter(comp => comp.isMandatory)
      .reduce((sum, comp) => sum + comp.amount, 0);
  }

  // Generate structureId if not provided
  if (this.isNew && !this.structureId) {
    const year = this.academicYear.replace(/[^0-9]/g, '');
    this.structureId = `FS-${this.branchId}-${year}-${Date.now().toString().slice(-6)}`;
  }

  next();
});

// Method to calculate fee for a student
feeStructureSchema.methods.calculateStudentFee = function(studentType = 'existing', discounts = []) {
  let totalFee = 0;
  let mandatoryFee = 0;
  let optionalFee = 0;
  let discountAmount = 0;
  const feeBreakdown = [];

  // Calculate base fees
  this.feeComponents.forEach(component => {
    if (component.isMandatory) {
      mandatoryFee += component.amount;
    } else {
      optionalFee += component.amount;
    }

    feeBreakdown.push({
      category: component.feeCategory,
      amount: component.amount,
      isMandatory: component.isMandatory
    });
  });

  totalFee = mandatoryFee + optionalFee;

  // Apply discounts
  discounts.forEach(discountCode => {
    const scheme = this.discountSchemes.find(s =>
      s.autoApply && s.type === discountCode &&
      (!s.validFrom || s.validFrom <= new Date()) &&
      (!s.validTo || s.validTo >= new Date())
    );

    if (scheme) {
      if (scheme.discountType === 'percentage') {
        const discount = (totalFee * scheme.value) / 100;
        discountAmount += Math.min(discount, scheme.maxDiscount || discount);
      } else {
        discountAmount += scheme.value;
      }
    }
  });

  return {
    mandatoryFee,
    optionalFee,
    totalFee,
    discountAmount,
    netAmount: totalFee - discountAmount,
    feeBreakdown
  };
};

// Method to get installment schedule
feeStructureSchema.methods.getInstallmentSchedule = function() {
  if (this.paymentSchedule.type === 'one-time') {
    return [{
      installmentNumber: 1,
      name: 'Full Payment',
      amount: this.totalAmount,
      dueDate: this.paymentSchedule.installments[0]?.dueDate || this.effectiveFrom,
      percentage: 100
    }];
  }

  return this.paymentSchedule.installments.map(inst => ({
    installmentNumber: inst.installmentNumber,
    name: inst.name,
    amount: inst.amount || (this.totalAmount * inst.percentage / 100),
    dueDate: inst.dueDate,
    percentage: inst.percentage
  }));
};

// Method to check if structure is applicable for a student
feeStructureSchema.methods.isApplicableForStudent = function(grade, section, studentType, admissionType) {
  const { grades, sections, studentTypes, admissionTypes } = this.applicableFor;

  // Check grade
  if (!grades.includes(grade)) {
    return false;
  }

  // Check section (if specified)
  if (sections && sections.length > 0 && !sections.includes(section)) {
    return false;
  }

  // Check student type
  if (studentTypes && studentTypes.length > 0 &&
      !studentTypes.includes('all') &&
      !studentTypes.includes(studentType)) {
    return false;
  }

  // Check admission type
  if (admissionTypes && admissionTypes.length > 0 &&
      !admissionTypes.includes('all') &&
      !admissionTypes.includes(admissionType)) {
    return false;
  }

  // Check if active and within valid dates
  if (!this.isActive) {
    return false;
  }

  const now = new Date();
  if (this.effectiveFrom > now) {
    return false;
  }

  if (this.effectiveTo && this.effectiveTo < now) {
    return false;
  }

  return this.approvalStatus === 'approved';
};

// Static method to find applicable fee structure for a student
feeStructureSchema.statics.findApplicableStructure = async function(
  organizationId,
  branchId,
  academicYear,
  grade,
  section,
  studentType = 'existing',
  admissionType = 'regular'
) {
  const structures = await this.find({
    organizationId,
    branchId,
    academicYear,
    isActive: true,
    approvalStatus: 'approved',
    'applicableFor.grades': grade
  }).populate('feeComponents.feeCategory');

  // Find the most specific structure
  for (const structure of structures) {
    if (structure.isApplicableForStudent(grade, section, studentType, admissionType)) {
      return structure;
    }
  }

  return null;
};

// Static method to clone fee structure for new academic year
feeStructureSchema.statics.cloneForNewYear = async function(structureId, newAcademicYear, userId) {
  const original = await this.findOne({ structureId });

  if (!original) {
    throw new Error('Original fee structure not found');
  }

  const cloned = new this({
    organizationId: original.organizationId,
    branchId: original.branchId,
    name: `${original.name} - ${newAcademicYear}`,
    academicYear: newAcademicYear,
    applicableFor: original.applicableFor,
    feeComponents: original.feeComponents,
    paymentSchedule: original.paymentSchedule,
    discountSchemes: original.discountSchemes,
    effectiveFrom: new Date(),
    isActive: false,
    approvalStatus: 'draft',
    notes: `Cloned from ${original.name} (${original.academicYear})`,
    createdBy: userId
  });

  return cloned.save();
};

const FeeStructure = mongoose.model('FeeStructure', feeStructureSchema);
module.exports = FeeStructure;