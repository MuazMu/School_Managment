const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema({
  branchId: {
    type: String,
    required: true
    // unique: true removed - index is created explicitly on organizationSchema
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  contact: {
    phone: String,
    email: String,
    website: String
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

const organizationSchema = new mongoose.Schema({
  organizationId: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  branches: [branchSchema],
  settings: {
    theme: {
      primaryColor: {
        type: String,
        default: '#3B82F6'
      },
      secondaryColor: {
        type: String,
        default: '#1E40AF'
      }
    },
    logo: String,
    timezone: {
      type: String,
      default: 'UTC'
    },
    academicYear: {
      startMonth: {
        type: Number,
        default: 4,
        min: 1,
        max: 12
      },
      endMonth: {
        type: Number,
        default: 3,
        min: 1,
        max: 12
      }
    },
    preferences: {
      currency: {
        type: String,
        default: 'USD'
      },
      dateFormat: {
        type: String,
        default: 'MM/DD/YYYY'
      },
      enableNotifications: {
        type: Boolean,
        default: true
      },
      enableSMS: {
        type: Boolean,
        default: false
      }
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index on organizationId is already created by unique: true
// organizationSchema.index({ organizationId: 1 }); // Removed - duplicate
organizationSchema.index({ 'branches.branchId': 1 });
organizationSchema.index({ createdBy: 1 });

organizationSchema.virtual('activeBranches').get(function() {
  return this.branches.filter(branch => branch.isActive);
});


organizationSchema.methods.getBranchById = function(branchId) {
  return this.branches.find(branch => branch.branchId === branchId);
};

organizationSchema.methods.addBranch = function(branchData) {
  const branchId = `${this.organizationId}-${String(this.branches.length + 1).padStart(3, '0')}`;
  const newBranch = {
    branchId,
    ...branchData
  };

  this.branches.push(newBranch);
  return newBranch;
};

organizationSchema.statics.findByOrganizationId = function(organizationId) {
  return this.findOne({ organizationId, isActive: true });
};

module.exports = mongoose.model('Organization', organizationSchema);