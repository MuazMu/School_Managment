const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true
  },
  organizationId: {
    type: String,
    required: true
  },
  branchIds: [{
    type: String,
    required: true
  }],
  role: {
    type: String,
    required: true,
    enum: ['super_admin', 'admin', 'teacher', 'student', 'parent', 'staff']
  },
  personalInfo: {
    firstName: {
      type: String,
      required: true,
      trim: true
    },
    lastName: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      trim: true
    },
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other']
    },
    profilePicture: String,
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },
  uniqueId: {
    type: String,
    required: true,
    unique: true
  },
  credentials: {
    password: {
      type: String,
      required: true,
      minlength: 8
    },
    lastPasswordChange: {
      type: Date,
      default: Date.now
    },
    passwordResetToken: String,
    passwordResetExpires: Date,
    loginAttempts: {
      type: Number,
      default: 0
    },
    lockedUntil: Date
  },
  permissions: [{
    type: String
  }],
  status: {
    type: String,
    enum: ['active', 'inactive', 'pending', 'suspended'],
    default: 'pending'
  },
  invitationInfo: {
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    inviteToken: String,
    inviteExpiry: Date,
    inviteAccepted: {
      type: Boolean,
      default: false
    },
    acceptedAt: Date
  },
  preferences: {
    language: {
      type: String,
      default: 'en'
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      sms: {
        type: Boolean,
        default: false
      },
      push: {
        type: Boolean,
        default: true
      }
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'light'
    }
  },
  lastLogin: Date,
  loginHistory: [{
    timestamp: Date,
    ipAddress: String,
    userAgent: String,
    location: String
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.credentials.password;
      delete ret.credentials.passwordResetToken;
      delete ret.invitationInfo.inviteToken;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Compound indexes for common queries
userSchema.index({ organizationId: 1, role: 1 });
userSchema.index({ organizationId: 1, branchIds: 1 });
userSchema.index({ 'personalInfo.email': 1, organizationId: 1 }, { unique: true });
// Index on uniqueId is already created by unique: true in the field definition
// userSchema.index({ uniqueId: 1 }); // Removed - duplicate
userSchema.index({ status: 1 });
userSchema.index({ 'invitationInfo.inviteToken': 1 });

userSchema.virtual('fullName').get(function() {
  return `${this.personalInfo.firstName} ${this.personalInfo.lastName}`;
});

userSchema.virtual('isLocked').get(function() {
  return !!(this.credentials.lockedUntil && this.credentials.lockedUntil > Date.now());
});

userSchema.virtual('isPending').get(function() {
  return this.status === 'pending' && !this.invitationInfo.inviteAccepted;
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('credentials.password')) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.credentials.password = await bcrypt.hash(this.credentials.password, salt);
    this.credentials.lastPasswordChange = new Date();
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.credentials.password);
};

userSchema.methods.incrementLoginAttempts = function() {
  if (this.credentials.lockedUntil && this.credentials.lockedUntil < Date.now()) {
    return this.updateOne({
      $unset: { 'credentials.lockedUntil': 1 },
      $set: { 'credentials.loginAttempts': 1 }
    });
  }

  const updates = { $inc: { 'credentials.loginAttempts': 1 } };

  if (this.credentials.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { 'credentials.lockedUntil': Date.now() + 2 * 60 * 60 * 1000 };
  }

  return this.updateOne(updates);
};

userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $unset: { 'credentials.loginAttempts': 1, 'credentials.lockedUntil': 1 }
  });
};

userSchema.methods.generateUniqueId = function() {
  const rolePrefix = {
    'super_admin': 'SA',
    'admin': 'AD',
    'teacher': 'T',
    'student': 'S',
    'parent': 'P',
    'staff': 'ST'
  };

  const prefix = rolePrefix[this.role] || 'U';
  const orgCode = this.organizationId.substring(0, 3).toUpperCase();
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');

  return `${orgCode}-${prefix}-${year}-${random}`;
};

// Import optimization utilities
const queryOptimizer = require('../utils/queryOptimizer');
const cacheConfig = require('../config/cache.config');

// Optimized static methods
userSchema.statics.findByOrganization = async function(organizationId, filters = {}, options = {}) {
  const query = {
    organizationId,
    isActive: true,
    ...filters
  };

  // Use optimized query
  return await queryOptimizer.optimizedFind(this, query, {
    lean: options.lean !== false,
    select: options.select || '-credentials.password -credentials.passwordResetToken',
    sort: options.sort || { createdAt: -1 },
    page: options.page,
    limit: options.limit,
    populate: options.populate,
    cache: options.cache !== false,
    cacheTTL: options.cacheTTL || 300
  });
};

userSchema.statics.findByBranch = async function(organizationId, branchId, filters = {}, options = {}) {
  const query = {
    organizationId,
    branchIds: branchId,
    isActive: true,
    ...filters
  };

  return await queryOptimizer.optimizedFind(this, query, {
    lean: options.lean !== false,
    select: options.select || '-credentials.password -credentials.passwordResetToken',
    sort: options.sort || { createdAt: -1 },
    page: options.page,
    limit: options.limit,
    populate: options.populate,
    cache: options.cache !== false,
    cacheTTL: options.cacheTTL || 300
  });
};

userSchema.statics.findByRole = async function(organizationId, role, filters = {}, options = {}) {
  const query = {
    organizationId,
    role,
    isActive: true,
    ...filters
  };

  return await queryOptimizer.optimizedFind(this, query, {
    lean: options.lean !== false,
    select: options.select || '-credentials.password -credentials.passwordResetToken',
    sort: options.sort || { createdAt: -1 },
    page: options.page,
    limit: options.limit,
    populate: options.populate,
    cache: options.cache !== false,
    cacheTTL: options.cacheTTL || 300,
    hint: { organizationId: 1, role: 1, isActive: 1 } // Use specific index
  });
};

// Optimized find by ID with caching
userSchema.statics.findByIdCached = async function(userId, options = {}) {
  const cacheKey = cacheConfig.generateKey('user', {
    orgId: options.organizationId || 'global',
    userId
  });

  // Check cache first
  const cached = await cacheConfig.get(cacheKey);
  if (cached) {
    return cached;
  }

  // Query database
  let query = this.findById(userId);

  if (options.select) {
    query = query.select(options.select);
  } else {
    query = query.select('-credentials.password -credentials.passwordResetToken');
  }

  if (options.populate) {
    query = query.populate(options.populate);
  }

  if (options.lean !== false) {
    query = query.lean();
  }

  const user = await query.exec();

  // Cache the result
  if (user) {
    await cacheConfig.set(cacheKey, user, options.cacheTTL || 600);
  }

  return user;
};

// Optimized authentication method
userSchema.statics.findForAuthentication = async function(email, organizationId) {
  // This method specifically needs password for authentication
  const user = await this.findOne({
    'personalInfo.email': email,
    organizationId,
    status: { $in: ['active', 'pending'] }
  })
  .select('+credentials.password')
  .lean();

  return user;
};

// Bulk operations
userSchema.statics.bulkUpdateStatus = async function(userIds, status, organizationId) {
  const result = await this.updateMany(
    {
      _id: { $in: userIds },
      organizationId
    },
    {
      $set: {
        status,
        'credentials.loginAttempts': 0,
        $unset: { 'credentials.lockedUntil': 1 }
      }
    }
  );

  // Invalidate cache for updated users
  for (const userId of userIds) {
    await cacheConfig.invalidateUserCache(organizationId, userId);
  }

  return result;
};

// Get user statistics
userSchema.statics.getStatsByOrganization = async function(organizationId, options = {}) {
  const pipeline = [
    { $match: { organizationId, isActive: true } },
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 },
        activeCount: {
          $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
        },
        pendingCount: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
        },
        lastActivity: { $max: '$lastLogin' }
      }
    },
    {
      $project: {
        role: '$_id',
        count: 1,
        activeCount: 1,
        pendingCount: 1,
        lastActivity: 1,
        _id: 0
      }
    },
    { $sort: { count: -1 } }
  ];

  return await queryOptimizer.optimizedAggregate(this, pipeline, {
    cache: true,
    cacheTTL: 600,
    readPreference: 'secondaryPreferred'
  });
};

// Search users with optimization
userSchema.statics.searchUsers = async function(organizationId, searchTerm, options = {}) {
  if (!searchTerm || searchTerm.length < 2) {
    return [];
  }

  const searchRegex = new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const query = {
    organizationId,
    isActive: true,
    $or: [
      { 'personalInfo.firstName': searchRegex },
      { 'personalInfo.lastName': searchRegex },
      { 'personalInfo.email': searchRegex },
      { uniqueId: searchRegex }
    ]
  };

  return await queryOptimizer.optimizedFind(this, query, {
    lean: true,
    select: 'userId uniqueId personalInfo.firstName personalInfo.lastName personalInfo.email role status',
    limit: options.limit || 20,
    sort: { 'personalInfo.lastName': 1, 'personalInfo.firstName': 1 },
    cache: true,
    cacheTTL: 180 // Cache for 3 minutes
  });
};

// Clean up inactive users
userSchema.statics.cleanupInactiveUsers = async function(organizationId, daysInactive = 90) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysInactive);

  const result = await this.updateMany(
    {
      organizationId,
      lastLogin: { $lt: cutoffDate },
      status: 'active',
      role: { $ne: 'super_admin' }
    },
    {
      $set: {
        status: 'inactive',
        'preferences.notifications.email': false,
        'preferences.notifications.push': false
      }
    }
  );

  // Clear cache for organization
  await cacheConfig.invalidateOrganizationCache(organizationId);

  return result;
};

module.exports = mongoose.model('User', userSchema);