const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },

  // Basic Information
  name: {
    type: String,
    required: true,
    trim: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['main', 'branch', 'satellite', 'virtual'],
    default: 'branch'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'pending', 'suspended'],
    default: 'active'
  },

  // Contact Information
  contact: {
    phone: {
      primary: String,
      secondary: String,
      fax: String
    },
    email: {
      primary: String,
      secondary: String,
      support: String
    },
    website: String
  },

  // Address
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    postalCode: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    },
    timezone: {
      type: String,
      default: 'UTC'
    }
  },

  // Administrative Information
  administration: {
    principalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    vicePrincipalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    administratorIds: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    departmentHeads: [{
      departmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department'
      },
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    }]
  },

  // Academic Information
  academic: {
    levels: [{
      type: String,
      enum: ['kindergarten', 'elementary', 'middle', 'high', 'college', 'university']
    }],
    grades: [{
      level: Number,
      name: String,
      sections: Number
    }],
    academicYear: {
      start: Date,
      end: Date,
      terms: [{
        name: String,
        start: Date,
        end: Date
      }]
    },
    curriculum: {
      type: String,
      enum: ['national', 'international', 'custom', 'hybrid']
    },
    language: {
      primary: String,
      secondary: [String]
    }
  },

  // Capacity and Statistics
  capacity: {
    maxStudents: Number,
    currentStudents: Number,
    maxTeachers: Number,
    currentTeachers: Number,
    maxClasses: Number,
    currentClasses: Number,
    maxClassSize: Number,
    averageClassSize: Number
  },

  // Facilities
  facilities: [{
    name: String,
    type: {
      type: String,
      enum: ['classroom', 'lab', 'library', 'sports', 'cafeteria', 'auditorium', 'office', 'other']
    },
    capacity: Number,
    equipment: [String],
    availability: {
      type: String,
      enum: ['available', 'occupied', 'maintenance', 'reserved']
    },
    bookingEnabled: Boolean
  }],

  // Operating Hours
  operatingHours: {
    regular: [{
      day: {
        type: Number,
        min: 0,
        max: 6
      },
      open: String, // "HH:MM"
      close: String, // "HH:MM"
      isOpen: Boolean
    }],
    holidays: [{
      date: Date,
      name: String,
      recurring: Boolean
    }],
    specialHours: [{
      date: Date,
      open: String,
      close: String,
      reason: String
    }]
  },

  // Financial Information
  financial: {
    bankAccount: {
      bankName: String,
      accountNumber: String,
      accountName: String,
      routingNumber: String,
      swift: String
    },
    budget: {
      annual: Number,
      allocated: Number,
      spent: Number,
      currency: String
    },
    feeStructure: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FeeStructure'
    },
    paymentMethods: [{
      type: String,
      enum: ['cash', 'check', 'bank_transfer', 'credit_card', 'debit_card', 'online', 'mobile']
    }]
  },

  // Settings and Configuration
  settings: {
    autoEnrollment: Boolean,
    requireApproval: Boolean,
    allowTransfers: Boolean,
    enableOnlineClasses: Boolean,
    enableParentPortal: Boolean,
    enableStudentPortal: Boolean,
    customSettings: mongoose.Schema.Types.Mixed
  },

  // Integration Settings
  integration: {
    syncWithMain: Boolean,
    syncInterval: Number, // in minutes
    lastSync: Date,
    apiEndpoint: String,
    apiKey: String,
    webhookUrl: String
  },

  // Performance Metrics
  metrics: {
    academicPerformance: {
      averageGrade: Number,
      passRate: Number,
      topPerformers: Number
    },
    attendance: {
      averageDaily: Number,
      averageMonthly: Number,
      averageYearly: Number
    },
    satisfaction: {
      studentRating: Number,
      parentRating: Number,
      teacherRating: Number
    },
    financial: {
      revenueThisMonth: Number,
      revenueThisYear: Number,
      outstandingFees: Number,
      collectionRate: Number
    }
  },

  // Documents
  documents: [{
    name: String,
    type: String,
    url: String,
    uploadedBy: mongoose.Schema.Types.ObjectId,
    uploadedAt: Date,
    size: Number
  }],

  // Notifications
  notifications: {
    email: {
      enabled: Boolean,
      recipients: [String]
    },
    sms: {
      enabled: Boolean,
      recipients: [String]
    },
    pushNotifications: {
      enabled: Boolean
    }
  },

  // Compliance
  compliance: {
    licenses: [{
      type: String,
      number: String,
      issuedBy: String,
      issuedDate: Date,
      expiryDate: Date,
      status: String
    }],
    certifications: [{
      name: String,
      authority: String,
      date: Date,
      expiryDate: Date,
      documentUrl: String
    }],
    inspections: [{
      type: String,
      date: Date,
      inspector: String,
      result: String,
      reportUrl: String,
      nextScheduled: Date
    }]
  },

  // Parent Branch Relationship
  parentBranch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  },
  childBranches: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch'
  }],

  // Custom Fields
  customFields: mongoose.Schema.Types.Mixed,

  // Metadata
  metadata: {
    createdAt: {
      type: Date,
      default: Date.now
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    updatedAt: {
      type: Date,
      default: Date.now
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    version: {
      type: Number,
      default: 1
    }
  },

  isDeleted: {
    type: Boolean,
    default: false
  }
});

// Indexes
branchSchema.index({ organizationId: 1, code: 1 }, { unique: true });
branchSchema.index({ organizationId: 1, status: 1 });
branchSchema.index({ 'address.city': 1, 'address.state': 1 });
branchSchema.index({ 'administration.principalId': 1 });
branchSchema.index({ isDeleted: 1 });

// Virtual for full address
branchSchema.virtual('fullAddress').get(function() {
  const addr = this.address;
  return [addr.street, addr.city, addr.state, addr.country, addr.postalCode]
    .filter(Boolean)
    .join(', ');
});

// Instance Methods
branchSchema.methods.isOperatingNow = function() {
  const now = new Date();
  const day = now.getDay();
  const currentTime = now.toTimeString().substring(0, 5);

  const todaySchedule = this.operatingHours.regular.find(h => h.day === day);
  if (!todaySchedule || !todaySchedule.isOpen) return false;

  return currentTime >= todaySchedule.open && currentTime <= todaySchedule.close;
};

branchSchema.methods.getCapacityPercentage = function() {
  if (!this.capacity.maxStudents) return 0;
  return (this.capacity.currentStudents / this.capacity.maxStudents) * 100;
};

branchSchema.methods.canEnrollStudents = function(count = 1) {
  return this.capacity.currentStudents + count <= this.capacity.maxStudents;
};

branchSchema.methods.updateMetrics = async function() {
  // This would typically calculate real metrics from related data
  const Student = mongoose.model('Student');
  const Teacher = mongoose.model('Teacher');
  const Class = mongoose.model('Class');

  this.capacity.currentStudents = await Student.countDocuments({
    branchId: this._id,
    status: 'active'
  });

  this.capacity.currentTeachers = await Teacher.countDocuments({
    branchId: this._id,
    status: 'active'
  });

  this.capacity.currentClasses = await Class.countDocuments({
    branchId: this._id,
    isActive: true
  });

  await this.save();
  return this;
};

// Static Methods
branchSchema.statics.findByCode = function(code, organizationId) {
  return this.findOne({
    code: code.toUpperCase(),
    organizationId,
    isDeleted: false
  });
};

branchSchema.statics.getActiveBranches = function(organizationId) {
  return this.find({
    organizationId,
    status: 'active',
    isDeleted: false
  }).sort({ name: 1 });
};

branchSchema.statics.getBranchHierarchy = async function(organizationId) {
  const branches = await this.find({
    organizationId,
    isDeleted: false
  }).lean();

  const buildTree = (parentId = null) => {
    return branches
      .filter(b => String(b.parentBranch) === String(parentId))
      .map(branch => ({
        ...branch,
        children: buildTree(branch._id)
      }));
  };

  return buildTree();
};

// Middleware
branchSchema.pre('save', function(next) {
  if (!this.isNew) {
    this.metadata.updatedAt = new Date();
    this.metadata.version += 1;
  }
  next();
});

// Soft delete instead of actual deletion
branchSchema.pre('remove', function(next) {
  this.isDeleted = true;
  this.status = 'inactive';
  this.save();
  next();
});

const Branch = mongoose.model('Branch', branchSchema);

module.exports = Branch;