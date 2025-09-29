const mongoose = require('mongoose');

const inventoryRequestSchema = new mongoose.Schema({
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

  // Request Identification
  requestId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  requestNumber: {
    type: String,
    unique: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },

  // Request Type and Category
  requestType: {
    type: String,
    required: true,
    enum: [
      'new_asset',
      'replacement',
      'supply_restock',
      'maintenance',
      'repair',
      'disposal',
      'transfer',
      'return',
      'emergency'
    ],
    index: true
  },
  category: {
    type: String,
    enum: [
      'furniture',
      'electronics',
      'stationery',
      'laboratory',
      'sports',
      'vehicles',
      'building',
      'cleaning',
      'medical',
      'teaching',
      'office',
      'technology',
      'safety',
      'other'
    ],
    required: true
  },

  // Priority and Urgency
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent', 'critical'],
    default: 'medium',
    index: true
  },
  urgency: {
    type: String,
    enum: ['routine', 'soon', 'immediate', 'emergency'],
    default: 'routine',
    index: true
  },
  requiredByDate: {
    type: Date,
    index: true
  },

  // Items Requested
  items: [{
    itemType: {
      type: String,
      enum: ['asset', 'supply', 'service'],
      required: true
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'items.itemModel'
    },
    itemModel: {
      type: String,
      enum: ['Asset', 'Supply']
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: String,
    specifications: String,
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    unit: {
      type: String,
      default: 'piece'
    },
    estimatedUnitCost: {
      type: Number,
      min: 0
    },
    estimatedTotalCost: {
      type: Number,
      min: 0
    },
    justification: String,
    alternativeOptions: [String],
    preferredVendor: String,
    attachments: [{
      name: String,
      url: String,
      type: String
    }],
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'fulfilled', 'partially_fulfilled', 'cancelled'],
      default: 'pending'
    },
    approvedQuantity: Number,
    fulfilledQuantity: {
      type: Number,
      default: 0
    },
    notes: String
  }],

  // Requester Information
  requester: {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true
    },
    department: {
      type: String,
      required: true
    },
    role: String,
    email: String,
    phone: String
  },

  // Purpose and Justification
  purpose: {
    reason: {
      type: String,
      required: true
    },
    beneficiaries: {
      type: {
        type: String,
        enum: ['individual', 'department', 'branch', 'organization'],
        default: 'department'
      },
      count: Number,
      details: String
    },
    expectedOutcome: String,
    alternativesConsidered: String
  },

  // Budget Information
  budget: {
    estimatedTotal: {
      type: Number,
      min: 0,
      default: 0
    },
    actualTotal: {
      type: Number,
      min: 0,
      default: 0
    },
    budgetCode: String,
    costCenter: String,
    fundingSource: String,
    currency: {
      type: String,
      default: 'USD'
    },
    budgetApproved: {
      type: Boolean,
      default: false
    },
    budgetApprovedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    budgetApprovedAt: Date
  },

  // Status and Workflow
  status: {
    type: String,
    enum: [
      'draft',
      'submitted',
      'under_review',
      'pending_approval',
      'approved',
      'partially_approved',
      'rejected',
      'in_procurement',
      'partially_fulfilled',
      'fulfilled',
      'completed',
      'cancelled',
      'on_hold'
    ],
    default: 'draft',
    index: true
  },
  workflowStage: {
    type: String,
    enum: [
      'initiation',
      'department_review',
      'budget_review',
      'management_approval',
      'procurement',
      'delivery',
      'verification',
      'closure'
    ],
    default: 'initiation'
  },

  // Approval Chain
  approvalChain: [{
    level: {
      type: Number,
      required: true
    },
    role: {
      type: String,
      required: true
    },
    approverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'escalated'],
      default: 'pending'
    },
    approvedAt: Date,
    rejectedAt: Date,
    comments: String,
    conditions: String
  }],

  // Current Approval Status
  currentApproval: {
    level: Number,
    pendingWith: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    sentAt: Date,
    reminderSent: Boolean,
    escalated: Boolean,
    escalatedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    escalatedAt: Date
  },

  // Procurement Details
  procurement: {
    method: {
      type: String,
      enum: ['direct_purchase', 'quotation', 'tender', 'existing_contract']
    },
    purchaseOrderNumber: String,
    vendor: {
      name: String,
      contactPerson: String,
      phone: String,
      email: String,
      address: String
    },
    quotations: [{
      vendor: String,
      amount: Number,
      validUntil: Date,
      selected: Boolean,
      attachmentUrl: String
    }],
    orderDate: Date,
    expectedDeliveryDate: Date,
    actualDeliveryDate: Date,
    deliveryNote: String,
    invoiceNumber: String,
    invoiceAmount: Number,
    paymentStatus: {
      type: String,
      enum: ['pending', 'partial', 'completed'],
      default: 'pending'
    }
  },

  // Fulfillment Tracking
  fulfillment: {
    status: {
      type: String,
      enum: ['pending', 'partial', 'complete'],
      default: 'pending'
    },
    items: [{
      itemId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
      },
      quantityFulfilled: Number,
      fulfilledDate: Date,
      fulfilledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      location: String,
      notes: String
    }],
    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    receivedAt: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    verifiedAt: Date,
    discrepancies: [{
      description: String,
      reportedAt: Date,
      resolvedAt: Date,
      resolution: String
    }]
  },

  // Timeline and History
  timeline: [{
    action: {
      type: String,
      required: true
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    performedAt: {
      type: Date,
      default: Date.now
    },
    details: String,
    fromStatus: String,
    toStatus: String
  }],

  // Comments and Communication
  comments: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    isInternal: {
      type: Boolean,
      default: false
    },
    attachments: [{
      name: String,
      url: String
    }]
  }],

  // Attachments
  attachments: [{
    name: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    type: String,
    size: Number,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Rejection Details
  rejection: {
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rejectedAt: Date,
    reason: String,
    canResubmit: {
      type: Boolean,
      default: true
    }
  },

  // Cancellation Details
  cancellation: {
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    cancelledAt: Date,
    reason: String
  },

  // Notifications
  notifications: {
    email: {
      type: Boolean,
      default: true
    },
    sms: {
      type: Boolean,
      default: false
    },
    inApp: {
      type: Boolean,
      default: true
    },
    sentNotifications: [{
      type: {
        type: String,
        enum: ['email', 'sms', 'push', 'in-app']
      },
      sentTo: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }],
      sentAt: Date,
      subject: String,
      content: String,
      status: String
    }]
  },

  // Custom Fields
  customFields: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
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
    submittedAt: Date,
    approvedAt: Date,
    completedAt: Date
  },

  // Metadata
  metadata: {
    tags: [String],
    notes: String,
    isUrgent: {
      type: Boolean,
      default: false
    },
    isRecurring: {
      type: Boolean,
      default: false
    },
    recurringSchedule: {
      frequency: {
        type: String,
        enum: ['weekly', 'monthly', 'quarterly', 'annually']
      },
      nextDate: Date
    },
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

// Indexes for better performance
inventoryRequestSchema.index({ organizationId: 1, branchId: 1, status: 1 });
inventoryRequestSchema.index({ organizationId: 1, requestType: 1, status: 1 });
inventoryRequestSchema.index({ organizationId: 1, 'requester.userId': 1 });
inventoryRequestSchema.index({ organizationId: 1, priority: 1, urgency: 1 });
inventoryRequestSchema.index({ organizationId: 1, requiredByDate: 1 });
inventoryRequestSchema.index({ 'metadata.isDeleted': 1 });
inventoryRequestSchema.index({ requestNumber: 'text', title: 'text', description: 'text' });

// Virtual for total estimated cost
inventoryRequestSchema.virtual('totalEstimatedCost').get(function() {
  return this.items.reduce((total, item) => {
    return total + (item.estimatedTotalCost || 0);
  }, 0);
});

// Virtual for fulfillment percentage
inventoryRequestSchema.virtual('fulfillmentPercentage').get(function() {
  if (!this.items || this.items.length === 0) return 0;

  const totalRequested = this.items.reduce((sum, item) => sum + item.quantity, 0);
  const totalFulfilled = this.items.reduce((sum, item) => sum + (item.fulfilledQuantity || 0), 0);

  if (totalRequested === 0) return 0;
  return Math.round((totalFulfilled / totalRequested) * 100);
});

// Virtual for is overdue
inventoryRequestSchema.virtual('isOverdue').get(function() {
  if (this.status === 'fulfilled' || this.status === 'completed' || this.status === 'cancelled') {
    return false;
  }
  return this.requiredByDate && this.requiredByDate < new Date();
});

// Pre-save middleware
inventoryRequestSchema.pre('save', async function(next) {
  // Generate request ID if not exists
  if (!this.requestId) {
    const prefix = 'REQ';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.requestId = `${prefix}-${timestamp}-${random}`;
  }

  // Generate request number if not exists
  if (!this.requestNumber) {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const count = await mongoose.model('InventoryRequest').countDocuments({
      organizationId: this.organizationId,
      createdAt: {
        $gte: new Date(year, new Date().getMonth(), 1),
        $lt: new Date(year, new Date().getMonth() + 1, 1)
      }
    });
    this.requestNumber = `${year}${month}-${String(count + 1).padStart(4, '0')}`;
  }

  // Calculate estimated total cost
  this.budget.estimatedTotal = this.items.reduce((total, item) => {
    item.estimatedTotalCost = item.quantity * (item.estimatedUnitCost || 0);
    return total + item.estimatedTotalCost;
  }, 0);

  // Update metadata flags
  this.metadata.isUrgent = this.urgency === 'immediate' || this.urgency === 'emergency';

  // Add to timeline for status changes
  if (this.isModified('status')) {
    this.timeline.push({
      action: `Status changed to ${this.status}`,
      performedBy: this.audit.lastModifiedBy || this.audit.createdBy,
      performedAt: new Date(),
      fromStatus: this._original ? this._original.status : null,
      toStatus: this.status
    });
  }

  next();
});

// Method to submit request
inventoryRequestSchema.methods.submitRequest = function(userId) {
  this.status = 'submitted';
  this.workflowStage = 'department_review';
  this.audit.submittedAt = new Date();
  this.audit.lastModifiedBy = userId;

  this.timeline.push({
    action: 'Request submitted for review',
    performedBy: userId,
    performedAt: new Date(),
    fromStatus: 'draft',
    toStatus: 'submitted'
  });

  return this.save();
};

// Method to approve request
inventoryRequestSchema.methods.approveRequest = function(userId, level, comments) {
  const approvalLevel = this.approvalChain.find(a => a.level === level);
  if (approvalLevel) {
    approvalLevel.status = 'approved';
    approvalLevel.approverId = userId;
    approvalLevel.approvedAt = new Date();
    approvalLevel.comments = comments;
  }

  // Check if all approvals are complete
  const allApproved = this.approvalChain.every(a => a.status === 'approved');
  if (allApproved) {
    this.status = 'approved';
    this.workflowStage = 'procurement';
    this.audit.approvedAt = new Date();
  } else {
    this.currentApproval.level = level + 1;
    this.currentApproval.sentAt = new Date();
  }

  this.audit.lastModifiedBy = userId;

  this.timeline.push({
    action: `Request approved at level ${level}`,
    performedBy: userId,
    performedAt: new Date(),
    details: comments
  });

  return this.save();
};

// Method to reject request
inventoryRequestSchema.methods.rejectRequest = function(userId, reason, canResubmit = true) {
  this.status = 'rejected';
  this.rejection = {
    rejectedBy: userId,
    rejectedAt: new Date(),
    reason,
    canResubmit
  };

  this.audit.lastModifiedBy = userId;

  this.timeline.push({
    action: 'Request rejected',
    performedBy: userId,
    performedAt: new Date(),
    details: reason
  });

  return this.save();
};

// Method to fulfill items
inventoryRequestSchema.methods.fulfillItems = function(items, userId) {
  items.forEach(fulfilledItem => {
    const requestItem = this.items.id(fulfilledItem.itemId);
    if (requestItem) {
      requestItem.fulfilledQuantity = (requestItem.fulfilledQuantity || 0) + fulfilledItem.quantity;
      requestItem.status = requestItem.fulfilledQuantity >= requestItem.quantity ? 'fulfilled' : 'partially_fulfilled';
    }

    this.fulfillment.items.push({
      itemId: fulfilledItem.itemId,
      quantityFulfilled: fulfilledItem.quantity,
      fulfilledDate: new Date(),
      fulfilledBy: userId,
      location: fulfilledItem.location,
      notes: fulfilledItem.notes
    });
  });

  // Update overall fulfillment status
  const allFulfilled = this.items.every(item => item.fulfilledQuantity >= item.quantity);
  const someFulfilled = this.items.some(item => item.fulfilledQuantity > 0);

  if (allFulfilled) {
    this.status = 'fulfilled';
    this.fulfillment.status = 'complete';
    this.audit.completedAt = new Date();
  } else if (someFulfilled) {
    this.status = 'partially_fulfilled';
    this.fulfillment.status = 'partial';
  }

  this.audit.lastModifiedBy = userId;

  this.timeline.push({
    action: 'Items fulfilled',
    performedBy: userId,
    performedAt: new Date(),
    details: `${items.length} item(s) fulfilled`
  });

  return this.save();
};

// Method to add comment
inventoryRequestSchema.methods.addComment = function(userId, text, isInternal = false, attachments = []) {
  this.comments.push({
    author: userId,
    text,
    isInternal,
    attachments,
    createdAt: new Date()
  });

  return this.save();
};

// Method to cancel request
inventoryRequestSchema.methods.cancelRequest = function(userId, reason) {
  this.status = 'cancelled';
  this.cancellation = {
    cancelledBy: userId,
    cancelledAt: new Date(),
    reason
  };

  this.audit.lastModifiedBy = userId;

  this.timeline.push({
    action: 'Request cancelled',
    performedBy: userId,
    performedAt: new Date(),
    details: reason
  });

  return this.save();
};

// Static method to find pending requests
inventoryRequestSchema.statics.findPendingRequests = function(organizationId, branchId) {
  return this.find({
    organizationId,
    branchId,
    'metadata.isDeleted': false,
    status: { $in: ['submitted', 'under_review', 'pending_approval'] }
  }).sort({ priority: -1, urgency: -1, createdAt: 1 });
};

// Static method to find overdue requests
inventoryRequestSchema.statics.findOverdueRequests = function(organizationId, branchId) {
  return this.find({
    organizationId,
    branchId,
    'metadata.isDeleted': false,
    status: { $nin: ['fulfilled', 'completed', 'cancelled'] },
    requiredByDate: { $lt: new Date() }
  });
};

// Static method to get request statistics
inventoryRequestSchema.statics.getStatistics = async function(organizationId, branchId, startDate, endDate) {
  const pipeline = [
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        branchId: mongoose.Types.ObjectId(branchId),
        'metadata.isDeleted': false,
        createdAt: {
          $gte: startDate,
          $lte: endDate
        }
      }
    },
    {
      $facet: {
        byStatus: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              totalValue: { $sum: '$budget.estimatedTotal' }
            }
          }
        ],
        byType: [
          {
            $group: {
              _id: '$requestType',
              count: { $sum: 1 },
              totalValue: { $sum: '$budget.estimatedTotal' }
            }
          }
        ],
        byPriority: [
          {
            $group: {
              _id: '$priority',
              count: { $sum: 1 }
            }
          }
        ],
        summary: [
          {
            $group: {
              _id: null,
              totalRequests: { $sum: 1 },
              totalEstimatedValue: { $sum: '$budget.estimatedTotal' },
              totalActualValue: { $sum: '$budget.actualTotal' },
              averageProcessingTime: {
                $avg: {
                  $subtract: [
                    { $ifNull: ['$audit.completedAt', new Date()] },
                    '$createdAt'
                  ]
                }
              }
            }
          }
        ]
      }
    }
  ];

  const results = await this.aggregate(pipeline);
  return results[0];
};

const InventoryRequest = mongoose.model('InventoryRequest', inventoryRequestSchema);

module.exports = InventoryRequest;