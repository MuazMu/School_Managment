const mongoose = require('mongoose');

const teacherScheduleSchema = new mongoose.Schema({
  scheduleId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  teacherId: {
    type: String,
    required: true,
    ref: 'Teacher',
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
  academicYear: {
    type: String,
    required: true,
    index: true
  },
  term: {
    type: String,
    required: true,
    enum: ['term-1', 'term-2', 'term-3', 'semester-1', 'semester-2', 'quarter-1',
           'quarter-2', 'quarter-3', 'quarter-4', 'full-year']
  },
  classes: [{
    classId: {
      type: String,
      required: true
    },
    className: {
      type: String,
      required: true
    },
    section: String,
    subjectId: {
      type: String,
      required: true
    },
    subjectName: {
      type: String,
      required: true
    },
    roomNumber: String,
    studentCount: Number,
    isOnline: {
      type: Boolean,
      default: false
    },
    meetingLink: String,
    timings: [{
      dayOfWeek: {
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
        required: true
      },
      period: {
        type: Number,
        required: true
      },
      startTime: {
        type: String,
        required: true
      },
      endTime: {
        type: String,
        required: true
      },
      duration: {
        type: Number,
        required: true // in minutes
      },
      type: {
        type: String,
        enum: ['regular', 'lab', 'tutorial', 'practical', 'seminar'],
        default: 'regular'
      }
    }],
    isActive: {
      type: Boolean,
      default: true
    },
    effectiveFrom: {
      type: Date,
      required: true
    },
    effectiveTo: Date,
    substituteTeacher: {
      teacherId: String,
      name: String,
      from: Date,
      to: Date,
      reason: String
    }
  }],
  specialAssignments: [{
    type: {
      type: String,
      enum: ['exam-duty', 'invigilation', 'paper-checking', 'project-guide',
             'club-coordinator', 'event-coordinator', 'administrative'],
      required: true
    },
    title: {
      type: String,
      required: true
    },
    description: String,
    startDate: {
      type: Date,
      required: true
    },
    endDate: Date,
    timing: {
      startTime: String,
      endTime: String
    },
    location: String,
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    status: {
      type: String,
      enum: ['assigned', 'in-progress', 'completed', 'cancelled'],
      default: 'assigned'
    },
    notes: String
  }],
  recurringActivities: [{
    activityName: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['meeting', 'training', 'duty', 'other'],
      required: true
    },
    recurrence: {
      pattern: {
        type: String,
        enum: ['daily', 'weekly', 'bi-weekly', 'monthly'],
        required: true
      },
      daysOfWeek: [String],
      dayOfMonth: Number,
      startDate: {
        type: Date,
        required: true
      },
      endDate: Date,
      exceptions: [{
        date: Date,
        skip: Boolean,
        rescheduleTime: String
      }]
    },
    timing: {
      startTime: {
        type: String,
        required: true
      },
      endTime: {
        type: String,
        required: true
      }
    },
    location: String,
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  workingHours: {
    regularHours: {
      monday: { start: String, end: String, isWorkingDay: Boolean },
      tuesday: { start: String, end: String, isWorkingDay: Boolean },
      wednesday: { start: String, end: String, isWorkingDay: Boolean },
      thursday: { start: String, end: String, isWorkingDay: Boolean },
      friday: { start: String, end: String, isWorkingDay: Boolean },
      saturday: { start: String, end: String, isWorkingDay: Boolean },
      sunday: { start: String, end: String, isWorkingDay: Boolean }
    },
    breakTime: [{
      type: {
        type: String,
        enum: ['lunch', 'tea', 'other']
      },
      startTime: String,
      endTime: String
    }],
    totalWeeklyHours: Number
  },
  conflicts: [{
    conflictId: String,
    type: {
      type: String,
      enum: ['time-overlap', 'room-conflict', 'overload', 'unavailable', 'other']
    },
    description: String,
    conflictingSchedule: {
      classId: String,
      className: String,
      timing: String
    },
    status: {
      type: String,
      enum: ['pending', 'resolved', 'ignored'],
      default: 'pending'
    },
    resolvedBy: String,
    resolvedAt: Date,
    resolution: String
  }],
  leaves: [{
    leaveId: String,
    type: {
      type: String,
      enum: ['casual', 'sick', 'earned', 'maternity', 'paternity', 'study', 'other'],
      required: true
    },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    },
    reason: String,
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending'
    },
    approvedBy: String,
    approvedAt: Date,
    substituteArrangements: [{
      classId: String,
      substituteTeacherId: String,
      substituteTeacherName: String,
      date: Date
    }],
    affectedClasses: [{
      classId: String,
      className: String,
      date: Date,
      status: {
        type: String,
        enum: ['substitute-assigned', 'class-cancelled', 'rescheduled']
      }
    }]
  }],
  statistics: {
    totalClassesPerWeek: {
      type: Number,
      default: 0
    },
    totalHoursPerWeek: {
      type: Number,
      default: 0
    },
    totalStudents: {
      type: Number,
      default: 0
    },
    subjectsTeaching: {
      type: Number,
      default: 0
    },
    classesAssigned: {
      type: Number,
      default: 0
    },
    utilizationPercentage: {
      type: Number,
      default: 0
    },
    averageClassSize: {
      type: Number,
      default: 0
    }
  },
  preferences: {
    preferredTimings: [{
      dayOfWeek: String,
      preferredSlots: [{
        startTime: String,
        endTime: String,
        priority: {
          type: String,
          enum: ['high', 'medium', 'low']
        }
      }]
    }],
    avoidTimings: [{
      dayOfWeek: String,
      avoidSlots: [{
        startTime: String,
        endTime: String,
        reason: String
      }]
    }],
    maxConsecutiveClasses: {
      type: Number,
      default: 3
    },
    preferredRooms: [String],
    preferredSubjects: [String],
    notes: String
  },
  version: {
    type: Number,
    default: 1
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  publishedAt: Date,
  publishedBy: String,
  lastModifiedBy: String,
  approvalStatus: {
    type: String,
    enum: ['draft', 'pending-approval', 'approved', 'rejected'],
    default: 'draft'
  },
  approvedBy: String,
  approvedAt: Date,
  comments: [{
    by: String,
    text: String,
    date: Date
  }]
}, {
  timestamps: true
});

// Indexes for performance
teacherScheduleSchema.index({ teacherId: 1, academicYear: 1, term: 1 });
teacherScheduleSchema.index({ organizationId: 1, branchId: 1, isActive: 1 });
teacherScheduleSchema.index({ 'classes.classId': 1 });
teacherScheduleSchema.index({ 'classes.subjectId': 1 });

// Method to check for time conflicts
teacherScheduleSchema.methods.checkConflicts = function(newClass) {
  const conflicts = [];

  for (let existingClass of this.classes) {
    if (!existingClass.isActive) continue;

    for (let existingTiming of existingClass.timings) {
      for (let newTiming of newClass.timings) {
        if (existingTiming.dayOfWeek === newTiming.dayOfWeek) {
          // Check time overlap
          if ((newTiming.startTime >= existingTiming.startTime &&
               newTiming.startTime < existingTiming.endTime) ||
              (newTiming.endTime > existingTiming.startTime &&
               newTiming.endTime <= existingTiming.endTime)) {
            conflicts.push({
              type: 'time-overlap',
              description: `Time conflict with ${existingClass.className} on ${existingTiming.dayOfWeek}`,
              conflictingSchedule: {
                classId: existingClass.classId,
                className: existingClass.className,
                timing: `${existingTiming.startTime} - ${existingTiming.endTime}`
              }
            });
          }
        }
      }
    }
  }

  return conflicts;
};

// Method to calculate weekly statistics
teacherScheduleSchema.methods.calculateStatistics = function() {
  let totalClasses = 0;
  let totalHours = 0;
  let totalStudents = 0;
  const subjects = new Set();
  const activeClasses = this.classes.filter(c => c.isActive);

  for (let cls of activeClasses) {
    subjects.add(cls.subjectId);
    totalStudents += cls.studentCount || 0;

    for (let timing of cls.timings) {
      totalClasses++;
      totalHours += (timing.duration || 60) / 60;
    }
  }

  this.statistics = {
    totalClassesPerWeek: totalClasses,
    totalHoursPerWeek: totalHours,
    totalStudents: totalStudents,
    subjectsTeaching: subjects.size,
    classesAssigned: activeClasses.length,
    utilizationPercentage: (totalHours / 40) * 100, // Assuming 40 hours work week
    averageClassSize: activeClasses.length > 0 ? totalStudents / activeClasses.length : 0
  };

  return this.statistics;
};

// Method to get schedule for a specific day
teacherScheduleSchema.methods.getDaySchedule = function(dayOfWeek) {
  const daySchedule = [];

  for (let cls of this.classes) {
    if (!cls.isActive) continue;

    const dayTimings = cls.timings.filter(t => t.dayOfWeek === dayOfWeek);
    for (let timing of dayTimings) {
      daySchedule.push({
        classId: cls.classId,
        className: cls.className,
        section: cls.section,
        subjectName: cls.subjectName,
        roomNumber: cls.roomNumber,
        ...timing
      });
    }
  }

  // Sort by start time
  daySchedule.sort((a, b) => a.startTime.localeCompare(b.startTime));

  return daySchedule;
};

// Pre-save middleware to calculate statistics
teacherScheduleSchema.pre('save', function(next) {
  this.calculateStatistics();
  next();
});

const TeacherSchedule = mongoose.model('TeacherSchedule', teacherScheduleSchema);

module.exports = TeacherSchedule;