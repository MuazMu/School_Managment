const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema({
  teacherId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: String,
    required: true,
    ref: 'User',
    index: true
  },
  organizationId: {
    type: String,
    required: true,
    index: true
  },
  branchId: {
    type: String,
    required: true,
    index: true
  },
  employeeId: {
    type: String,
    required: true,
    unique: true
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
      trim: true,
      index: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    alternatePhone: String,
    dateOfBirth: {
      type: Date,
      required: true
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true
    },
    bloodGroup: String,
    profilePicture: String,
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      pinCode: String
    },
    emergencyContact: {
      name: String,
      relationship: String,
      phone: String,
      email: String
    }
  },
  professionalInfo: {
    designation: {
      type: String,
      required: true,
      enum: ['Junior Teacher', 'Senior Teacher', 'Head Teacher', 'Assistant Professor',
             'Associate Professor', 'Professor', 'Lecturer', 'Instructor']
    },
    department: {
      type: String,
      required: true
    },
    joiningDate: {
      type: Date,
      required: true
    },
    employmentType: {
      type: String,
      enum: ['full-time', 'part-time', 'contract', 'visiting', 'temporary'],
      default: 'full-time'
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'on-leave', 'terminated', 'retired'],
      default: 'active',
      index: true
    },
    reportingTo: {
      teacherId: String,
      name: String
    },
    workLocation: String,
    officeRoom: String
  },
  qualifications: [{
    degree: {
      type: String,
      required: true
    },
    field: {
      type: String,
      required: true
    },
    institution: {
      type: String,
      required: true
    },
    year: {
      type: Number,
      required: true
    },
    percentage: Number,
    grade: String,
    certificateUrl: String
  }],
  expertise: {
    primarySubjects: [{
      subjectId: String,
      subjectName: String,
      level: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'expert']
      }
    }],
    secondarySubjects: [{
      subjectId: String,
      subjectName: String,
      level: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'expert']
      }
    }],
    specializations: [String],
    skills: [String],
    languages: [{
      language: String,
      proficiency: {
        type: String,
        enum: ['basic', 'intermediate', 'fluent', 'native']
      }
    }],
    certifications: [{
      name: String,
      issuingOrganization: String,
      issueDate: Date,
      expiryDate: Date,
      certificateNumber: String,
      certificateUrl: String
    }]
  },
  experience: [{
    organization: String,
    designation: String,
    from: Date,
    to: Date,
    isCurrent: Boolean,
    responsibilities: [String],
    achievements: [String]
  }],
  workload: {
    maxPeriodsPerWeek: {
      type: Number,
      default: 40
    },
    currentPeriodsPerWeek: {
      type: Number,
      default: 0
    },
    maxClassesPerDay: {
      type: Number,
      default: 8
    },
    preferredGradeLevels: [String],
    canTeachOnline: {
      type: Boolean,
      default: true
    }
  },
  availability: {
    weekdays: {
      monday: { available: Boolean, timeSlots: [{ start: String, end: String }] },
      tuesday: { available: Boolean, timeSlots: [{ start: String, end: String }] },
      wednesday: { available: Boolean, timeSlots: [{ start: String, end: String }] },
      thursday: { available: Boolean, timeSlots: [{ start: String, end: String }] },
      friday: { available: Boolean, timeSlots: [{ start: String, end: String }] },
      saturday: { available: Boolean, timeSlots: [{ start: String, end: String }] },
      sunday: { available: Boolean, timeSlots: [{ start: String, end: String }] }
    },
    exceptions: [{
      date: Date,
      available: Boolean,
      reason: String,
      timeSlots: [{ start: String, end: String }]
    }]
  },
  payroll: {
    salaryStructure: {
      basic: Number,
      allowances: [{
        type: String,
        amount: Number
      }],
      deductions: [{
        type: String,
        amount: Number
      }]
    },
    bankDetails: {
      accountNumber: String,
      accountHolderName: String,
      bankName: String,
      branchName: String,
      ifscCode: String
    },
    taxDetails: {
      panNumber: String,
      aadharNumber: String,
      pfNumber: String,
      esiNumber: String
    }
  },
  performanceMetrics: {
    overallRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    studentFeedbackRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },
    attendancePercentage: {
      type: Number,
      default: 0
    },
    completedCourses: {
      type: Number,
      default: 0
    },
    totalStudentsTaught: {
      type: Number,
      default: 0
    },
    averageStudentPerformance: {
      type: Number,
      default: 0
    },
    lastEvaluationDate: Date,
    nextEvaluationDate: Date
  },
  professionalDevelopment: [{
    type: {
      type: String,
      enum: ['workshop', 'seminar', 'conference', 'course', 'training', 'webinar']
    },
    title: String,
    organizer: String,
    date: Date,
    duration: String,
    certificateUrl: String,
    notes: String
  }],
  achievements: [{
    title: String,
    description: String,
    date: Date,
    category: {
      type: String,
      enum: ['academic', 'research', 'leadership', 'innovation', 'community', 'other']
    },
    documentUrl: String
  }],
  documents: [{
    type: {
      type: String,
      enum: ['resume', 'certificate', 'id-proof', 'address-proof', 'contract', 'other']
    },
    name: String,
    url: String,
    uploadDate: Date,
    expiryDate: Date
  }],
  leaves: {
    casualLeave: {
      total: { type: Number, default: 12 },
      used: { type: Number, default: 0 },
      remaining: { type: Number, default: 12 }
    },
    sickLeave: {
      total: { type: Number, default: 10 },
      used: { type: Number, default: 0 },
      remaining: { type: Number, default: 10 }
    },
    earnedLeave: {
      total: { type: Number, default: 15 },
      used: { type: Number, default: 0 },
      remaining: { type: Number, default: 15 }
    },
    otherLeave: {
      total: { type: Number, default: 0 },
      used: { type: Number, default: 0 },
      remaining: { type: Number, default: 0 }
    }
  },
  metadata: {
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },
    deletedAt: Date,
    deletedBy: String,
    createdBy: String,
    updatedBy: String,
    lastLogin: Date,
    loginCount: {
      type: Number,
      default: 0
    },
    notes: String,
    tags: [String]
  }
}, {
  timestamps: true
});

// Indexes for performance
teacherSchema.index({ organizationId: 1, branchId: 1, 'professionalInfo.status': 1 });
teacherSchema.index({ 'expertise.primarySubjects.subjectId': 1 });
teacherSchema.index({ 'professionalInfo.department': 1 });
teacherSchema.index({ 'metadata.isDeleted': 1, 'professionalInfo.status': 1 });

// Virtual for full name
teacherSchema.virtual('fullName').get(function() {
  return `${this.personalInfo.firstName} ${this.personalInfo.lastName}`;
});

// Method to check availability for a specific time
teacherSchema.methods.isAvailable = function(date, startTime, endTime) {
  const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][date.getDay()];
  const weekdayAvailability = this.availability.weekdays[dayOfWeek];

  if (!weekdayAvailability.available) {
    return false;
  }

  // Check if time falls within available slots
  for (let slot of weekdayAvailability.timeSlots) {
    if (startTime >= slot.start && endTime <= slot.end) {
      return true;
    }
  }

  // Check exceptions
  const exception = this.availability.exceptions.find(e =>
    e.date.toDateString() === date.toDateString()
  );

  if (exception) {
    if (!exception.available) return false;
    for (let slot of exception.timeSlots) {
      if (startTime >= slot.start && endTime <= slot.end) {
        return true;
      }
    }
  }

  return false;
};

// Method to calculate workload percentage
teacherSchema.methods.getWorkloadPercentage = function() {
  return (this.workload.currentPeriodsPerWeek / this.workload.maxPeriodsPerWeek) * 100;
};

// Pre-save middleware to update remaining leaves
teacherSchema.pre('save', function(next) {
  if (this.leaves) {
    this.leaves.casualLeave.remaining = this.leaves.casualLeave.total - this.leaves.casualLeave.used;
    this.leaves.sickLeave.remaining = this.leaves.sickLeave.total - this.leaves.sickLeave.used;
    this.leaves.earnedLeave.remaining = this.leaves.earnedLeave.total - this.leaves.earnedLeave.used;
    this.leaves.otherLeave.remaining = this.leaves.otherLeave.total - this.leaves.otherLeave.used;
  }
  next();
});

const Teacher = mongoose.model('Teacher', teacherSchema);

module.exports = Teacher;