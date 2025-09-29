const mongoose = require('mongoose');

const supplySchema = new mongoose.Schema({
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

  // Supply Identification
  supplyId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  description: {
    type: String,
    trim: true
  },
  sku: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  barcode: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },

  // Category and Classification
  category: {
    type: String,
    required: true,
    enum: [
      'stationery',
      'cleaning',
      'medical',
      'laboratory',
      'office',
      'teaching',
      'maintenance',
      'cafeteria',
      'sports',
      'arts',
      'technology',
      'safety',
      'other'
    ],
    index: true
  },
  subCategory: {
    type: String,
    trim: true
  },

  // Inventory Details
  inventory: {
    unit: {
      type: String,
      required: true,
      enum: ['piece', 'box', 'pack', 'carton', 'roll', 'bottle', 'can', 'bag', 'kg', 'g', 'l', 'ml', 'm', 'cm', 'dozen', 'ream', 'set'],
      default: 'piece'
    },
    currentStock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      index: true
    },
    minimumStock: {
      type: Number,
      required: true,
      min: 0,
      default: 10
    },
    maximumStock: {
      type: Number,
      min: 0,
      default: 100
    },
    reorderLevel: {
      type: Number,
      min: 0,
      default: 20
    },
    reorderQuantity: {
      type: Number,
      min: 0,
      default: 50
    },
    reservedStock: {
      type: Number,
      min: 0,
      default: 0
    },
    availableStock: {
      type: Number,
      min: 0,
      default: 0
    }
  },

  // Financial Information
  financial: {
    unitCost: {
      type: Number,
      min: 0,
      required: true
    },
    sellingPrice: {
      type: Number,
      min: 0
    },
    taxRate: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    currency: {
      type: String,
      default: 'USD'
    },
    totalValue: {
      type: Number,
      min: 0,
      default: 0
    }
  },

  // Supplier Information
  supplier: {
    name: {
      type: String,
      trim: true
    },
    contactPerson: {
      type: String,
      trim: true
    },
    phone: {
      type: String,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    },
    leadTime: {
      type: Number,
      min: 0,
      default: 7,
      comment: 'Lead time in days'
    },
    supplierCode: {
      type: String,
      trim: true
    }
  },

  // Storage Information
  storage: {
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
      shelf: {
        type: String,
        trim: true
      },
      bin: {
        type: String,
        trim: true
      }
    },
    conditions: {
      temperature: {
        min: Number,
        max: Number,
        unit: {
          type: String,
          enum: ['C', 'F'],
          default: 'C'
        }
      },
      humidity: {
        min: Number,
        max: Number
      },
      specialRequirements: [String]
    }
  },

  // Status and Tracking
  status: {
    type: String,
    enum: ['active', 'inactive', 'discontinued', 'out_of_stock', 'low_stock', 'overstocked'],
    default: 'active',
    index: true
  },
  expiryTracking: {
    isPerishable: {
      type: Boolean,
      default: false
    },
    batches: [{
      batchNumber: String,
      quantity: Number,
      manufacturingDate: Date,
      expiryDate: Date,
      status: {
        type: String,
        enum: ['fresh', 'near_expiry', 'expired'],
        default: 'fresh'
      }
    }]
  },

  // Usage Tracking
  usage: {
    averageMonthlyConsumption: {
      type: Number,
      min: 0,
      default: 0
    },
    lastRestockDate: Date,
    lastIssuedDate: Date,
    consumptionTrend: {
      type: String,
      enum: ['increasing', 'stable', 'decreasing'],
      default: 'stable'
    }
  },

  // Transaction History (Last 10 transactions)
  recentTransactions: [{
    type: {
      type: String,
      enum: ['receipt', 'issue', 'adjustment', 'transfer', 'return']
    },
    quantity: Number,
    date: Date,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reference: String,
    notes: String
  }],

  // Images and Documents
  media: {
    images: [{
      url: String,
      caption: String,
      uploadedAt: Date,
      uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    }],
    documents: [{
      name: String,
      url: String,
      type: String,
      uploadedAt: Date,
      uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    }]
  },

  // Audit Trail
  audit: {
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: Date
  },

  // Custom Fields
  customFields: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },

  // Metadata
  metadata: {
    notes: String,
    tags: [String],
    isDeleted: {
      type: Boolean,
      default: false
    },
    deletedAt: Date,
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
supplySchema.index({ organizationId: 1, branchId: 1, category: 1 });
supplySchema.index({ organizationId: 1, status: 1 });
supplySchema.index({ organizationId: 1, 'inventory.currentStock': 1 });
supplySchema.index({ name: 'text', description: 'text' });
supplySchema.index({ 'supplier.name': 1 });
supplySchema.index({ 'metadata.isDeleted': 1 });

// Virtual for available stock calculation
supplySchema.virtual('inventory.calculatedAvailableStock').get(function() {
  return this.inventory.currentStock - this.inventory.reservedStock;
});

// Virtual for stock status
supplySchema.virtual('stockStatus').get(function() {
  const current = this.inventory.currentStock;
  const min = this.inventory.minimumStock;
  const max = this.inventory.maximumStock;
  const reorder = this.inventory.reorderLevel;

  if (current === 0) return 'out_of_stock';
  if (current < min) return 'critical';
  if (current <= reorder) return 'low';
  if (current > max) return 'overstocked';
  return 'optimal';
});

// Virtual for total value
supplySchema.virtual('calculatedTotalValue').get(function() {
  return this.inventory.currentStock * this.financial.unitCost;
});

// Pre-save middleware
supplySchema.pre('save', async function(next) {
  // Generate supply ID if not exists
  if (!this.supplyId) {
    const prefix = 'SUP';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.supplyId = `${prefix}-${timestamp}-${random}`;
  }

  // Calculate available stock
  this.inventory.availableStock = this.inventory.currentStock - this.inventory.reservedStock;

  // Calculate total value
  this.financial.totalValue = this.inventory.currentStock * this.financial.unitCost;

  // Update status based on stock levels
  if (this.inventory.currentStock === 0) {
    this.status = 'out_of_stock';
  } else if (this.inventory.currentStock < this.inventory.minimumStock) {
    this.status = 'low_stock';
  } else if (this.inventory.currentStock > this.inventory.maximumStock) {
    this.status = 'overstocked';
  } else if (this.status === 'out_of_stock' || this.status === 'low_stock' || this.status === 'overstocked') {
    this.status = 'active';
  }

  // Check expiry for perishable items
  if (this.expiryTracking.isPerishable && this.expiryTracking.batches.length > 0) {
    const now = new Date();
    const nearExpiryThreshold = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days

    this.expiryTracking.batches.forEach(batch => {
      if (batch.expiryDate) {
        if (batch.expiryDate < now) {
          batch.status = 'expired';
        } else if (batch.expiryDate < nearExpiryThreshold) {
          batch.status = 'near_expiry';
        } else {
          batch.status = 'fresh';
        }
      }
    });
  }

  next();
});

// Method to add stock
supplySchema.methods.addStock = function(quantity, batch = {}) {
  this.inventory.currentStock += quantity;
  this.usage.lastRestockDate = new Date();

  // Add to transaction history
  if (this.recentTransactions.length >= 10) {
    this.recentTransactions.shift();
  }
  this.recentTransactions.push({
    type: 'receipt',
    quantity,
    date: new Date(),
    performedBy: batch.performedBy,
    reference: batch.reference,
    notes: batch.notes
  });

  // If perishable, add batch
  if (this.expiryTracking.isPerishable && batch.batchNumber) {
    this.expiryTracking.batches.push({
      batchNumber: batch.batchNumber,
      quantity,
      manufacturingDate: batch.manufacturingDate,
      expiryDate: batch.expiryDate,
      status: 'fresh'
    });
  }

  return this.save();
};

// Method to issue stock
supplySchema.methods.issueStock = function(quantity, details = {}) {
  if (this.inventory.currentStock < quantity) {
    throw new Error('Insufficient stock');
  }

  this.inventory.currentStock -= quantity;
  this.usage.lastIssuedDate = new Date();

  // Add to transaction history
  if (this.recentTransactions.length >= 10) {
    this.recentTransactions.shift();
  }
  this.recentTransactions.push({
    type: 'issue',
    quantity,
    date: new Date(),
    performedBy: details.performedBy,
    reference: details.reference,
    notes: details.notes
  });

  // Update average consumption
  this.updateConsumption(quantity);

  return this.save();
};

// Method to reserve stock
supplySchema.methods.reserveStock = function(quantity) {
  const available = this.inventory.currentStock - this.inventory.reservedStock;
  if (available < quantity) {
    throw new Error('Insufficient available stock');
  }
  this.inventory.reservedStock += quantity;
  return this.save();
};

// Method to release reserved stock
supplySchema.methods.releaseReservedStock = function(quantity) {
  if (this.inventory.reservedStock < quantity) {
    throw new Error('Cannot release more than reserved');
  }
  this.inventory.reservedStock -= quantity;
  return this.save();
};

// Method to update consumption
supplySchema.methods.updateConsumption = function(quantity) {
  const currentMonth = new Date().getMonth();
  const currentConsumption = this.usage.averageMonthlyConsumption || 0;

  // Simple moving average calculation
  this.usage.averageMonthlyConsumption = (currentConsumption * 0.7) + (quantity * 0.3);

  // Update consumption trend
  if (quantity > currentConsumption * 1.2) {
    this.usage.consumptionTrend = 'increasing';
  } else if (quantity < currentConsumption * 0.8) {
    this.usage.consumptionTrend = 'decreasing';
  } else {
    this.usage.consumptionTrend = 'stable';
  }
};

// Static method to find low stock items
supplySchema.statics.findLowStock = function(organizationId, branchId) {
  return this.find({
    organizationId,
    branchId,
    'metadata.isDeleted': false,
    $expr: {
      $lte: ['$inventory.currentStock', '$inventory.minimumStock']
    }
  });
};

// Static method to find expiring items
supplySchema.statics.findExpiringItems = function(organizationId, branchId, daysAhead = 30) {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + daysAhead);

  return this.find({
    organizationId,
    branchId,
    'metadata.isDeleted': false,
    'expiryTracking.isPerishable': true,
    'expiryTracking.batches.expiryDate': {
      $lte: expiryDate,
      $gte: new Date()
    }
  });
};

const Supply = mongoose.model('Supply', supplySchema);

module.exports = Supply;