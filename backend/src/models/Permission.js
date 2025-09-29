const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema({
  // Basic Permission Information
  name: {
    type: String,
    required: true,
    unique: true,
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

  // Permission Categorization
  module: {
    type: String,
    required: true,
    enum: [
      'user_management',
      'student_management',
      'teacher_management',
      'parent_management',
      'class_management',
      'grade_management',
      'exam_management',
      'question_management',
      'result_management',
      'calendar_management',
      'inventory_management',
      'asset_management',
      'system_administration',
      'backup_management',
      'config_management',
      'organization_management',
      'branch_management',
      'report_management',
      'communication',
      'notification_management',
      'file_management',
      'analytics'
    ],
    index: true
  },
  category: {
    type: String,
    required: true,
    enum: ['core', 'academic', 'administrative', 'system', 'reporting', 'communication'],
    index: true
  },

  // Permission Actions
  actions: [{
    type: String,
    enum: ['create', 'read', 'update', 'delete', 'execute', 'approve', 'assign', 'export', 'import']
  }],

  // Resource Constraints
  resourceType: {
    type: String,
    enum: ['own', 'organization', 'branch', 'class', 'global', 'assigned'],
    default: 'organization'
  },
  conditions: [{
    field: String,
    operator: {
      type: String,
      enum: ['equals', 'not_equals', 'in', 'not_in', 'contains', 'greater_than', 'less_than']
    },
    value: mongoose.Schema.Types.Mixed
  }],

  // Permission Status and Hierarchy
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  priority: {
    type: Number,
    default: 0
  },
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Permission'
  }],

  // System Information
  isSystemLevel: {
    type: Boolean,
    default: false
  },
  isCustom: {
    type: Boolean,
    default: false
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
      ref: 'User'
    },
    version: {
      type: Number,
      default: 1
    }
  }
});

// Instance Methods
permissionSchema.methods.hasAction = function(action) {
  return this.actions.includes(action);
};

permissionSchema.methods.canAccess = function(resource, user, context = {}) {
  // Check if permission is active
  if (!this.isActive) return false;

  // Check resource type constraints
  switch (this.resourceType) {
    case 'own':
      return resource.createdBy?.toString() === user.id ||
             resource.userId?.toString() === user.id ||
             resource._id?.toString() === user.id;

    case 'organization':
      return resource.organizationId?.toString() === user.organizationId?.toString();

    case 'branch':
      return resource.branchId?.toString() === user.branchId?.toString();

    case 'class':
      return user.assignedClasses?.includes(resource.classId?.toString()) ||
             user.role === 'teacher' && resource.teacherId?.toString() === user.id;

    case 'assigned':
      return resource.assignedTo?.toString() === user.id ||
             resource.assignedUsers?.includes(user.id);

    case 'global':
      return true;

    default:
      return false;
  }
};

permissionSchema.methods.evaluateConditions = function(context) {
  if (!this.conditions || this.conditions.length === 0) return true;

  return this.conditions.every(condition => {
    const fieldValue = this.getNestedValue(context, condition.field);

    switch (condition.operator) {
      case 'equals':
        return fieldValue === condition.value;
      case 'not_equals':
        return fieldValue !== condition.value;
      case 'in':
        return Array.isArray(condition.value) && condition.value.includes(fieldValue);
      case 'not_in':
        return Array.isArray(condition.value) && !condition.value.includes(fieldValue);
      case 'contains':
        return fieldValue && fieldValue.includes(condition.value);
      case 'greater_than':
        return fieldValue > condition.value;
      case 'less_than':
        return fieldValue < condition.value;
      default:
        return false;
    }
  });
};

permissionSchema.methods.getNestedValue = function(obj, path) {
  return path.split('.').reduce((current, key) => current?.[key], obj);
};

// Static Methods
permissionSchema.statics.getPermissionsByModule = function(module) {
  return this.find({ module, isActive: true }).sort({ priority: -1, displayName: 1 });
};

permissionSchema.statics.getPermissionsByCategory = function(category) {
  return this.find({ category, isActive: true }).sort({ module: 1, priority: -1, displayName: 1 });
};

permissionSchema.statics.createDefaultPermissions = async function() {
  const defaultPermissions = [
    // User Management
    {
      name: 'user.create',
      displayName: 'Create Users',
      description: 'Create new user accounts',
      module: 'user_management',
      category: 'administrative',
      actions: ['create'],
      resourceType: 'organization'
    },
    {
      name: 'user.read',
      displayName: 'View Users',
      description: 'View user information',
      module: 'user_management',
      category: 'administrative',
      actions: ['read'],
      resourceType: 'organization'
    },
    {
      name: 'user.update',
      displayName: 'Update Users',
      description: 'Modify user information',
      module: 'user_management',
      category: 'administrative',
      actions: ['update'],
      resourceType: 'organization'
    },
    {
      name: 'user.delete',
      displayName: 'Delete Users',
      description: 'Remove user accounts',
      module: 'user_management',
      category: 'administrative',
      actions: ['delete'],
      resourceType: 'organization'
    },

    // Student Management
    {
      name: 'student.create',
      displayName: 'Add Students',
      description: 'Add new students',
      module: 'student_management',
      category: 'academic',
      actions: ['create'],
      resourceType: 'organization'
    },
    {
      name: 'student.read',
      displayName: 'View Students',
      description: 'View student information',
      module: 'student_management',
      category: 'academic',
      actions: ['read'],
      resourceType: 'class'
    },
    {
      name: 'student.update',
      displayName: 'Update Students',
      description: 'Modify student information',
      module: 'student_management',
      category: 'academic',
      actions: ['update'],
      resourceType: 'class'
    },
    {
      name: 'student.delete',
      displayName: 'Remove Students',
      description: 'Remove students',
      module: 'student_management',
      category: 'academic',
      actions: ['delete'],
      resourceType: 'organization'
    },

    // Grade Management
    {
      name: 'grade.create',
      displayName: 'Add Grades',
      description: 'Add student grades',
      module: 'grade_management',
      category: 'academic',
      actions: ['create'],
      resourceType: 'class'
    },
    {
      name: 'grade.read',
      displayName: 'View Grades',
      description: 'View student grades',
      module: 'grade_management',
      category: 'academic',
      actions: ['read'],
      resourceType: 'class'
    },
    {
      name: 'grade.update',
      displayName: 'Update Grades',
      description: 'Modify student grades',
      module: 'grade_management',
      category: 'academic',
      actions: ['update'],
      resourceType: 'class'
    },
    {
      name: 'grade.approve',
      displayName: 'Approve Grades',
      description: 'Approve and finalize grades',
      module: 'grade_management',
      category: 'academic',
      actions: ['approve'],
      resourceType: 'organization'
    },

    // Exam Management
    {
      name: 'exam.create',
      displayName: 'Create Exams',
      description: 'Create and schedule exams',
      module: 'exam_management',
      category: 'academic',
      actions: ['create'],
      resourceType: 'organization'
    },
    {
      name: 'exam.read',
      displayName: 'View Exams',
      description: 'View exam information',
      module: 'exam_management',
      category: 'academic',
      actions: ['read'],
      resourceType: 'organization'
    },
    {
      name: 'exam.update',
      displayName: 'Update Exams',
      description: 'Modify exam details',
      module: 'exam_management',
      category: 'academic',
      actions: ['update'],
      resourceType: 'organization'
    },
    {
      name: 'exam.delete',
      displayName: 'Delete Exams',
      description: 'Remove exams',
      module: 'exam_management',
      category: 'academic',
      actions: ['delete'],
      resourceType: 'organization'
    },

    // Inventory Management
    {
      name: 'inventory.create',
      displayName: 'Add Assets',
      description: 'Add new assets to inventory',
      module: 'inventory_management',
      category: 'administrative',
      actions: ['create'],
      resourceType: 'organization'
    },
    {
      name: 'inventory.read',
      displayName: 'View Inventory',
      description: 'View asset inventory',
      module: 'inventory_management',
      category: 'administrative',
      actions: ['read'],
      resourceType: 'organization'
    },
    {
      name: 'inventory.update',
      displayName: 'Update Assets',
      description: 'Modify asset information',
      module: 'inventory_management',
      category: 'administrative',
      actions: ['update'],
      resourceType: 'organization'
    },
    {
      name: 'inventory.assign',
      displayName: 'Assign Assets',
      description: 'Assign assets to users',
      module: 'inventory_management',
      category: 'administrative',
      actions: ['assign'],
      resourceType: 'organization'
    },

    // System Administration
    {
      name: 'system.admin',
      displayName: 'System Administration',
      description: 'Full system administration access',
      module: 'system_administration',
      category: 'system',
      actions: ['create', 'read', 'update', 'delete', 'execute'],
      resourceType: 'global',
      isSystemLevel: true
    },
    {
      name: 'system.config',
      displayName: 'System Configuration',
      description: 'Manage system configuration',
      module: 'config_management',
      category: 'system',
      actions: ['read', 'update'],
      resourceType: 'global'
    },
    {
      name: 'system.backup',
      displayName: 'Backup Management',
      description: 'Manage system backups',
      module: 'backup_management',
      category: 'system',
      actions: ['create', 'read', 'execute'],
      resourceType: 'global'
    },

    // Reports
    {
      name: 'report.view',
      displayName: 'View Reports',
      description: 'Access reporting features',
      module: 'report_management',
      category: 'reporting',
      actions: ['read', 'export'],
      resourceType: 'organization'
    },
    {
      name: 'report.create',
      displayName: 'Create Reports',
      description: 'Create custom reports',
      module: 'report_management',
      category: 'reporting',
      actions: ['create'],
      resourceType: 'organization'
    }
  ];

  for (const permission of defaultPermissions) {
    await this.findOneAndUpdate(
      { name: permission.name },
      permission,
      { upsert: true, new: true }
    );
  }
};

// Pre-save middleware
permissionSchema.pre('save', function(next) {
  if (!this.isNew) {
    this.metadata.updatedAt = new Date();
  }
  next();
});

// Indexes
permissionSchema.index({ name: 1 }, { unique: true });
permissionSchema.index({ module: 1, isActive: 1 });
permissionSchema.index({ category: 1, isActive: 1 });
permissionSchema.index({ isSystemLevel: 1 });

const Permission = mongoose.model('Permission', permissionSchema);

module.exports = Permission;