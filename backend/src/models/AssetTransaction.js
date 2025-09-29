const mongoose = require('mongoose');

const assetTransactionSchema = new mongoose.Schema({
  // Organization and Asset Reference
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  branchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  },
  assetId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Asset',
    required: true,
    index: true
  },

  // Transaction Details
  transactionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  type: {
    type: String,
    required: true,
    enum: [
      'created',
      'assigned',
      'returned',
      'transferred',
      'maintenance_start',
      'maintenance_end',
      'status_change',
      'location_change',
      'updated',
      'disposed',
      'damaged',
      'lost',
      'found',
      'checkout',
      'checkin'
    ],
    index: true
  },

  // People Involved
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  assignedFrom: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // Transaction Context
  fromStatus: {
    type: String,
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
    ]
  },
  toStatus: {
    type: String,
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
    ]
  },

  // Location Information
  fromLocation: {
    building: String,
    floor: String,
    room: String,
    department: String,
    specificLocation: String
  },
  toLocation: {
    building: String,
    floor: String,
    room: String,
    department: String,
    specificLocation: String
  },

  // Transaction Details
  description: {
    type: String,
    trim: true
  },
  notes: {
    type: String,
    trim: true
  },
  reason: {
    type: String,
    trim: true
  },

  // Dates and Duration
  transactionDate: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  expectedReturnDate: Date,
  actualReturnDate: Date,
  dueDate: Date,

  // Financial Information
  cost: {
    type: Number,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },

  // Condition Assessment
  conditionBefore: {
    type: String,
    enum: ['excellent', 'good', 'fair', 'poor', 'damaged']
  },
  conditionAfter: {
    type: String,
    enum: ['excellent', 'good', 'fair', 'poor', 'damaged']
  },

  // Attachments and Evidence
  attachments: [{
    name: String,
    url: String,
    type: {
      type: String,
      enum: ['image', 'document', 'receipt', 'form', 'signature']
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Digital Signatures and Approvals
  signatures: [{
    signedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: String,
    signature: String, // Base64 encoded signature
    signedAt: {
      type: Date,
      default: Date.now
    },
    ipAddress: String
  }],

  // Approval Workflow
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'not_required'],
    default: 'not_required'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: Date,
  rejectedReason: String,

  // System Information
  systemGenerated: {
    type: Boolean,
    default: false
  },
  batchId: String, // For bulk operations
  parentTransactionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AssetTransaction'
  },

  // Metadata
  metadata: {
    createdAt: {
      type: Date,
      default: Date.now
    },
    ipAddress: String,
    userAgent: String,
    source: {
      type: String,
      enum: ['web', 'mobile', 'api', 'system'],
      default: 'web'
    }
  }
});

// Instance Methods
assetTransactionSchema.methods.isOverdue = function() {
  if (!this.dueDate) return false;
  return new Date() > this.dueDate && !this.actualReturnDate;
};

assetTransactionSchema.methods.getDuration = function() {
  if (!this.actualReturnDate) return null;

  const start = this.transactionDate;
  const end = this.actualReturnDate;
  const diffTime = Math.abs(end - start);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays;
};

assetTransactionSchema.methods.requiresApproval = function() {
  const approvalRequiredTypes = ['transferred', 'disposed', 'assigned'];
  return approvalRequiredTypes.includes(this.type);
};

// Static Methods
assetTransactionSchema.statics.generateTransactionId = async function(organizationId) {
  const year = new Date().getFullYear();
  const month = (new Date().getMonth() + 1).toString().padStart(2, '0');

  const count = await this.countDocuments({
    organizationId,
    transactionDate: {
      $gte: new Date(year, new Date().getMonth(), 1),
      $lt: new Date(year, new Date().getMonth() + 1, 1)
    }
  });

  const sequence = (count + 1).toString().padStart(6, '0');
  return `TXN-${year}${month}-${sequence}`;
};

assetTransactionSchema.statics.getAssetHistory = function(assetId, limit = 50) {
  return this.find({ assetId })
    .populate('performedBy', 'personalInfo.firstName personalInfo.lastName')
    .populate('assignedTo', 'personalInfo.firstName personalInfo.lastName')
    .populate('assignedFrom', 'personalInfo.firstName personalInfo.lastName')
    .populate('approvedBy', 'personalInfo.firstName personalInfo.lastName')
    .sort({ transactionDate: -1 })
    .limit(limit);
};

assetTransactionSchema.statics.getUserTransactions = function(userId, organizationId, limit = 50) {
  return this.find({
    organizationId,
    $or: [
      { performedBy: userId },
      { assignedTo: userId },
      { assignedFrom: userId }
    ]
  })
  .populate('assetId', 'name assetId category')
  .sort({ transactionDate: -1 })
  .limit(limit);
};

assetTransactionSchema.statics.getOverdueTransactions = function(organizationId) {
  return this.find({
    organizationId,
    dueDate: { $lt: new Date() },
    actualReturnDate: { $exists: false },
    type: { $in: ['assigned', 'checkout'] }
  })
  .populate('assetId', 'name assetId')
  .populate('assignedTo', 'personalInfo.firstName personalInfo.lastName personalInfo.email')
  .sort({ dueDate: 1 });
};

assetTransactionSchema.statics.getPendingApprovals = function(organizationId) {
  return this.find({
    organizationId,
    approvalStatus: 'pending'
  })
  .populate('assetId', 'name assetId')
  .populate('performedBy', 'personalInfo.firstName personalInfo.lastName')
  .sort({ transactionDate: -1 });
};

assetTransactionSchema.statics.getTransactionStats = async function(organizationId, startDate, endDate) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    transactionDate: {
      $gte: startDate,
      $lte: endDate
    }
  };

  const stats = await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        totalCost: { $sum: '$cost' }
      }
    },
    {
      $group: {
        _id: null,
        totalTransactions: { $sum: '$count' },
        totalCost: { $sum: '$totalCost' },
        transactionsByType: {
          $push: {
            type: '$_id',
            count: '$count',
            cost: '$totalCost'
          }
        }
      }
    }
  ]);

  return stats[0] || {
    totalTransactions: 0,
    totalCost: 0,
    transactionsByType: []
  };
};

// Pre-save middleware
assetTransactionSchema.pre('save', async function(next) {
  if (this.isNew && !this.transactionId) {
    this.transactionId = await this.constructor.generateTransactionId(this.organizationId);
  }

  // Set approval status for transactions that require approval
  if (this.isNew && this.requiresApproval() && this.approvalStatus === 'not_required') {
    this.approvalStatus = 'pending';
  }

  next();
});

// Indexes
assetTransactionSchema.index({ organizationId: 1, assetId: 1, transactionDate: -1 });
assetTransactionSchema.index({ organizationId: 1, type: 1, transactionDate: -1 });
assetTransactionSchema.index({ organizationId: 1, performedBy: 1, transactionDate: -1 });
assetTransactionSchema.index({ organizationId: 1, assignedTo: 1, transactionDate: -1 });
assetTransactionSchema.index({ organizationId: 1, approvalStatus: 1 });
assetTransactionSchema.index({ organizationId: 1, dueDate: 1 });
assetTransactionSchema.index({ batchId: 1 });

const AssetTransaction = mongoose.model('AssetTransaction', assetTransactionSchema);

module.exports = AssetTransaction;