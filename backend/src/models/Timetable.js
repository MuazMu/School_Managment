const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true
  },
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true,
    index: true
  },
  academicYear: {
    type: String,
    required: true,
    index: true
  },
  term: {
    type: String,
    required: true,
    enum: ['Term 1', 'Term 2', 'Term 3', 'Semester 1', 'Semester 2'],
    index: true
  },
  dayOfWeek: {
    type: String,
    required: true,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    index: true
  },
  slots: [{
    startTime: {
      type: String,
      required: true,
      validate: {
        validator: function(v) {
          return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
        },
        message: 'Invalid time format. Use HH:MM'
      }
    },
    endTime: {
      type: String,
      required: true,
      validate: {
        validator: function(v) {
          return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
        },
        message: 'Invalid time format. Use HH:MM'
      }
    },
    subject: {
      type: String,
      required: true,
      trim: true
    },
    subjectCode: {
      type: String,
      trim: true,
      uppercase: true
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: true
    },
    roomNumber: {
      type: String,
      required: true,
      trim: true
    },
    roomType: {
      type: String,
      enum: ['Classroom', 'Lab', 'Library', 'Sports Ground', 'Auditorium', 'Computer Lab', 'Science Lab'],
      default: 'Classroom'
    },
    isBreak: {
      type: Boolean,
      default: false
    },
    breakType: {
      type: String,
      enum: ['Short Break', 'Lunch Break', 'Tea Break'],
      required: function() { return this.isBreak; }
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500
    },
    resources: [{
      type: {
        type: String,
        enum: ['Projector', 'Computer', 'Lab Equipment', 'Books', 'Sports Equipment'],
        required: true
      },
      quantity: {
        type: Number,
        default: 1
      },
      notes: String
    }],
    isSubstitute: {
      type: Boolean,
      default: false
    },
    originalTeacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher'
    },
    substituteReason: {
      type: String,
      required: function() { return this.isSubstitute; }
    }
  }],
  effectiveFrom: {
    type: Date,
    required: true,
    index: true
  },
  effectiveTo: {
    type: Date,
    index: true
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  version: {
    type: Number,
    default: 1
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvalDate: Date,
  approvalStatus: {
    type: String,
    enum: ['Draft', 'Pending Approval', 'Approved', 'Rejected'],
    default: 'Draft',
    index: true
  },
  rejectionReason: String,
  metadata: {
    totalPeriods: Number,
    totalBreaks: Number,
    startTime: String,
    endTime: String,
    lunchBreakTime: String
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound indexes for performance
timetableSchema.index({ organizationId: 1, classId: 1, dayOfWeek: 1, isActive: 1 });
timetableSchema.index({ organizationId: 1, academicYear: 1, term: 1 });
timetableSchema.index({ 'slots.teacherId': 1, dayOfWeek: 1, isActive: 1 });
timetableSchema.index({ organizationId: 1, approvalStatus: 1 });

// Virtual for total duration
timetableSchema.virtual('totalDuration').get(function() {
  return this.slots.reduce((total, slot) => {
    if (!slot.isBreak) {
      const [startHour, startMin] = slot.startTime.split(':').map(Number);
      const [endHour, endMin] = slot.endTime.split(':').map(Number);
      const duration = (endHour * 60 + endMin) - (startHour * 60 + startMin);
      return total + duration;
    }
    return total;
  }, 0);
});

// Pre-save hook to validate time slots don't overlap
timetableSchema.pre('save', function(next) {
  const slots = this.slots.filter(s => !s.isBreak).sort((a, b) => {
    const aStart = a.startTime.split(':').map(Number);
    const bStart = b.startTime.split(':').map(Number);
    return (aStart[0] * 60 + aStart[1]) - (bStart[0] * 60 + bStart[1]);
  });

  for (let i = 0; i < slots.length - 1; i++) {
    const current = slots[i];
    const next = slots[i + 1];
    const [currEndHour, currEndMin] = current.endTime.split(':').map(Number);
    const [nextStartHour, nextStartMin] = next.startTime.split(':').map(Number);

    if ((currEndHour * 60 + currEndMin) > (nextStartHour * 60 + nextStartMin)) {
      return next(new Error('Time slots cannot overlap'));
    }
  }

  // Calculate metadata
  if (this.slots.length > 0) {
    this.metadata = {
      totalPeriods: this.slots.filter(s => !s.isBreak).length,
      totalBreaks: this.slots.filter(s => s.isBreak).length,
      startTime: this.slots[0].startTime,
      endTime: this.slots[this.slots.length - 1].endTime,
      lunchBreakTime: this.slots.find(s => s.breakType === 'Lunch Break')?.startTime
    };
  }

  next();
});

// Method to check for conflicts
timetableSchema.methods.checkConflicts = async function() {
  const conflicts = [];

  for (const slot of this.slots) {
    if (!slot.isBreak) {
      // Check teacher conflicts
      const teacherConflict = await this.model('Timetable').findOne({
        _id: { $ne: this._id },
        organizationId: this.organizationId,
        dayOfWeek: this.dayOfWeek,
        isActive: true,
        'slots.teacherId': slot.teacherId,
        $or: [
          { 'slots.startTime': { $lte: slot.startTime }, 'slots.endTime': { $gt: slot.startTime } },
          { 'slots.startTime': { $lt: slot.endTime }, 'slots.endTime': { $gte: slot.endTime } }
        ]
      });

      if (teacherConflict) {
        conflicts.push({
          type: 'teacher',
          message: `Teacher conflict for ${slot.subject} at ${slot.startTime}`,
          details: { slot, conflictWith: teacherConflict._id }
        });
      }

      // Check room conflicts
      const roomConflict = await this.model('Timetable').findOne({
        _id: { $ne: this._id },
        organizationId: this.organizationId,
        dayOfWeek: this.dayOfWeek,
        isActive: true,
        'slots.roomNumber': slot.roomNumber,
        $or: [
          { 'slots.startTime': { $lte: slot.startTime }, 'slots.endTime': { $gt: slot.startTime } },
          { 'slots.startTime': { $lt: slot.endTime }, 'slots.endTime': { $gte: slot.endTime } }
        ]
      });

      if (roomConflict) {
        conflicts.push({
          type: 'room',
          message: `Room conflict for ${slot.roomNumber} at ${slot.startTime}`,
          details: { slot, conflictWith: roomConflict._id }
        });
      }
    }
  }

  return conflicts;
};

// Static method to generate weekly schedule
timetableSchema.statics.getWeeklySchedule = async function(organizationId, classId, academicYear, term) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const schedule = {};

  for (const day of days) {
    const daySchedule = await this.findOne({
      organizationId,
      classId,
      academicYear,
      term,
      dayOfWeek: day,
      isActive: true
    }).populate('slots.teacherId', 'firstName lastName').lean();

    schedule[day] = daySchedule ? daySchedule.slots : [];
  }

  return schedule;
};

// Static method for teacher's weekly schedule
timetableSchema.statics.getTeacherSchedule = async function(organizationId, teacherId, academicYear, term) {
  const schedule = await this.find({
    organizationId,
    'slots.teacherId': teacherId,
    academicYear,
    term,
    isActive: true
  })
  .populate('classId', 'name grade section')
  .lean();

  // Transform to organized format
  const organized = {};
  schedule.forEach(day => {
    organized[day.dayOfWeek] = day.slots
      .filter(slot => slot.teacherId.toString() === teacherId.toString())
      .map(slot => ({
        ...slot,
        className: `${day.classId.grade} - ${day.classId.section}`,
        classId: day.classId._id
      }));
  });

  return organized;
};

module.exports = mongoose.model('Timetable', timetableSchema);