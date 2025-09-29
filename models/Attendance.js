const mongoose = require('mongoose');
const { Schema } = mongoose;

const attendanceSchema = new Schema({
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
    type: Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student ID is required'],
    index: true
  },
  classId: {
    type: Schema.Types.ObjectId,
    ref: 'Class',
    required: [true, 'Class ID is required'],
    index: true
  },
  subjectId: {
    type: Schema.Types.ObjectId,
    ref: 'Subject',
    index: true
  },
  teacherId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Teacher ID is required'],
    validate: {
      validator: async function(value) {
        const User = mongoose.model('User');
        const teacher = await User.findOne({
          _id: value,
          organizationId: this.organizationId,
          role: { $in: ['teacher', 'principal', 'admin'] },
          isActive: true
        });
        return !!teacher;
      },
      message: 'Teacher must be an active teacher, principal, or admin in the same organization'
    }
  },
  date: {
    type: Date,
    required: [true, 'Attendance date is required'],
    index: true
  },
  academicYear: {
    type: String,
    required: [true, 'Academic year is required'],
    match: [/^\d{4}-\d{4}$/, 'Academic year must be in format YYYY-YYYY'],
    index: true
  },
  term: {
    type: String,
    enum: {
      values: ['1st Term', '2nd Term', '3rd Term', 'Annual'],
      message: 'Term must be 1st Term, 2nd Term, 3rd Term, or Annual'
    },
    index: true
  },
  period: {
    number: {
      type: Number,
      min: [1, 'Period number must be at least 1'],
      max: [10, 'Period number cannot exceed 10']
    },
    name: {
      type: String,
      trim: true
    },
    startTime: {
      type: String,
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Start time must be in HH:MM format']
    },
    endTime: {
      type: String,
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'End time must be in HH:MM format']
    }
  },
  status: {
    type: String,
    required: [true, 'Attendance status is required'],
    enum: {
      values: ['present', 'absent', 'late', 'excused', 'sick', 'holiday', 'suspended'],
      message: 'Status must be present, absent, late, excused, sick, holiday, or suspended'
    },
    index: true
  },
  timeIn: {
    type: Date
  },
  timeOut: {
    type: Date
  },
  lateMinutes: {
    type: Number,
    min: [0, 'Late minutes cannot be negative'],
    default: 0
  },
  earlyLeaveMinutes: {
    type: Number,
    min: [0, 'Early leave minutes cannot be negative'],
    default: 0
  },
  location: {
    type: String,
    enum: ['classroom', 'library', 'laboratory', 'playground', 'auditorium', 'cafeteria', 'field_trip', 'online'],
    default: 'classroom'
  },
  method: {
    type: String,
    enum: ['manual', 'biometric', 'rfid', 'qr_code', 'mobile_app', 'facial_recognition'],
    default: 'manual',
    index: true
  },
  device: {
    id: {
      type: String,
      trim: true
    },
    name: {
      type: String,
      trim: true
    },
    location: {
      type: String,
      trim: true
    }
  },
  verification: {
    requiresApproval: {
      type: Boolean,
      default: false
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: {
      type: Date
    },
    isVerified: {
      type: Boolean,
      default: true
    },
    verificationNotes: {
      type: String,
      maxlength: [500, 'Verification notes cannot exceed 500 characters']
    }
  },
  remarks: {
    type: String,
    maxlength: [500, 'Remarks cannot exceed 500 characters']
  },
  parentNotified: {
    type: Boolean,
    default: false
  },
  parentNotificationSentAt: {
    type: Date
  },
  markedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Marked by user is required']
  },
  markedAt: {
    type: Date,
    default: Date.now
  },
  corrections: [{
    correctedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    correctedAt: {
      type: Date,
      default: Date.now
    },
    previousStatus: {
      type: String,
      required: true
    },
    newStatus: {
      type: String,
      required: true
    },
    reason: {
      type: String,
      required: [true, 'Correction reason is required'],
      maxlength: [200, 'Correction reason cannot exceed 200 characters']
    }
  }],
  metadata: {
    ip_address: String,
    user_agent: String,
    gps_coordinates: {
      latitude: Number,
      longitude: Number
    },
    photo_url: String,
    confidence_score: {
      type: Number,
      min: 0,
      max: 1
    }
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

// Compound indexes for multi-tenant queries and performance
attendanceSchema.index({ organizationId: 1, studentId: 1, date: 1 });
attendanceSchema.index({ organizationId: 1, classId: 1, date: 1, status: 1 });
attendanceSchema.index({ organizationId: 1, teacherId: 1, date: 1 });
attendanceSchema.index({ organizationId: 1, branchId: 1, academicYear: 1 });
attendanceSchema.index({ organizationId: 1, date: 1, method: 1 });

// Unique index to prevent duplicate attendance records
attendanceSchema.index({
  organizationId: 1,
  studentId: 1,
  date: 1,
  'period.number': 1,
  subjectId: 1
}, {
  unique: true,
  partialFilterExpression: { 'period.number': { $exists: true } }
});

// Unique index for daily attendance (when period is not specified)
attendanceSchema.index({
  organizationId: 1,
  studentId: 1,
  date: 1
}, {
  unique: true,
  partialFilterExpression: { 'period.number': { $exists: false } }
});

// Virtuals
attendanceSchema.virtual('isPresent').get(function() {
  return this.status === 'present';
});

attendanceSchema.virtual('isAbsent').get(function() {
  return ['absent', 'sick'].includes(this.status);
});

attendanceSchema.virtual('isLate').get(function() {
  return this.status === 'late' || this.lateMinutes > 0;
});

attendanceSchema.virtual('totalMinutesPresent').get(function() {
  if (this.timeIn && this.timeOut) {
    const duration = (this.timeOut - this.timeIn) / (1000 * 60); // Convert to minutes
    return Math.max(0, duration - this.earlyLeaveMinutes);
  }
  return this.status === 'present' ? (this.period.endTime ? 45 : 360) : 0; // Default period/day duration
});

attendanceSchema.virtual('attendancePercentage').get(function() {
  if (this.timeIn && this.timeOut && this.period.startTime && this.period.endTime) {
    const totalPeriodMinutes = this.calculatePeriodDuration();
    return Math.min(100, (this.totalMinutesPresent / totalPeriodMinutes) * 100);
  }
  return this.status === 'present' ? 100 : 0;
});

attendanceSchema.virtual('hasCorrections').get(function() {
  return this.corrections && this.corrections.length > 0;
});

// Pre-save middleware
attendanceSchema.pre('save', function(next) {
  try {
    // Calculate late minutes if timeIn is provided
    if (this.timeIn && this.period.startTime) {
      const scheduledTime = this.parseTimeString(this.period.startTime);
      const actualTime = this.timeIn.getHours() * 60 + this.timeIn.getMinutes();

      if (actualTime > scheduledTime) {
        this.lateMinutes = actualTime - scheduledTime;
        if (this.status === 'present' && this.lateMinutes > 0) {
          this.status = 'late';
        }
      }
    }

    // Calculate early leave minutes if timeOut is provided
    if (this.timeOut && this.period.endTime) {
      const scheduledEndTime = this.parseTimeString(this.period.endTime);
      const actualEndTime = this.timeOut.getHours() * 60 + this.timeOut.getMinutes();

      if (actualEndTime < scheduledEndTime) {
        this.earlyLeaveMinutes = scheduledEndTime - actualEndTime;
      }
    }

    // Set default term based on date if not provided
    if (!this.term && this.date) {
      this.term = this.calculateTermFromDate(this.date);
    }

    // Auto-approve attendance if not requiring approval
    if (!this.verification.requiresApproval) {
      this.verification.isVerified = true;
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Instance methods
attendanceSchema.methods.parseTimeString = function(timeString) {
  const [hours, minutes] = timeString.split(':').map(Number);
  return hours * 60 + minutes;
};

attendanceSchema.methods.calculatePeriodDuration = function() {
  if (this.period.startTime && this.period.endTime) {
    const startMinutes = this.parseTimeString(this.period.startTime);
    const endMinutes = this.parseTimeString(this.period.endTime);
    return endMinutes - startMinutes;
  }
  return 45; // Default period duration
};

attendanceSchema.methods.calculateTermFromDate = function(date) {
  const month = date.getMonth() + 1; // JavaScript months are 0-indexed

  if (month >= 4 && month <= 7) return '1st Term';
  if (month >= 8 && month <= 11) return '2nd Term';
  if (month >= 12 || month <= 3) return '3rd Term';

  return '1st Term';
};

attendanceSchema.methods.markPresent = function(timeIn = null, markedBy = null) {
  this.status = 'present';
  this.timeIn = timeIn || new Date();
  if (markedBy) this.markedBy = markedBy;
  this.markedAt = new Date();

  return this.save();
};

attendanceSchema.methods.markAbsent = function(reason = '', markedBy = null) {
  this.status = 'absent';
  if (reason) this.remarks = reason;
  if (markedBy) this.markedBy = markedBy;
  this.markedAt = new Date();

  return this.save();
};

attendanceSchema.methods.markLate = function(timeIn, lateMinutes, markedBy = null) {
  this.status = 'late';
  this.timeIn = timeIn;
  this.lateMinutes = lateMinutes;
  if (markedBy) this.markedBy = markedBy;
  this.markedAt = new Date();

  return this.save();
};

attendanceSchema.methods.addCorrection = function(correctedBy, newStatus, reason) {
  const previousStatus = this.status;

  this.corrections.push({
    correctedBy,
    correctedAt: new Date(),
    previousStatus,
    newStatus,
    reason
  });

  this.status = newStatus;
  return this.save();
};

attendanceSchema.methods.approve = function(approvedBy, notes = '') {
  this.verification.isVerified = true;
  this.verification.approvedBy = approvedBy;
  this.verification.approvedAt = new Date();
  if (notes) this.verification.verificationNotes = notes;

  return this.save();
};

attendanceSchema.methods.reject = function(rejectedBy, reason) {
  this.verification.isVerified = false;
  this.verification.approvedBy = rejectedBy;
  this.verification.approvedAt = new Date();
  this.verification.verificationNotes = reason;

  return this.save();
};

attendanceSchema.methods.notifyParent = function() {
  this.parentNotified = true;
  this.parentNotificationSentAt = new Date();

  return this.save();
};

// Static methods
attendanceSchema.statics.findStudentAttendance = function(organizationId, studentId, startDate = null, endDate = null) {
  const query = {
    organizationId,
    studentId,
    isActive: true
  };

  if (startDate && endDate) {
    query.date = { $gte: startDate, $lte: endDate };
  } else if (startDate) {
    query.date = { $gte: startDate };
  } else if (endDate) {
    query.date = { $lte: endDate };
  }

  return this.find(query)
    .populate('subjectId', 'name code')
    .populate('teacherId', 'firstName lastName')
    .sort({ date: -1, 'period.number': 1 });
};

attendanceSchema.statics.findClassAttendance = function(organizationId, classId, date, subjectId = null) {
  const query = {
    organizationId,
    classId,
    date,
    isActive: true
  };

  if (subjectId) query.subjectId = subjectId;

  return this.find(query)
    .populate('studentId', 'firstName lastName studentId')
    .populate('subjectId', 'name code')
    .sort({ 'studentId.firstName': 1 });
};

attendanceSchema.statics.calculateAttendanceStats = async function(organizationId, studentId, academicYear, term = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    studentId: mongoose.Types.ObjectId(studentId),
    academicYear,
    isActive: true
  };

  if (term) matchStage.term = term;

  const result = await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalDays: { $sum: 1 },
        presentDays: {
          $sum: {
            $cond: [{ $eq: ['$status', 'present'] }, 1, 0]
          }
        },
        lateDays: {
          $sum: {
            $cond: [{ $eq: ['$status', 'late'] }, 1, 0]
          }
        },
        absentDays: {
          $sum: {
            $cond: [{ $in: ['$status', ['absent', 'sick']] }, 1, 0]
          }
        },
        excusedDays: {
          $sum: {
            $cond: [{ $eq: ['$status', 'excused'] }, 1, 0]
          }
        },
        totalLateMinutes: { $sum: '$lateMinutes' }
      }
    },
    {
      $project: {
        totalDays: 1,
        presentDays: 1,
        lateDays: 1,
        absentDays: 1,
        excusedDays: 1,
        totalLateMinutes: 1,
        attendancePercentage: {
          $round: [
            { $multiply: [{ $divide: [{ $add: ['$presentDays', '$lateDays'] }, '$totalDays'] }, 100] },
            2
          ]
        },
        _id: 0
      }
    }
  ]);

  return result[0] || {
    totalDays: 0,
    presentDays: 0,
    lateDays: 0,
    absentDays: 0,
    excusedDays: 0,
    totalLateMinutes: 0,
    attendancePercentage: 0
  };
};

attendanceSchema.statics.getClassAttendanceStats = async function(organizationId, classId, date) {
  const result = await this.aggregate([
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        classId: mongoose.Types.ObjectId(classId),
        date: date,
        isActive: true
      }
    },
    {
      $group: {
        _id: null,
        totalStudents: { $sum: 1 },
        presentCount: {
          $sum: {
            $cond: [{ $eq: ['$status', 'present'] }, 1, 0]
          }
        },
        absentCount: {
          $sum: {
            $cond: [{ $in: ['$status', ['absent', 'sick']] }, 1, 0]
          }
        },
        lateCount: {
          $sum: {
            $cond: [{ $eq: ['$status', 'late'] }, 1, 0]
          }
        },
        excusedCount: {
          $sum: {
            $cond: [{ $eq: ['$status', 'excused'] }, 1, 0]
          }
        }
      }
    },
    {
      $project: {
        totalStudents: 1,
        presentCount: 1,
        absentCount: 1,
        lateCount: 1,
        excusedCount: 1,
        attendanceRate: {
          $round: [
            { $multiply: [{ $divide: [{ $add: ['$presentCount', '$lateCount'] }, '$totalStudents'] }, 100] },
            2
          ]
        },
        _id: 0
      }
    }
  ]);

  return result[0] || {
    totalStudents: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    excusedCount: 0,
    attendanceRate: 0
  };
};

attendanceSchema.statics.findAbsentees = function(organizationId, date, branchId = null, classId = null) {
  const query = {
    organizationId,
    date,
    status: { $in: ['absent', 'sick'] },
    isActive: true
  };

  if (branchId) query.branchId = branchId;
  if (classId) query.classId = classId;

  return this.find(query)
    .populate('studentId', 'firstName lastName studentId phone')
    .populate('classId', 'name grade section')
    .populate('studentId.parents.userId', 'firstName lastName email phone', null, { 'parents.isPrimary': true });
};

attendanceSchema.statics.findLateArrivals = function(organizationId, date, minLateMinutes = 5, branchId = null) {
  const query = {
    organizationId,
    date,
    $or: [
      { status: 'late' },
      { lateMinutes: { $gte: minLateMinutes } }
    ],
    isActive: true
  };

  if (branchId) query.branchId = branchId;

  return this.find(query)
    .populate('studentId', 'firstName lastName studentId')
    .populate('classId', 'name grade section')
    .sort({ lateMinutes: -1 });
};

attendanceSchema.statics.getAttendanceTrends = async function(organizationId, startDate, endDate, branchId = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    date: { $gte: startDate, $lte: endDate },
    isActive: true
  };

  if (branchId) matchStage.branchId = mongoose.Types.ObjectId(branchId);

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          day: { $dayOfMonth: '$date' }
        },
        totalStudents: { $sum: 1 },
        presentCount: {
          $sum: {
            $cond: [{ $eq: ['$status', 'present'] }, 1, 0]
          }
        },
        absentCount: {
          $sum: {
            $cond: [{ $in: ['$status', ['absent', 'sick']] }, 1, 0]
          }
        },
        lateCount: {
          $sum: {
            $cond: [{ $eq: ['$status', 'late'] }, 1, 0]
          }
        }
      }
    },
    {
      $project: {
        date: {
          $dateFromParts: {
            year: '$_id.year',
            month: '$_id.month',
            day: '$_id.day'
          }
        },
        totalStudents: 1,
        presentCount: 1,
        absentCount: 1,
        lateCount: 1,
        attendanceRate: {
          $round: [
            { $multiply: [{ $divide: [{ $add: ['$presentCount', '$lateCount'] }, '$totalStudents'] }, 100] },
            2
          ]
        },
        _id: 0
      }
    },
    { $sort: { date: 1 } }
  ]);
};

module.exports = mongoose.model('Attendance', attendanceSchema);