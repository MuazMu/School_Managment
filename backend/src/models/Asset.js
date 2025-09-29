const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  // Organization and Branch Information
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true,
    index: true
  },

  // Asset Identification
  assetId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  barcode: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  serialNumber: {
    type: String,
    trim: true
  },

  // Asset Categories and Types
  category: {
    type: String,
    required: true,
    enum: [
      'furniture',
      'electronics',
      'books',
      'laboratory',
      'sports',
      'vehicles',
      'building',
      'stationery',
      'musical_instruments',
      'art_supplies',
      'cleaning_supplies',
      'safety_equipment',
      'other'
    ],
    index: true
  },
  subCategory: {
    type: String,
    trim: true
  },
  brand: {
    type: String,
    trim: true
  },
  model: {
    type: String,
    trim: true
  },

  // Financial Information
  purchaseInfo: {
    purchaseDate: {
      type: Date
    },
    purchasePrice: {
      type: Number,
      min: 0
    },
    vendor: {
      type: String,
      trim: true
    },
    invoiceNumber: {
      type: String,
      trim: true
    },
    warranty: {
      startDate: Date,
      endDate: Date,
      terms: String
    }
  },

  // Asset Status and Location
  status: {
    type: String,
    required: true,
    enum: [
      'available',
      'assigned',
      'in_use',
      'under_maintenance',
      'damaged',
      'lost',
      'stolen',
      'disposed',
      'retired'
    ],
    default: 'available',
    index: true
  },
  condition: {
    type: String,
    required: true,
    enum: ['excellent', 'good', 'fair', 'poor', 'damaged'],
    default: 'good'
  },
  location: {
    building: {
      type: String,
      trim: true
    },
    floor: {
      type: String,
      trim: true
    },
    room: {
      type: String,
      trim: true
    },
    department: {
      type: String,
      trim: true
    },
    specificLocation: {
      type: String,
      trim: true
    }
  },

  // Assignment Information
  currentAssignment: {
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    assignedType: {
      type: String,
      enum: ['teacher', 'student', 'staff', 'department', 'class', 'event']
    },
    assignedDate: {
      type: Date
    },
    expectedReturnDate: {
      type: Date
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    notes: {
      type: String,
      trim: true
    }
  },

  // Maintenance and Service
  maintenanceSchedule: {
    frequency: {
      type: String,
      enum: ['weekly', 'monthly', 'quarterly', 'semi_annual', 'annual', 'as_needed']
    },
    lastMaintenance: {
      date: Date,
      performedBy: String,
      notes: String,
      cost: Number
    },
    nextMaintenance: {
      type: Date
    }
  },

  // Depreciation
  depreciation: {
    method: {
      type: String,
      enum: ['straight_line', 'declining_balance', 'sum_of_years', 'none'],
      default: 'straight_line'
    },
    usefulLife: {
      type: Number, // in years
      default: 5
    },
    currentValue: {
      type: Number,
      min: 0
    },
    depreciationRate: {
      type: Number,
      min: 0,
      max: 100
    }
  },

  // Physical Specifications
  specifications: {
    dimensions: {
      length: Number,
      width: Number,
      height: Number,
      unit: {
        type: String,
        enum: ['cm', 'inch', 'm', 'ft'],
        default: 'cm'
      }
    },
    weight: {
      value: Number,
      unit: {
        type: String,
        enum: ['kg', 'lbs', 'g'],
        default: 'kg'
      }
    },
    color: String,
    material: String,
    powerRequirements: String,
    operatingConditions: String
  },

  // Images and Documentation
  images: [{
    url: {
      type: String,
      required: true
    },
    description: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  documents: [{
    name: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['manual', 'warranty', 'invoice', 'certificate', 'other']
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],

  // Tags and Labels
  tags: [{
    type: String,
    trim: true
  }],
  customFields: [{
    name: {
      type: String,
      required: true
    },
    value: mongoose.Schema.Types.Mixed,
    type: {
      type: String,
      enum: ['text', 'number', 'date', 'boolean', 'url']
    }
  }],

  // Security and Access
  restrictions: {
    accessLevel: {
      type: String,
      enum: ['public', 'restricted', 'confidential'],
      default: 'public'
    },
    authorizedRoles: [{
      type: String,
      enum: ['super_admin', 'admin', 'teacher', 'staff', 'student']
    }],
    requiresCheckout: {
      type: Boolean,
      default: false
    },
    maxCheckoutDuration: {
      type: Number, // in days
      default: 30
    }
  },

  // Metadata
  metadata: {
    createdAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    updatedAt: {
      type: Date,
      default: Date.now
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },
    deletedAt: Date,
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
});

// Instance Methods
assetSchema.methods.calculateCurrentValue = function() {
  if (!this.purchaseInfo.purchasePrice || !this.purchaseInfo.purchaseDate) {
    return this.purchaseInfo.purchasePrice || 0;
  }

  const purchaseDate = new Date(this.purchaseInfo.purchaseDate);
  const currentDate = new Date();
  const yearsElapsed = (currentDate - purchaseDate) / (1000 * 60 * 60 * 24 * 365);

  if (this.depreciation.method === 'straight_line') {
    const annualDepreciation = this.purchaseInfo.purchasePrice / this.depreciation.usefulLife;
    const totalDepreciation = annualDepreciation * yearsElapsed;
    return Math.max(0, this.purchaseInfo.purchasePrice - totalDepreciation);
  }

  if (this.depreciation.method === 'declining_balance') {
    const rate = this.depreciation.depreciationRate / 100;
    return this.purchaseInfo.purchasePrice * Math.pow(1 - rate, yearsElapsed);
  }

  return this.purchaseInfo.purchasePrice;
};

assetSchema.methods.isAvailableForAssignment = function() {
  return ['available', 'in_use'].includes(this.status) &&
         !this.currentAssignment.assignedTo;
};

assetSchema.methods.needsMaintenance = function() {
  if (!this.maintenanceSchedule.nextMaintenance) return false;
  return new Date() >= this.maintenanceSchedule.nextMaintenance;
};

assetSchema.methods.isUnderWarranty = function() {
  if (!this.purchaseInfo.warranty || !this.purchaseInfo.warranty.endDate) {
    return false;
  }
  return new Date() <= this.purchaseInfo.warranty.endDate;
};

// Static Methods
assetSchema.statics.generateAssetId = async function(organizationId, category) {
  const categoryCode = category.substring(0, 3).toUpperCase();
  const year = new Date().getFullYear();

  const count = await this.countDocuments({
    organizationId,
    category,
    'metadata.createdAt': {
      $gte: new Date(year, 0, 1),
      $lt: new Date(year + 1, 0, 1)
    }
  });

  const sequence = (count + 1).toString().padStart(4, '0');
  return `AST-${categoryCode}-${year}-${sequence}`;
};

assetSchema.statics.getAssetsByLocation = function(organizationId, location) {
  const query = {
    organizationId,
    'metadata.isDeleted': false
  };

  if (location.building) query['location.building'] = location.building;
  if (location.floor) query['location.floor'] = location.floor;
  if (location.room) query['location.room'] = location.room;
  if (location.department) query['location.department'] = location.department;

  return this.find(query);
};

assetSchema.statics.getAssetsByStatus = function(organizationId, status) {
  return this.find({
    organizationId,
    status,
    'metadata.isDeleted': false
  });
};

// Pre-save middleware
assetSchema.pre('save', function(next) {
  if (!this.isNew) {
    this.metadata.updatedAt = new Date();
  }

  // Calculate current value
  this.depreciation.currentValue = this.calculateCurrentValue();

  // Update next maintenance date
  if (this.maintenanceSchedule.frequency && this.maintenanceSchedule.lastMaintenance?.date) {
    const lastMaintenance = new Date(this.maintenanceSchedule.lastMaintenance.date);
    let nextMaintenance;

    switch (this.maintenanceSchedule.frequency) {
      case 'weekly':
        nextMaintenance = new Date(lastMaintenance.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
      case 'monthly':
        nextMaintenance = new Date(lastMaintenance);
        nextMaintenance.setMonth(nextMaintenance.getMonth() + 1);
        break;
      case 'quarterly':
        nextMaintenance = new Date(lastMaintenance);
        nextMaintenance.setMonth(nextMaintenance.getMonth() + 3);
        break;
      case 'semi_annual':
        nextMaintenance = new Date(lastMaintenance);
        nextMaintenance.setMonth(nextMaintenance.getMonth() + 6);
        break;
      case 'annual':
        nextMaintenance = new Date(lastMaintenance);
        nextMaintenance.setFullYear(nextMaintenance.getFullYear() + 1);
        break;
    }

    if (nextMaintenance) {
      this.maintenanceSchedule.nextMaintenance = nextMaintenance;
    }
  }

  next();
});

// Indexes
assetSchema.index({ organizationId: 1, branchId: 1 });
assetSchema.index({ organizationId: 1, category: 1 });
assetSchema.index({ organizationId: 1, status: 1 });
assetSchema.index({ organizationId: 1, 'currentAssignment.assignedTo': 1 });
assetSchema.index({ organizationId: 1, 'location.department': 1 });
assetSchema.index({ organizationId: 1, 'metadata.createdAt': -1 });
assetSchema.index({ organizationId: 1, name: 'text', description: 'text' });

const Asset = mongoose.model('Asset', assetSchema);

module.exports = Asset;