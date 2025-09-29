const mongoose = require('mongoose');

const guardianSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  relationship: {
    type: String,
    required: true,
    enum: ['father', 'mother', 'guardian', 'grandparent', 'uncle', 'aunt', 'other']
  },
  contact: {
    phone: {
      type: String,
      required: true
    },
    email: String,
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },
  occupation: String,
  isPrimary: {
    type: Boolean,
    default: false
  },
  emergencyContact: {
    type: Boolean,
    default: false
  }
});

const academicRecordSchema = new mongoose.Schema({
  academicYear: {
    type: String,
    required: true
  },
  gradeLevel: {
    type: String,
    required: true
  },
  section: String,
  subjects: [{
    subjectId: String,
    subjectName: String,
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    grades: [{
      examType: String,
      marks: Number,
      maxMarks: Number,
      grade: String,
      date: Date,
      remarks: String
    }],
    attendance: {
      totalClasses: Number,
      attendedClasses: Number,
      percentage: Number
    }
  }],
  overallGrade: String,
  rank: Number,
  promoted: {
    type: Boolean,
    default: false
  },
  remarks: String
});

const attendanceRecordSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'late', 'excused'],
    required: true
  },
  timeIn: Date,
  timeOut: Date,
  remarks: String,
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
});

const feeRecordSchema = new mongoose.Schema({
  academicYear: String,
  feeStructure: {
    tuition: Number,
    transportation: Number,
    meals: Number,
    activities: Number,
    library: Number,
    laboratory: Number,
    other: Number,
    total: Number
  },
  payments: [{
    paymentId: {
      type: String,
      unique: true
    },
    amount: Number,
    paymentDate: Date,
    paymentMethod: {
      type: String,
      enum: ['cash', 'check', 'bank_transfer', 'online', 'card']
    },
    receiptNumber: String,
    feeType: String,
    remarks: String,
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  balance: {
    type: Number,
    default: 0
  },
  lastPaymentDate: Date,
  dueDate: Date
});

const studentSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  organizationId: {
    type: String,
    required: true
  },
  branchId: {
    type: String,
    required: true
  },
  admissionInfo: {
    admissionNumber: {
      type: String,
      required: true
      // unique: true removed - index is created explicitly below
    },
    admissionDate: {
      type: Date,
      required: true
    },
    academicYear: {
      type: String,
      required: true
    },
    previousSchool: String,
    transferCertificate: String
  },
  currentGrade: {
    gradeLevel: {
      type: String,
      required: true
    },
    section: {
      type: String,
      required: true
    },
    rollNumber: String,
    classTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  guardianInfo: [guardianSchema],
  medicalInfo: {
    bloodGroup: String,
    allergies: [String],
    medications: [String],
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    },
    medicalConditions: [String],
    lastCheckupDate: Date
  },
  academicHistory: [academicRecordSchema],
  attendanceRecords: [attendanceRecordSchema],
  feeRecords: [feeRecordSchema],
  documents: [{
    type: String,
    filename: String,
    url: String,
    uploadDate: Date,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }],
  status: {
    type: String,
    enum: ['active', 'inactive', 'graduated', 'transferred', 'suspended'],
    default: 'active'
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

// Compound indexes for common queries
studentSchema.index({ organizationId: 1, branchId: 1 });
studentSchema.index({ organizationId: 1, 'currentGrade.gradeLevel': 1 });
studentSchema.index({ organizationId: 1, 'currentGrade.section': 1 });
studentSchema.index({ organizationId: 1, status: 1 });
studentSchema.index({ organizationId: 1, 'currentGrade.gradeLevel': 1, 'currentGrade.section': 1 });
// Create unique index for admissionNumber
studentSchema.index({ 'admissionInfo.admissionNumber': 1 }, { unique: true });
studentSchema.index({ status: 1 });
// Performance indexes for common queries
studentSchema.index({ userId: 1 });
studentSchema.index({ createdAt: -1 });
studentSchema.index({ updatedAt: -1 });

studentSchema.virtual('currentAcademicRecord').get(function() {
  const currentYear = new Date().getFullYear();
  return this.academicHistory.find(record =>
    record.academicYear.includes(currentYear.toString())
  );
});

studentSchema.virtual('currentFeeRecord').get(function() {
  const currentYear = new Date().getFullYear();
  return this.feeRecords.find(record =>
    record.academicYear.includes(currentYear.toString())
  );
});

studentSchema.virtual('attendancePercentage').get(function() {
  const currentYear = new Date().getFullYear();
  const currentMonthRecords = this.attendanceRecords.filter(record =>
    record.date.getFullYear() === currentYear
  );

  if (currentMonthRecords.length === 0) return 0;

  const presentDays = currentMonthRecords.filter(record =>
    record.status === 'present' || record.status === 'late'
  ).length;

  return Math.round((presentDays / currentMonthRecords.length) * 100);
});

studentSchema.virtual('primaryGuardian').get(function() {
  return this.guardianInfo.find(guardian => guardian.isPrimary) || this.guardianInfo[0];
});

studentSchema.virtual('outstandingFees').get(function() {
  const currentRecord = this.currentFeeRecord;
  return currentRecord ? currentRecord.balance : 0;
});

studentSchema.methods.generateStudentId = function() {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${this.organizationId}-${this.branchId}-${year}-${random}`;
};

studentSchema.methods.markAttendance = function(status, remarks = '', markedBy) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existingRecord = this.attendanceRecords.find(record =>
    record.date.getTime() === today.getTime()
  );

  if (existingRecord) {
    existingRecord.status = status;
    existingRecord.remarks = remarks;
    existingRecord.markedBy = markedBy;
  } else {
    this.attendanceRecords.push({
      date: today,
      status,
      remarks,
      markedBy,
      timeIn: status === 'present' || status === 'late' ? new Date() : null
    });
  }

  return this.save();
};

studentSchema.methods.addPayment = function(paymentData) {
  const currentRecord = this.currentFeeRecord;
  if (!currentRecord) {
    throw new Error('No fee record found for current academic year');
  }

  const paymentId = `PAY-${this.studentId}-${Date.now()}`;
  const payment = {
    paymentId,
    ...paymentData,
    paymentDate: new Date()
  };

  currentRecord.payments.push(payment);
  currentRecord.balance = Math.max(0, currentRecord.balance - paymentData.amount);
  currentRecord.lastPaymentDate = new Date();

  return this.save();
};

studentSchema.statics.findByOrganization = function(organizationId, filters = {}) {
  return this.find({
    organizationId,
    isActive: true,
    ...filters
  }).populate('userId', 'personalInfo');
};

studentSchema.statics.findByBranch = function(organizationId, branchId, filters = {}) {
  return this.find({
    organizationId,
    branchId,
    isActive: true,
    ...filters
  }).populate('userId', 'personalInfo');
};

studentSchema.statics.findByGrade = function(organizationId, gradeLevel, filters = {}) {
  return this.find({
    organizationId,
    'currentGrade.gradeLevel': gradeLevel,
    isActive: true,
    ...filters
  }).populate('userId', 'personalInfo');
};

module.exports = mongoose.model('Student', studentSchema);