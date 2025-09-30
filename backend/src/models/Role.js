const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema({
  // Basic Role Information
  name: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  displayName: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },

  // Organization Context
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  isGlobal: {
    type: Boolean,
    default: false
  },

  // Role Classification
  category: {
    type: String,
    required: true,
    enum: ['system', 'academic', 'administrative', 'parent', 'student', 'custom'],
    index: true
  },
  level: {
    type: Number,
    required: true,
    min: 1,
    max: 100,
    default: 50
  },

  // Permissions
  permissions: [{
    permission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Permission',
      required: true
    },
    granted: {
      type: Boolean,
      default: true
    },
    conditions: [{
      field: String,
      operator: {
        type: String,
        enum: ['equals', 'not_equals', 'in', 'not_in', 'contains', 'greater_than', 'less_than']
      },
      value: mongoose.Schema.Types.Mixed
    }],
    scope: {
      type: String,
      enum: ['global', 'organization', 'branch', 'class', 'own'],
      default: 'organization'
    }
  }],

  // Role Inheritance
  inheritsFrom: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role'
  }],
  childRoles: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role'
  }],

  // Resource Access Controls
  resourceConstraints: [{
    resourceType: {
      type: String,
      enum: ['user', 'student', 'teacher', 'class', 'grade', 'exam', 'asset', 'branch', 'organization']
    },
    scope: {
      type: String,
      enum: ['all', 'own', 'assigned', 'department', 'branch', 'organization']
    },
    conditions: [{
      field: String,
      operator: String,
      value: mongoose.Schema.Types.Mixed
    }]
  }],

  // Time-based Access
  accessSchedule: [{
    dayOfWeek: {
      type: Number,
      min: 0,
      max: 6 // 0 = Sunday, 6 = Saturday
    },
    startTime: String, // Format: "HH:MM"
    endTime: String,   // Format: "HH:MM"
    timezone: {
      type: String,
      default: 'UTC'
    }
  }],
  expiresAt: Date,
  effectiveFrom: {
    type: Date,
    default: Date.now
  },

  // Invitation System (for all roles except super admin)
  invitationLink: {
    type: String,
    unique: true,
    sparse: true
  },
  invitationExpiry: Date,
  invitationUsageCount: {
    type: Number,
    default: 0
  },
  maxInvitationUsage: {
    type: Number,
    default: 1 // One-time use by default
  },

  // System Properties
  isDefault: {
    type: Boolean,
    default: false
  },
  isSystemRole: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  maxUsers: {
    type: Number,
    default: null
  },

  // Role Configuration
  settings: {
    allowSelfRegistration: {
      type: Boolean,
      default: false
    },
    requireApproval: {
      type: Boolean,
      default: true
    },
    autoAssignPermissions: {
      type: Boolean,
      default: true
    },
    sessionTimeout: {
      type: Number, // in minutes
      default: 480 // 8 hours
    },
    maxConcurrentSessions: {
      type: Number,
      default: 3
    },
    passwordPolicy: {
      minLength: {
        type: Number,
        default: 8
      },
      requireUppercase: {
        type: Boolean,
        default: true
      },
      requireNumbers: {
        type: Boolean,
        default: true
      },
      requireSpecialChars: {
        type: Boolean,
        default: false
      },
      maxAge: {
        type: Number, // in days
        default: 90
      }
    }
  },

  // Usage Statistics
  statistics: {
    userCount: {
      type: Number,
      default: 0
    },
    lastUsed: Date,
    createdCount: {
      type: Number,
      default: 0
    },
    activeUserCount: {
      type: Number,
      default: 0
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
    version: {
      type: Number,
      default: 1
    }
  }
});

// Instance Methods
roleSchema.methods.generateInvitationLink = function() {
  const uuid = require('uuid');
  this.invitationLink = uuid.v4();
  this.invitationExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days expiry
  this.invitationUsageCount = 0;
  return this.invitationLink;
};

roleSchema.methods.validateInvitationLink = function(link) {
  if (!this.invitationLink || this.invitationLink !== link) {
    return { valid: false, reason: 'Invalid invitation link' };
  }

  if (this.invitationExpiry && new Date() > this.invitationExpiry) {
    return { valid: false, reason: 'Invitation link has expired' };
  }

  if (this.maxInvitationUsage && this.invitationUsageCount >= this.maxInvitationUsage) {
    return { valid: false, reason: 'Invitation link has reached maximum usage' };
  }

  return { valid: true };
};

roleSchema.methods.useInvitationLink = async function() {
  this.invitationUsageCount += 1;
  if (this.invitationUsageCount >= this.maxInvitationUsage) {
    this.invitationLink = null; // Invalidate link after max usage
    this.invitationExpiry = null;
  }
  await this.save();
};

roleSchema.methods.hasPermission = function(permissionName, action = null, context = {}) {
  const permission = this.permissions.find(p =>
    p.permission.name === permissionName && p.granted
  );

  if (!permission) return false;

  // Check if action is allowed
  if (action && !permission.permission.hasAction(action)) return false;

  // Evaluate conditions
  if (permission.conditions && permission.conditions.length > 0) {
    return this.evaluateConditions(permission.conditions, context);
  }

  return true;
};

roleSchema.methods.canAccessResource = function(resourceType, resource, user, action = null) {
  const constraint = this.resourceConstraints.find(rc => rc.resourceType === resourceType);
  if (!constraint) return false;

  // Check scope
  switch (constraint.scope) {
    case 'all':
      return true;
    case 'own':
      return resource.createdBy?.toString() === user.id ||
             resource.userId?.toString() === user.id;
    case 'assigned':
      return resource.assignedTo?.toString() === user.id ||
             (resource.assignedUsers && resource.assignedUsers.includes(user.id));
    case 'department':
      return resource.departmentId?.toString() === user.departmentId?.toString();
    case 'branch':
      return resource.branchId?.toString() === user.branchId?.toString();
    case 'organization':
      return resource.organizationId?.toString() === user.organizationId?.toString();
    default:
      return false;
  }
};

roleSchema.methods.evaluateConditions = function(conditions, context) {
  return conditions.every(condition => {
    const value = this.getNestedValue(context, condition.field);

    switch (condition.operator) {
      case 'equals':
        return value === condition.value;
      case 'not_equals':
        return value !== condition.value;
      case 'in':
        return Array.isArray(condition.value) && condition.value.includes(value);
      case 'not_in':
        return Array.isArray(condition.value) && !condition.value.includes(value);
      case 'contains':
        return value && value.includes(condition.value);
      case 'greater_than':
        return value > condition.value;
      case 'less_than':
        return value < condition.value;
      default:
        return false;
    }
  });
};

roleSchema.methods.getNestedValue = function(obj, path) {
  return path.split('.').reduce((current, key) => current?.[key], obj);
};

roleSchema.methods.isAccessibleAt = function(timestamp = new Date()) {
  // Check if role is expired
  if (this.expiresAt && timestamp > this.expiresAt) return false;

  // Check if role is effective
  if (this.effectiveFrom && timestamp < this.effectiveFrom) return false;

  // Check time-based access
  if (this.accessSchedule && this.accessSchedule.length > 0) {
    const dayOfWeek = timestamp.getDay();
    const timeStr = timestamp.toTimeString().substring(0, 5); // "HH:MM"

    const hasValidSchedule = this.accessSchedule.some(schedule => {
      if (schedule.dayOfWeek !== dayOfWeek) return false;
      return timeStr >= schedule.startTime && timeStr <= schedule.endTime;
    });

    return hasValidSchedule;
  }

  return true;
};

roleSchema.methods.getAllPermissions = async function() {
  const allPermissions = new Map();

  // Add direct permissions
  for (const perm of this.permissions) {
    if (perm.granted) {
      await perm.permission.populate();
      allPermissions.set(perm.permission.name, perm);
    }
  }

  // Add inherited permissions
  if (this.inheritsFrom && this.inheritsFrom.length > 0) {
    for (const parentRoleId of this.inheritsFrom) {
      const parentRole = await this.constructor.findById(parentRoleId).populate('permissions.permission');
      if (parentRole) {
        const parentPermissions = await parentRole.getAllPermissions();
        for (const [name, permission] of parentPermissions) {
          if (!allPermissions.has(name)) {
            allPermissions.set(name, permission);
          }
        }
      }
    }
  }

  return allPermissions;
};

// Static Methods
roleSchema.statics.createDefaultRoles = async function(organizationId) {
  const Permission = mongoose.model('Permission');

  const defaultRoles = [
    {
      name: 'super_admin',
      displayName: 'Super Administrator',
      description: 'Full system access with all permissions',
      organizationId,
      category: 'system',
      level: 100,
      isSystemRole: true,
      isDefault: true
    },
    {
      name: 'admin',
      displayName: 'Administrator',
      description: 'Organization administrator with most permissions',
      organizationId,
      category: 'administrative',
      level: 90,
      isDefault: true
    },
    {
      name: 'teacher',
      displayName: 'Teacher',
      description: 'Academic staff with teaching and grading permissions',
      organizationId,
      category: 'academic',
      level: 60,
      isDefault: true
    },
    {
      name: 'staff',
      displayName: 'Staff',
      description: 'General staff with limited administrative permissions',
      organizationId,
      category: 'administrative',
      level: 40,
      isDefault: true
    },
    {
      name: 'student',
      displayName: 'Student',
      description: 'Student access to academic resources',
      organizationId,
      category: 'student',
      level: 20,
      isDefault: true
    },
    {
      name: 'parent',
      displayName: 'Parent/Guardian',
      description: 'Parent access to child information',
      organizationId,
      category: 'parent',
      level: 10,
      isDefault: true
    }
  ];

  const createdRoles = [];

  for (const roleData of defaultRoles) {
    // Check if role already exists
    let role = await this.findOne({ name: roleData.name, organizationId });

    if (!role) {
      role = new this({
        ...roleData,
        metadata: {
          createdBy: null, // System created
          createdAt: new Date()
        }
      });

      // Assign default permissions based on role
      const permissions = await Permission.find({ isActive: true });

      switch (roleData.name) {
        case 'super_admin':
          // All permissions
          role.permissions = permissions.map(p => ({
            permission: p._id,
            granted: true,
            scope: 'global'
          }));
          break;

        case 'admin':
          // Most permissions except system-level
          role.permissions = permissions
            .filter(p => !p.isSystemLevel)
            .map(p => ({
              permission: p._id,
              granted: true,
              scope: 'organization'
            }));
          break;

        case 'teacher':
          // Academic and limited administrative permissions
          role.permissions = permissions
            .filter(p => ['academic', 'communication', 'reporting'].includes(p.category))
            .map(p => ({
              permission: p._id,
              granted: true,
              scope: p.module.includes('student') ? 'class' : 'organization'
            }));
          break;

        case 'staff':
          // Administrative permissions
          role.permissions = permissions
            .filter(p => p.category === 'administrative' && !p.isSystemLevel)
            .map(p => ({
              permission: p._id,
              granted: true,
              scope: 'organization'
            }));
          break;

        case 'student':
          // Read-only permissions for own data
          role.permissions = permissions
            .filter(p => p.actions.includes('read') &&
                        ['academic', 'communication'].includes(p.category))
            .map(p => ({
              permission: p._id,
              granted: true,
              scope: 'own'
            }));
          break;

        case 'parent':
          // Limited read access to child information
          role.permissions = permissions
            .filter(p => p.actions.includes('read') &&
                        p.module.includes('student'))
            .map(p => ({
              permission: p._id,
              granted: true,
              scope: 'assigned'
            }));
          break;
      }

      await role.save();
    }

    createdRoles.push(role);
  }

  return createdRoles;
};

roleSchema.statics.getUserRoles = function(userId, organizationId) {
  const User = mongoose.model('User');
  return User.findOne({ _id: userId, organizationId })
    .populate({
      path: 'role',
      populate: {
        path: 'permissions.permission'
      }
    });
};

roleSchema.statics.updateUserCount = async function(roleId, increment = 1) {
  return await this.findByIdAndUpdate(
    roleId,
    {
      $inc: { 'statistics.userCount': increment },
      'statistics.lastUsed': new Date()
    },
    { new: true }
  );
};

// Pre-save middleware
roleSchema.pre('save', function(next) {
  if (!this.isNew) {
    this.metadata.updatedAt = new Date();
    this.metadata.version += 1;
  }
  next();
});

// Compound indexes
roleSchema.index({ organizationId: 1, name: 1 }, { unique: true });
roleSchema.index({ organizationId: 1, category: 1, isActive: 1 });
roleSchema.index({ organizationId: 1, level: 1 });
roleSchema.index({ isDefault: 1, isActive: 1 });

const Role = mongoose.model('Role', roleSchema);

module.exports = Role;