const mongoose = require('mongoose');
const { Schema } = mongoose;

const classSchema = new Schema({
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
  name: {
    type: String,
    required: [true, 'Class name is required'],
    trim: true,
    maxlength: [100, 'Class name cannot exceed 100 characters']
  },
  grade: {
    type: Number,
    required: [true, 'Grade is required'],
    min: [1, 'Grade must be at least 1'],
    max: [12, 'Grade cannot exceed 12'],
    index: true
  },
  section: {
    type: String,
    required: [true, 'Section is required'],
    uppercase: true,
    trim: true,
    match: [/^[A-Z]$/, 'Section must be a single letter (A-Z)']
  },
  academicYear: {
    type: String,
    required: [true, 'Academic year is required'],
    match: [/^\d{4}-\d{4}$/, 'Academic year must be in format YYYY-YYYY'],
    index: true
  },
  classTeacherId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Class teacher is required'],
    validate: {
      validator: async function(value) {
        const User = mongoose.model('User');
        const teacher = await User.findOne({
          _id: value,
          organizationId: this.organizationId,
          branchId: this.branchId,
          role: { $in: ['teacher', 'principal', 'admin'] },
          isActive: true
        });
        return !!teacher;
      },
      message: 'Class teacher must be an active teacher, principal, or admin in the same organization and branch'
    }
  },
  subjects: [{
    subjectId: {
      type: Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject ID is required']
    },
    teacherId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Teacher ID is required']
    },
    isCore: {
      type: Boolean,
      default: true
    },
    periodsPerWeek: {
      type: Number,
      min: [1, 'Must have at least 1 period per week'],
      max: [10, 'Cannot exceed 10 periods per week'],
      default: 3
    }
  }],
  capacity: {
    type: Number,
    required: [true, 'Class capacity is required'],
    min: [1, 'Class capacity must be at least 1'],
    max: [100, 'Class capacity cannot exceed 100'],
    default: 40
  },
  currentStrength: {
    type: Number,
    default: 0,
    min: [0, 'Current strength cannot be negative']
  },
  schedule: {
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Start time must be in HH:MM format']
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'End time must be in HH:MM format']
    },
    daysOfWeek: [{
      type: Number,
      enum: [1, 2, 3, 4, 5, 6, 7], // 1=Monday, 7=Sunday
      required: true
    }],
    breakTimes: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      startTime: {
        type: String,
        required: true,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Break start time must be in HH:MM format']
      },
      endTime: {
        type: String,
        required: true,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Break end time must be in HH:MM format']
      }
    }]
  },
  classroom: {
    roomNumber: {
      type: String,
      required: [true, 'Room number is required'],
      trim: true
    },
    building: {
      type: String,
      trim: true
    },
    floor: {
      type: Number,
      min: [0, 'Floor cannot be negative']
    },
    capacity: {
      type: Number,
      min: [1, 'Classroom capacity must be at least 1']
    },
    facilities: [{
      type: String,
      enum: ['projector', 'whiteboard', 'blackboard', 'computer', 'air_conditioning', 'smart_board', 'audio_system']
    }]
  },
  fees: {
    tuitionFee: {
      type: Number,
      required: [true, 'Tuition fee is required'],
      min: [0, 'Tuition fee cannot be negative']
    },
    admissionFee: {
      type: Number,
      min: [0, 'Admission fee cannot be negative'],
      default: 0
    },
    examFee: {
      type: Number,
      min: [0, 'Exam fee cannot be negative'],
      default: 0
    },
    transportFee: {
      type: Number,
      min: [0, 'Transport fee cannot be negative'],
      default: 0
    },
    otherFees: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      amount: {
        type: Number,
        required: true,
        min: [0, 'Fee amount cannot be negative']
      },
      isOptional: {
        type: Boolean,
        default: false
      }
    }]
  },
  promotion: {
    criteria: {
      minimumAttendance: {
        type: Number,
        min: [0, 'Minimum attendance cannot be negative'],
        max: [100, 'Minimum attendance cannot exceed 100'],
        default: 75
      },
      minimumMarks: {
        type: Number,
        min: [0, 'Minimum marks cannot be negative'],
        max: [100, 'Minimum marks cannot exceed 100'],
        default: 40
      },
      subjectsClearance: {
        type: Number, // Number of subjects that must be cleared
        min: [0, 'Subjects clearance cannot be negative']
      }
    },
    nextClass: {
      type: Schema.Types.ObjectId,
      ref: 'Class'
    },
    isPromotionClass: {
      type: Boolean,
      default: true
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
classSchema.index({ organizationId: 1, branchId: 1 });
classSchema.index({ organizationId: 1, grade: 1, section: 1, academicYear: 1 }, { unique: true });
classSchema.index({ organizationId: 1, classTeacherId: 1 });
classSchema.index({ organizationId: 1, academicYear: 1, isActive: 1 });
classSchema.index({ organizationId: 1, 'classroom.roomNumber': 1 });

// Text index for search
classSchema.index({
  name: 'text',
  'classroom.roomNumber': 'text'
});

// Virtuals
classSchema.virtual('fullName').get(function() {
  return `${this.name} - ${this.section}`;
});

classSchema.virtual('occupancyRate').get(function() {
  return Math.round((this.currentStrength / this.capacity) * 100);
});

classSchema.virtual('availableSeats').get(function() {
  return Math.max(0, this.capacity - this.currentStrength);
});

classSchema.virtual('totalFee').get(function() {
  const baseFee = this.fees.tuitionFee + this.fees.admissionFee + this.fees.examFee + this.fees.transportFee;
  const otherFees = this.fees.otherFees.reduce((total, fee) => total + fee.amount, 0);
  return baseFee + otherFees;
});

classSchema.virtual('coreSubjects').get(function() {
  return this.subjects.filter(subject => subject.isCore);
});

classSchema.virtual('electiveSubjects').get(function() {
  return this.subjects.filter(subject => !subject.isCore);
});

// Pre-save middleware
classSchema.pre('save', async function(next) {
  try {
    // Validate schedule times
    if (this.schedule.startTime && this.schedule.endTime) {
      const startHour = parseInt(this.schedule.startTime.split(':')[0]);
      const startMinute = parseInt(this.schedule.startTime.split(':')[1]);
      const endHour = parseInt(this.schedule.endTime.split(':')[0]);
      const endMinute = parseInt(this.schedule.endTime.split(':')[1]);

      const startTime = startHour * 60 + startMinute;
      const endTime = endHour * 60 + endMinute;

      if (endTime <= startTime) {
        throw new Error('End time must be after start time');
      }
    }

    // Validate break times
    if (this.schedule.breakTimes && this.schedule.breakTimes.length > 0) {
      for (const breakTime of this.schedule.breakTimes) {
        const breakStartHour = parseInt(breakTime.startTime.split(':')[0]);
        const breakStartMinute = parseInt(breakTime.startTime.split(':')[1]);
        const breakEndHour = parseInt(breakTime.endTime.split(':')[0]);
        const breakEndMinute = parseInt(breakTime.endTime.split(':')[1]);

        const breakStart = breakStartHour * 60 + breakStartMinute;
        const breakEnd = breakEndHour * 60 + breakEndMinute;

        if (breakEnd <= breakStart) {
          throw new Error(`Break "${breakTime.name}" end time must be after start time`);
        }
      }
    }

    // Update current strength from students
    if (this.isModified('capacity') || this.isNew) {
      const Student = mongoose.model('Student');
      this.currentStrength = await Student.countDocuments({
        organizationId: this.organizationId,
        'currentClass.classId': this._id,
        'currentClass.academicYear': this.academicYear,
        isActive: true,
        status: 'active'
      });
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Pre-remove middleware
classSchema.pre('remove', async function(next) {
  try {
    const Student = mongoose.model('Student');
    const studentCount = await Student.countDocuments({
      'currentClass.classId': this._id,
      isActive: true
    });

    if (studentCount > 0) {
      throw new Error('Cannot delete class with active students. Please transfer students first.');
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Instance methods
classSchema.methods.addSubject = function(subjectId, teacherId, isCore = true, periodsPerWeek = 3) {
  // Check if subject already exists
  const existingSubject = this.subjects.find(
    subject => subject.subjectId.toString() === subjectId.toString()
  );

  if (existingSubject) {
    existingSubject.teacherId = teacherId;
    existingSubject.isCore = isCore;
    existingSubject.periodsPerWeek = periodsPerWeek;
  } else {
    this.subjects.push({ subjectId, teacherId, isCore, periodsPerWeek });
  }

  return this.save();
};

classSchema.methods.removeSubject = function(subjectId) {
  this.subjects = this.subjects.filter(
    subject => subject.subjectId.toString() !== subjectId.toString()
  );
  return this.save();
};

classSchema.methods.updateSubjectTeacher = function(subjectId, teacherId) {
  const subject = this.subjects.find(
    s => s.subjectId.toString() === subjectId.toString()
  );

  if (subject) {
    subject.teacherId = teacherId;
    return this.save();
  }

  return Promise.resolve(this);
};

classSchema.methods.addBreakTime = function(name, startTime, endTime) {
  this.schedule.breakTimes.push({ name, startTime, endTime });
  return this.save();
};

classSchema.methods.removeBreakTime = function(breakId) {
  this.schedule.breakTimes = this.schedule.breakTimes.filter(
    breakTime => breakTime._id.toString() !== breakId.toString()
  );
  return this.save();
};

classSchema.methods.updateCurrentStrength = async function() {
  const Student = mongoose.model('Student');
  this.currentStrength = await Student.countDocuments({
    organizationId: this.organizationId,
    'currentClass.classId': this._id,
    'currentClass.academicYear': this.academicYear,
    isActive: true,
    status: 'active'
  });
  return this.save({ validateBeforeSave: false });
};

classSchema.methods.canAccommodateStudents = function(numberOfStudents = 1) {
  return (this.currentStrength + numberOfStudents) <= this.capacity;
};

classSchema.methods.getStudents = function() {
  const Student = mongoose.model('Student');
  return Student.find({
    organizationId: this.organizationId,
    'currentClass.classId': this._id,
    'currentClass.academicYear': this.academicYear,
    isActive: true,
    status: 'active'
  }).sort({ 'currentClass.rollNumber': 1 });
};

classSchema.methods.getSubjectTeachers = function() {
  return this.populate({
    path: 'subjects.teacherId',
    select: 'firstName lastName email employeeId'
  }).populate({
    path: 'subjects.subjectId',
    select: 'name code credits'
  });
};

classSchema.methods.addOtherFee = function(name, amount, isOptional = false) {
  this.fees.otherFees.push({ name, amount, isOptional });
  return this.save();
};

classSchema.methods.removeOtherFee = function(feeId) {
  this.fees.otherFees = this.fees.otherFees.filter(
    fee => fee._id.toString() !== feeId.toString()
  );
  return this.save();
};

// Static methods
classSchema.statics.findByGradeAndSection = function(organizationId, grade, section, academicYear) {
  return this.findOne({
    organizationId,
    grade,
    section: section.toUpperCase(),
    academicYear,
    isActive: true
  });
};

classSchema.statics.findByTeacher = function(organizationId, teacherId, isClassTeacher = false) {
  const query = {
    organizationId,
    isActive: true
  };

  if (isClassTeacher) {
    query.classTeacherId = teacherId;
  } else {
    query['subjects.teacherId'] = teacherId;
  }

  return this.find(query).populate('classTeacherId', 'firstName lastName');
};

classSchema.statics.findByAcademicYear = function(organizationId, academicYear, branchId = null) {
  const query = {
    organizationId,
    academicYear,
    isActive: true
  };

  if (branchId) query.branchId = branchId;

  return this.find(query).sort({ grade: 1, section: 1 });
};

classSchema.statics.getClassStats = async function(organizationId, academicYear, branchId = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    academicYear,
    isActive: true
  };

  if (branchId) matchStage.branchId = mongoose.Types.ObjectId(branchId);

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$grade',
        totalClasses: { $sum: 1 },
        totalCapacity: { $sum: '$capacity' },
        totalStrength: { $sum: '$currentStrength' },
        avgFee: { $avg: '$fees.tuitionFee' },
        sections: { $push: '$section' }
      }
    },
    {
      $project: {
        grade: '$_id',
        totalClasses: 1,
        totalCapacity: 1,
        totalStrength: 1,
        occupancyRate: {
          $round: [
            { $multiply: [{ $divide: ['$totalStrength', '$totalCapacity'] }, 100] },
            2
          ]
        },
        avgFee: { $round: ['$avgFee', 2] },
        sections: 1,
        _id: 0
      }
    },
    { $sort: { grade: 1 } }
  ]);
};

classSchema.statics.findAvailableClasses = function(organizationId, academicYear, branchId = null) {
  const query = {
    organizationId,
    academicYear,
    isActive: true,
    $expr: { $lt: ['$currentStrength', '$capacity'] }
  };

  if (branchId) query.branchId = branchId;

  return this.find(query).sort({ grade: 1, section: 1 });
};

classSchema.statics.getPromotionEligibleClasses = function(organizationId, academicYear) {
  return this.find({
    organizationId,
    academicYear,
    'promotion.isPromotionClass': true,
    isActive: true
  }).populate('promotion.nextClass', 'name grade section');
};

module.exports = mongoose.model('Class', classSchema);