const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { Schema } = mongoose;

const userSchema = new Schema({
  organizationId: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  branchId: {
    type: Schema.Types.ObjectId,
    ref: 'Branch',
    required: [true, 'Branch ID is required'],
    index: true
  },
  employeeId: {
    type: String,
    required: [true, 'Employee ID is required'],
    trim: true,
    uppercase: true
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // Don't include in queries by default
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    match: [/^\+?[\d\s\-\(\)]{10,15}$/, 'Please provide a valid phone number']
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required'],
    validate: {
      validator: function(value) {
        const age = (new Date() - value) / (365.25 * 24 * 60 * 60 * 1000);
        return age >= 18 && age <= 80;
      },
      message: 'Age must be between 18 and 80 years'
    }
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: {
      values: ['male', 'female', 'other'],
      message: 'Gender must be male, female, or other'
    }
  },
  role: {
    type: String,
    required: [true, 'Role is required'],
    enum: {
      values: ['admin', 'principal', 'teacher', 'parent', 'staff', 'accountant'],
      message: 'Role must be admin, principal, teacher, parent, staff, or accountant'
    },
    index: true
  },
  permissions: [{
    type: String,
    trim: true
  }],
  address: {
    street: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true
    },
    postalCode: {
      type: String,
      required: [true, 'Postal code is required'],
      trim: true
    }
  },
  qualification: {
    degree: {
      type: String,
      trim: true
    },
    specialization: {
      type: String,
      trim: true
    },
    experience: {
      type: Number,
      min: [0, 'Experience cannot be negative'],
      max: [50, 'Experience cannot exceed 50 years']
    },
    certifications: [{
      type: String,
      trim: true
    }]
  },
  employment: {
    joinDate: {
      type: Date,
      required: function() {
        return ['admin', 'principal', 'teacher', 'staff', 'accountant'].includes(this.role);
      }
    },
    salary: {
      type: Number,
      min: [0, 'Salary cannot be negative'],
      required: function() {
        return ['admin', 'principal', 'teacher', 'staff', 'accountant'].includes(this.role);
      }
    },
    department: {
      type: String,
      trim: true,
      enum: ['administration', 'academics', 'finance', 'hr', 'maintenance', 'transport', 'security']
    },
    designation: {
      type: String,
      trim: true
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive', 'suspended', 'terminated'],
        message: 'Employment status must be active, inactive, suspended, or terminated'
      },
      default: 'active'
    },
    probationPeriod: {
      type: Number, // in months
      min: [0, 'Probation period cannot be negative'],
      max: [12, 'Probation period cannot exceed 12 months']
    }
  },
  profilePicture: {
    type: String,
    match: [/^https?:\/\/.+/, 'Profile picture must be a valid URL']
  },
  emergencyContact: {
    name: {
      type: String,
      required: [true, 'Emergency contact name is required'],
      trim: true
    },
    relationship: {
      type: String,
      required: [true, 'Emergency contact relationship is required'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Emergency contact phone is required'],
      match: [/^\+?[\d\s\-\(\)]{10,15}$/, 'Please provide a valid emergency contact phone']
    }
  },
  subjects: [{
    type: Schema.Types.ObjectId,
    ref: 'Subject'
  }], // For teachers - subjects they can teach
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  },
  passwordResetToken: {
    type: String,
    select: false
  },
  passwordResetExpires: {
    type: Date,
    select: false
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String,
    select: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for multi-tenant queries and performance
userSchema.index({ organizationId: 1, branchId: 1 });
userSchema.index({ organizationId: 1, employeeId: 1 }, { unique: true });
userSchema.index({ organizationId: 1, email: 1 }, { unique: true });
userSchema.index({ organizationId: 1, role: 1, isActive: 1 });
userSchema.index({ organizationId: 1, 'employment.status': 1 });

// Text index for search
userSchema.index({
  firstName: 'text',
  lastName: 'text',
  email: 'text',
  employeeId: 'text'
});

// Virtuals
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

userSchema.virtual('age').get(function() {
  if (this.dateOfBirth) {
    return Math.floor((new Date() - this.dateOfBirth) / (365.25 * 24 * 60 * 60 * 1000));
  }
  return null;
});

userSchema.virtual('experienceYears').get(function() {
  if (this.employment.joinDate) {
    return Math.floor((new Date() - this.employment.joinDate) / (365.25 * 24 * 60 * 60 * 1000));
  }
  return 0;
});

userSchema.virtual('isEmployee').get(function() {
  return ['admin', 'principal', 'teacher', 'staff', 'accountant'].includes(this.role);
});

// Pre-save middleware
userSchema.pre('save', async function(next) {
  try {
    // Generate employee ID if not provided
    if (!this.employeeId && this.isNew) {
      const count = await this.constructor.countDocuments({
        organizationId: this.organizationId,
        branchId: this.branchId
      });
      const rolePrefix = this.role.substring(0, 3).toUpperCase();
      this.employeeId = `${rolePrefix}${String(count + 1).padStart(4, '0')}`;
    }

    // Hash password only if it has been modified
    if (this.isModified('password')) {
      const salt = await bcrypt.genSalt(12);
      this.password = await bcrypt.hash(this.password, salt);
    }

    // Set default permissions based on role
    if (this.isNew || this.isModified('role')) {
      this.permissions = this.getDefaultPermissions();
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Instance methods
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) {
    throw new Error('Password not found for user');
  }
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.getDefaultPermissions = function() {
  const permissionMap = {
    admin: [
      'users.create', 'users.read', 'users.update', 'users.delete',
      'students.create', 'students.read', 'students.update', 'students.delete',
      'classes.create', 'classes.read', 'classes.update', 'classes.delete',
      'subjects.create', 'subjects.read', 'subjects.update', 'subjects.delete',
      'grades.create', 'grades.read', 'grades.update', 'grades.delete',
      'payments.create', 'payments.read', 'payments.update', 'payments.delete',
      'reports.read', 'notifications.create', 'attendance.manage'
    ],
    principal: [
      'users.read', 'users.update',
      'students.create', 'students.read', 'students.update',
      'classes.create', 'classes.read', 'classes.update',
      'subjects.read', 'subjects.update',
      'grades.read', 'payments.read',
      'reports.read', 'notifications.create', 'attendance.view'
    ],
    teacher: [
      'students.read',
      'classes.read',
      'subjects.read',
      'grades.create', 'grades.read', 'grades.update',
      'attendance.mark', 'attendance.view',
      'notifications.read'
    ],
    parent: [
      'students.read.own',
      'grades.read.own',
      'payments.read.own',
      'attendance.read.own',
      'notifications.read'
    ],
    staff: [
      'students.read',
      'users.read',
      'notifications.read'
    ],
    accountant: [
      'payments.create', 'payments.read', 'payments.update',
      'students.read',
      'reports.financial'
    ]
  };

  return permissionMap[this.role] || [];
};

userSchema.methods.hasPermission = function(permission) {
  return this.permissions.includes(permission);
};

userSchema.methods.addPermission = function(permission) {
  if (!this.permissions.includes(permission)) {
    this.permissions.push(permission);
    return this.save();
  }
  return Promise.resolve(this);
};

userSchema.methods.removePermission = function(permission) {
  this.permissions = this.permissions.filter(p => p !== permission);
  return this.save();
};

userSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  return this.save({ validateBeforeSave: false });
};

userSchema.methods.generatePasswordResetToken = function() {
  const crypto = require('crypto');
  const resetToken = crypto.randomBytes(32).toString('hex');

  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

  return resetToken;
};

// Static methods
userSchema.statics.findByEmployeeId = function(organizationId, employeeId) {
  return this.findOne({
    organizationId,
    employeeId: employeeId.toUpperCase(),
    isActive: true
  });
};

userSchema.statics.findByEmail = function(organizationId, email) {
  return this.findOne({
    organizationId,
    email: email.toLowerCase(),
    isActive: true
  });
};

userSchema.statics.findTeachers = function(organizationId, branchId = null) {
  const query = {
    organizationId,
    role: 'teacher',
    isActive: true,
    'employment.status': 'active'
  };

  if (branchId) query.branchId = branchId;

  return this.find(query).populate('subjects', 'name code');
};

userSchema.statics.findByRole = function(organizationId, role, branchId = null) {
  const query = {
    organizationId,
    role,
    isActive: true
  };

  if (branchId) query.branchId = branchId;

  return this.find(query);
};

userSchema.statics.getEmployeeStats = async function(organizationId, branchId = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    isActive: true
  };

  if (branchId) matchStage.branchId = mongoose.Types.ObjectId(branchId);

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 },
        activeEmployees: {
          $sum: {
            $cond: [{ $eq: ['$employment.status', 'active'] }, 1, 0]
          }
        },
        avgSalary: { $avg: '$employment.salary' }
      }
    },
    {
      $project: {
        role: '$_id',
        count: 1,
        activeEmployees: 1,
        avgSalary: { $round: ['$avgSalary', 2] },
        _id: 0
      }
    }
  ]);
};

module.exports = mongoose.model('User', userSchema);