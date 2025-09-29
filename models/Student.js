const mongoose = require('mongoose');
const { Schema } = mongoose;

const studentSchema = new Schema({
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
  studentId: {
    type: String,
    required: [true, 'Student ID is required'],
    uppercase: true,
    trim: true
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
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email'],
    sparse: true // Allow null values but ensure uniqueness when provided
  },
  phone: {
    type: String,
    match: [/^\+?[\d\s\-\(\)]{10,15}$/, 'Please provide a valid phone number']
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required'],
    validate: {
      validator: function(value) {
        const age = (new Date() - value) / (365.25 * 24 * 60 * 60 * 1000);
        return age >= 3 && age <= 25; // Reasonable age range for students
      },
      message: 'Student age must be between 3 and 25 years'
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
  bloodGroup: {
    type: String,
    enum: {
      values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      message: 'Blood group must be a valid type (A+, A-, B+, B-, AB+, AB-, O+, O-)'
    }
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
    }
  },
  parents: [{
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Parent user ID is required']
    },
    relationship: {
      type: String,
      required: [true, 'Relationship is required'],
      enum: {
        values: ['father', 'mother', 'guardian', 'stepfather', 'stepmother'],
        message: 'Relationship must be father, mother, guardian, stepfather, or stepmother'
      }
    },
    isPrimary: {
      type: Boolean,
      default: false
    }
  }],
  currentClass: {
    classId: {
      type: Schema.Types.ObjectId,
      ref: 'Class',
      required: [true, 'Current class is required']
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
      uppercase: true,
      trim: true
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      trim: true
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      match: [/^\d{4}-\d{4}$/, 'Academic year must be in format YYYY-YYYY']
    }
  },
  previousEducation: [{
    institution: {
      type: String,
      required: [true, 'Institution name is required'],
      trim: true
    },
    grade: {
      type: String,
      required: [true, 'Grade/Class is required'],
      trim: true
    },
    yearCompleted: {
      type: Number,
      required: [true, 'Year completed is required'],
      min: [1990, 'Year must be after 1990'],
      max: [new Date().getFullYear(), 'Year cannot be in the future']
    },
    percentage: {
      type: Number,
      min: [0, 'Percentage cannot be negative'],
      max: [100, 'Percentage cannot exceed 100']
    },
    board: {
      type: String,
      trim: true
    }
  }],
  medical: {
    allergies: [{
      type: String,
      trim: true
    }],
    medications: [{
      name: String,
      dosage: String,
      frequency: String
    }],
    conditions: [{
      type: String,
      trim: true
    }],
    doctorContact: {
      name: String,
      phone: String,
      hospital: String
    },
    bloodType: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    },
    emergencyContact: {
      name: String,
      relationship: String,
      phone: String
    }
  },
  admissionDate: {
    type: Date,
    required: [true, 'Admission date is required'],
    default: Date.now
  },
  profilePicture: {
    type: String,
    match: [/^https?:\/\/.+/, 'Profile picture must be a valid URL']
  },
  status: {
    type: String,
    enum: {
      values: ['active', 'inactive', 'graduated', 'transferred', 'expelled', 'dropout'],
      message: 'Status must be active, inactive, graduated, transferred, expelled, or dropout'
    },
    default: 'active',
    index: true
  },
  transport: {
    required: {
      type: Boolean,
      default: false
    },
    routeId: {
      type: Schema.Types.ObjectId,
      ref: 'TransportRoute'
    },
    pickupPoint: String,
    dropPoint: String
  },
  hostel: {
    required: {
      type: Boolean,
      default: false
    },
    roomNumber: String,
    blockName: String
  },
  scholarships: [{
    name: String,
    amount: Number,
    percentage: Number,
    academicYear: String,
    isActive: Boolean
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

// Compound indexes for multi-tenant queries and performance
studentSchema.index({ organizationId: 1, branchId: 1 });
studentSchema.index({ organizationId: 1, studentId: 1 }, { unique: true });
studentSchema.index({ organizationId: 1, 'currentClass.classId': 1 });
studentSchema.index({ organizationId: 1, 'currentClass.academicYear': 1 });
studentSchema.index({ organizationId: 1, status: 1, isActive: 1 });
studentSchema.index({ organizationId: 1, admissionDate: 1 });

// Sparse index for email (allows null but ensures uniqueness when present)
studentSchema.index({ organizationId: 1, email: 1 }, { unique: true, sparse: true });

// Text index for search
studentSchema.index({
  firstName: 'text',
  lastName: 'text',
  studentId: 'text',
  email: 'text'
});

// Virtuals
studentSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

studentSchema.virtual('age').get(function() {
  if (this.dateOfBirth) {
    return Math.floor((new Date() - this.dateOfBirth) / (365.25 * 24 * 60 * 60 * 1000));
  }
  return null;
});

studentSchema.virtual('primaryParent').get(function() {
  return this.parents.find(parent => parent.isPrimary);
});

studentSchema.virtual('currentGrade').get(function() {
  return this.currentClass.classId ? this.currentClass.classId.grade : null;
});

// Pre-save middleware
studentSchema.pre('save', async function(next) {
  try {
    // Generate student ID if not provided
    if (!this.studentId && this.isNew) {
      const currentYear = new Date().getFullYear();
      const count = await this.constructor.countDocuments({
        organizationId: this.organizationId,
        branchId: this.branchId,
        admissionDate: {
          $gte: new Date(currentYear, 0, 1),
          $lt: new Date(currentYear + 1, 0, 1)
        }
      });

      // Format: STU + YEAR + BRANCH_CODE + SEQUENTIAL_NUMBER
      const Branch = mongoose.model('Branch');
      const branch = await Branch.findById(this.branchId);
      const branchCode = branch ? branch.code.substring(0, 2) : 'XX';

      this.studentId = `STU${currentYear}${branchCode}${String(count + 1).padStart(4, '0')}`;
    }

    // Ensure only one primary parent
    const primaryParents = this.parents.filter(parent => parent.isPrimary);
    if (primaryParents.length > 1) {
      // Keep the first one as primary, set others to false
      this.parents.forEach((parent, index) => {
        if (index > 0 && parent.isPrimary) {
          parent.isPrimary = false;
        }
      });
    } else if (primaryParents.length === 0 && this.parents.length > 0) {
      // Set the first parent as primary if none is set
      this.parents[0].isPrimary = true;
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Pre-validate middleware
studentSchema.pre('validate', function(next) {
  // Ensure at least one parent is provided
  if (!this.parents || this.parents.length === 0) {
    this.invalidate('parents', 'At least one parent/guardian is required');
  }

  // Validate roll number uniqueness within class and section
  if (this.currentClass && this.currentClass.rollNumber) {
    this.constructor.findOne({
      organizationId: this.organizationId,
      'currentClass.classId': this.currentClass.classId,
      'currentClass.section': this.currentClass.section,
      'currentClass.rollNumber': this.currentClass.rollNumber,
      'currentClass.academicYear': this.currentClass.academicYear,
      _id: { $ne: this._id },
      isActive: true
    }).then(existingStudent => {
      if (existingStudent) {
        this.invalidate('currentClass.rollNumber', 'Roll number already exists in this class and section');
      }
      next();
    }).catch(next);
  } else {
    next();
  }
});

// Instance methods
studentSchema.methods.addParent = function(userId, relationship, isPrimary = false) {
  // If setting as primary, unset other primary parents
  if (isPrimary) {
    this.parents.forEach(parent => {
      parent.isPrimary = false;
    });
  }

  // Check if parent already exists
  const existingParent = this.parents.find(parent =>
    parent.userId.toString() === userId.toString()
  );

  if (existingParent) {
    existingParent.relationship = relationship;
    existingParent.isPrimary = isPrimary;
  } else {
    this.parents.push({ userId, relationship, isPrimary });
  }

  return this.save();
};

studentSchema.methods.removeParent = function(userId) {
  this.parents = this.parents.filter(parent =>
    parent.userId.toString() !== userId.toString()
  );

  // If removed parent was primary and others exist, set first as primary
  if (this.parents.length > 0 && !this.parents.some(parent => parent.isPrimary)) {
    this.parents[0].isPrimary = true;
  }

  return this.save();
};

studentSchema.methods.updateClass = function(classId, section, rollNumber, academicYear) {
  this.currentClass = {
    classId,
    section: section.toUpperCase(),
    rollNumber,
    academicYear
  };
  return this.save();
};

studentSchema.methods.addPreviousEducation = function(education) {
  this.previousEducation.push(education);
  return this.save();
};

studentSchema.methods.updateMedicalInfo = function(medicalData) {
  this.medical = { ...this.medical.toObject(), ...medicalData };
  return this.save();
};

studentSchema.methods.addScholarship = function(scholarship) {
  this.scholarships.push({
    ...scholarship,
    isActive: true
  });
  return this.save();
};

studentSchema.methods.deactivateScholarship = function(scholarshipName) {
  const scholarship = this.scholarships.find(s => s.name === scholarshipName);
  if (scholarship) {
    scholarship.isActive = false;
    return this.save();
  }
  return Promise.resolve(this);
};

studentSchema.methods.getCurrentAge = function() {
  return this.age;
};

studentSchema.methods.getAcademicHistory = async function() {
  const Grade = mongoose.model('Grade');
  return await Grade.find({
    studentId: this._id,
    organizationId: this.organizationId
  }).populate('subjectId', 'name code').sort({ createdAt: -1 });
};

// Static methods
studentSchema.statics.findByStudentId = function(organizationId, studentId) {
  return this.findOne({
    organizationId,
    studentId: studentId.toUpperCase(),
    isActive: true
  });
};

studentSchema.statics.findByClass = function(organizationId, classId, section = null, academicYear = null) {
  const query = {
    organizationId,
    'currentClass.classId': classId,
    isActive: true,
    status: 'active'
  };

  if (section) query['currentClass.section'] = section.toUpperCase();
  if (academicYear) query['currentClass.academicYear'] = academicYear;

  return this.find(query).populate('currentClass.classId', 'name grade');
};

studentSchema.statics.findByParent = function(organizationId, parentUserId) {
  return this.find({
    organizationId,
    'parents.userId': parentUserId,
    isActive: true
  }).populate('currentClass.classId', 'name grade section');
};

studentSchema.statics.getEnrollmentStats = async function(organizationId, branchId = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    isActive: true
  };

  if (branchId) matchStage.branchId = mongoose.Types.ObjectId(branchId);

  return this.aggregate([
    { $match: matchStage },
    {
      $lookup: {
        from: 'classes',
        localField: 'currentClass.classId',
        foreignField: '_id',
        as: 'classInfo'
      }
    },
    { $unwind: '$classInfo' },
    {
      $group: {
        _id: {
          grade: '$classInfo.grade',
          academicYear: '$currentClass.academicYear'
        },
        totalStudents: { $sum: 1 },
        maleStudents: {
          $sum: { $cond: [{ $eq: ['$gender', 'male'] }, 1, 0] }
        },
        femaleStudents: {
          $sum: { $cond: [{ $eq: ['$gender', 'female'] }, 1, 0] }
        }
      }
    },
    {
      $project: {
        grade: '$_id.grade',
        academicYear: '$_id.academicYear',
        totalStudents: 1,
        maleStudents: 1,
        femaleStudents: 1,
        _id: 0
      }
    },
    { $sort: { grade: 1, academicYear: -1 } }
  ]);
};

studentSchema.statics.searchStudents = function(organizationId, searchTerm, branchId = null) {
  const query = {
    organizationId,
    isActive: true,
    $or: [
      { firstName: { $regex: searchTerm, $options: 'i' } },
      { lastName: { $regex: searchTerm, $options: 'i' } },
      { studentId: { $regex: searchTerm, $options: 'i' } },
      { email: { $regex: searchTerm, $options: 'i' } }
    ]
  };

  if (branchId) query.branchId = branchId;

  return this.find(query)
    .populate('currentClass.classId', 'name grade section')
    .populate('parents.userId', 'firstName lastName email phone')
    .limit(50); // Limit search results
};

module.exports = mongoose.model('Student', studentSchema);