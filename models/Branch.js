const mongoose = require('mongoose');
const { Schema } = mongoose;


const branchSchema = new Schema({
  organizationId: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Branch name is required'],
    trim: true,
    maxlength: [100, 'Branch name cannot exceed 100 characters']
  },
  code: {
    type: String,
    required: [true, 'Branch code is required'],
    uppercase: true,
    trim: true,
    match: [/^[A-Z0-9]{2,8}$/, 'Branch code must be 2-8 alphanumeric characters']
  },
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
    },
    coordinates: {
      latitude: {
        type: Number,
        min: [-90, 'Latitude must be between -90 and 90'],
        max: [90, 'Latitude must be between -90 and 90']
      },
      longitude: {
        type: Number,
        min: [-180, 'Longitude must be between -180 and 180'],
        max: [180, 'Longitude must be between -180 and 180']
      }
    }
  },
  contact: {
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^\+?[\d\s\-\(\)]{10,15}$/, 'Please provide a valid phone number']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
    }
  },
  principalId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    validate: {
      validator: async function(value) {
        if (!value) return true; // Principal is optional
        const User = mongoose.model('User');
        const user = await User.findOne({
          _id: value,
          organizationId: this.organizationId,
          role: { $in: ['admin', 'principal', 'teacher'] },
          isActive: true
        });
        return !!user;
      },
      message: 'Principal must be an active admin, principal, or teacher in the same organization'
    }
  },
  capacity: {
    students: {
      type: Number,
      min: [1, 'Student capacity must be at least 1'],
      default: 500
    },
    teachers: {
      type: Number,
      min: [1, 'Teacher capacity must be at least 1'],
      default: 50
    },
    classes: {
      type: Number,
      min: [1, 'Class capacity must be at least 1'],
      default: 20
    }
  },
  facilities: [{
    type: String,
    enum: ['library', 'laboratory', 'playground', 'auditorium', 'cafeteria', 'transport', 'hostel', 'medical'],
    trim: true
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for multi-tenant queries
branchSchema.index({ organizationId: 1, code: 1 }, { unique: true });
branchSchema.index({ organizationId: 1, isActive: 1 });
branchSchema.index({ organizationId: 1, principalId: 1 });

// Text index for search
branchSchema.index({
  name: 'text',
  'address.city': 'text',
  'address.state': 'text'
});

// Virtuals
branchSchema.virtual('fullAddress').get(function() {
  const addr = this.address;
  return `${addr.street}, ${addr.city}, ${addr.state}, ${addr.country} - ${addr.postalCode}`;
});

branchSchema.virtual('currentUtilization', {
  ref: 'Student',
  localField: '_id',
  foreignField: 'branchId',
  count: true,
  match: { isActive: true }
});

// Pre-save middleware
branchSchema.pre('save', function(next) {
  // Generate branch code if not provided
  if (!this.code && this.name) {
    this.code = this.name.replace(/[^A-Z0-9]/gi, '').toUpperCase().substring(0, 4);
  }
  next();
});

// Pre-remove middleware to check dependencies
branchSchema.pre('remove', async function(next) {
  const Student = mongoose.model('Student');
  const User = mongoose.model('User');
  const Class = mongoose.model('Class');

  try {
    const studentCount = await Student.countDocuments({ branchId: this._id, isActive: true });
    const userCount = await User.countDocuments({ branchId: this._id, isActive: true });
    const classCount = await Class.countDocuments({ branchId: this._id, isActive: true });

    if (studentCount > 0 || userCount > 0 || classCount > 0) {
      throw new Error('Cannot delete branch with active students, users, or classes. Please transfer or deactivate them first.');
    }
    next();
  } catch (error) {
    next(error);
  }
});

// Static methods
branchSchema.statics.findByOrganization = function(organizationId, activeOnly = true) {
  const query = { organizationId };
  if (activeOnly) query.isActive = true;
  return this.find(query).populate('principalId', 'firstName lastName email');
};

branchSchema.statics.findByCode = function(organizationId, code) {
  return this.findOne({
    organizationId,
    code: code.toUpperCase(),
    isActive: true
  });
};

branchSchema.statics.getUtilizationStats = async function(organizationId) {
  const Student = mongoose.model('Student');
  const User = mongoose.model('User');
  const Class = mongoose.model('Class');

  const branches = await this.find({ organizationId, isActive: true });
  const stats = [];

  for (const branch of branches) {
    const studentCount = await Student.countDocuments({ branchId: branch._id, isActive: true });
    const teacherCount = await User.countDocuments({
      branchId: branch._id,
      role: 'teacher',
      isActive: true
    });
    const classCount = await Class.countDocuments({ branchId: branch._id, isActive: true });

    stats.push({
      branch: branch.name,
      branchId: branch._id,
      students: {
        current: studentCount,
        capacity: branch.capacity.students,
        utilization: Math.round((studentCount / branch.capacity.students) * 100)
      },
      teachers: {
        current: teacherCount,
        capacity: branch.capacity.teachers,
        utilization: Math.round((teacherCount / branch.capacity.teachers) * 100)
      },
      classes: {
        current: classCount,
        capacity: branch.capacity.classes,
        utilization: Math.round((classCount / branch.capacity.classes) * 100)
      }
    });
  }

  return stats;
};

// Instance methods
branchSchema.methods.updateCapacity = function(type, newCapacity) {
  if (['students', 'teachers', 'classes'].includes(type)) {
    this.capacity[type] = newCapacity;
    return this.save();
  }
  throw new Error('Invalid capacity type. Must be students, teachers, or classes.');
};

branchSchema.methods.addFacility = function(facility) {
  const validFacilities = ['library', 'laboratory', 'playground', 'auditorium', 'cafeteria', 'transport', 'hostel', 'medical'];
  if (validFacilities.includes(facility) && !this.facilities.includes(facility)) {
    this.facilities.push(facility);
    return this.save();
  }
  return Promise.resolve(this);
};

branchSchema.methods.removeFacility = function(facility) {
  this.facilities = this.facilities.filter(f => f !== facility);
  return this.save();
};

branchSchema.methods.hasFacility = function(facility) {
  return this.facilities.includes(facility);
};

branchSchema.methods.getStudentCount = async function() {
  const Student = mongoose.model('Student');
  return await Student.countDocuments({ branchId: this._id, isActive: true });
};

branchSchema.methods.getTeacherCount = async function() {
  const User = mongoose.model('User');
  return await User.countDocuments({
    branchId: this._id,
    role: 'teacher',
    isActive: true
  });
};

module.exports = mongoose.model('Branch', branchSchema);