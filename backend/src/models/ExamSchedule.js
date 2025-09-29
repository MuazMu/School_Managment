const mongoose = require('mongoose');
const { Schema } = mongoose;

const examScheduleSchema = new Schema({
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Schedule name is required'],
    trim: true,
    maxlength: [200, 'Schedule name cannot exceed 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  academicYear: {
    type: String,
    required: [true, 'Academic year is required'],
    validate: {
      validator: function(v) {
        return /^\d{4}-\d{4}$/.test(v);
      },
      message: 'Academic year must be in format YYYY-YYYY'
    }
  },
  term: {
    type: String,
    enum: ['first', 'second', 'third', 'summer'],
    required: [true, 'Term is required']
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required'],
    index: true
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required'],
    validate: {
      validator: function(v) {
        return v > this.startDate;
      },
      message: 'End date must be after start date'
    }
  },
  classes: [{
    class: {
      type: Schema.Types.ObjectId,
      ref: 'Class',
      required: true
    },
    exams: [{
      exam: {
        type: Schema.Types.ObjectId,
        ref: 'Exam',
        required: true
      },
      date: {
        type: Date,
        required: true
      },
      startTime: {
        type: String,
        required: true,
        validate: {
          validator: function(v) {
            return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
          },
          message: 'Start time must be in HH:MM format'
        }
      },
      endTime: {
        type: String,
        required: true,
        validate: {
          validator: function(v) {
            return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v);
          },
          message: 'End time must be in HH:MM format'
        }
      },
      venue: {
        type: String,
        trim: true,
        maxlength: [200, 'Venue cannot exceed 200 characters']
      },
      invigilators: [{
        type: Schema.Types.ObjectId,
        ref: 'User'
      }],
      roomCapacity: {
        type: Number,
        min: [1, 'Room capacity must be at least 1']
      },
      studentsAssigned: {
        type: Number,
        default: 0,
        min: 0
      }
    }]
  }],
  status: {
    type: String,
    enum: ['draft', 'published', 'ongoing', 'completed', 'cancelled'],
    default: 'draft',
    index: true
  },
  publishedAt: {
    type: Date
  },
  publishedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  instructions: {
    general: {
      type: String,
      trim: true,
      maxlength: [3000, 'General instructions cannot exceed 3000 characters']
    },
    examDay: {
      type: String,
      trim: true,
      maxlength: [2000, 'Exam day instructions cannot exceed 2000 characters']
    },
    prohibited: [{
      type: String,
      trim: true
    }],
    allowed: [{
      type: String,
      trim: true
    }]
  },
  notifications: [{
    type: {
      type: String,
      enum: ['email', 'sms', 'push', 'in-app'],
      required: true
    },
    scheduledFor: {
      type: Date,
      required: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    sent: {
      type: Boolean,
      default: false
    },
    sentAt: {
      type: Date
    },
    recipients: {
      students: { type: Boolean, default: true },
      parents: { type: Boolean, default: false },
      teachers: { type: Boolean, default: false }
    }
  }],
  conflicts: [{
    type: {
      type: String,
      enum: ['time', 'venue', 'invigilator', 'student']
    },
    description: {
      type: String,
      trim: true
    },
    exams: [{
      type: Schema.Types.ObjectId,
      ref: 'Exam'
    }],
    resolved: {
      type: Boolean,
      default: false
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    resolvedAt: {
      type: Date
    }
  }],
  attachments: [{
    fileName: String,
    fileUrl: String,
    fileType: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  holidays: [{
    date: {
      type: Date,
      required: true
    },
    reason: {
      type: String,
      trim: true,
      required: true
    }
  }],
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  metadata: {
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    deletedAt: {
      type: Date
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
examScheduleSchema.index({ organization: 1, academicYear: 1, term: 1 });
examScheduleSchema.index({ organization: 1, status: 1 });
examScheduleSchema.index({ organization: 1, startDate: 1, endDate: 1 });

// Virtual for duration in days
examScheduleSchema.virtual('durationInDays').get(function() {
  if (this.startDate && this.endDate) {
    const diffTime = Math.abs(this.endDate - this.startDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }
  return 0;
});

// Virtual for total exams count
examScheduleSchema.virtual('totalExams').get(function() {
  let count = 0;
  this.classes.forEach(classSchedule => {
    count += classSchedule.exams.length;
  });
  return count;
});

// Virtual to check if schedule is active
examScheduleSchema.virtual('isOngoing').get(function() {
  const now = new Date();
  return this.status === 'ongoing' ||
    (this.status === 'published' && now >= this.startDate && now <= this.endDate);
});

// Pre-save middleware
examScheduleSchema.pre('save', function(next) {
  // Validate exam dates are within schedule period
  for (const classSchedule of this.classes) {
    for (const exam of classSchedule.exams) {
      if (exam.date < this.startDate || exam.date > this.endDate) {
        return next(new Error(`Exam date must be between ${this.startDate} and ${this.endDate}`));
      }

      // Validate time
      const [startHour, startMinute] = exam.startTime.split(':').map(Number);
      const [endHour, endMinute] = exam.endTime.split(':').map(Number);

      const startMinutes = startHour * 60 + startMinute;
      const endMinutes = endHour * 60 + endMinute;

      if (endMinutes <= startMinutes) {
        return next(new Error('End time must be after start time'));
      }
    }
  }

  // Auto-update status based on dates
  const now = new Date();
  if (this.status === 'published') {
    if (now >= this.startDate && now <= this.endDate) {
      this.status = 'ongoing';
    } else if (now > this.endDate) {
      this.status = 'completed';
    }
  }

  next();
});

// Method to publish schedule
examScheduleSchema.methods.publish = function(userId) {
  this.status = 'published';
  this.publishedAt = new Date();
  this.publishedBy = userId;
  return this.save();
};

// Method to check for conflicts
examScheduleSchema.methods.checkConflicts = function() {
  const conflicts = [];
  const examsByDateTime = {};
  const venuesByDateTime = {};
  const invigilatorsByDateTime = {};

  // Group exams by date and time
  for (const classSchedule of this.classes) {
    for (const exam of classSchedule.exams) {
      const key = `${exam.date.toISOString().split('T')[0]}_${exam.startTime}_${exam.endTime}`;

      // Check time conflicts for same class
      if (!examsByDateTime[key]) {
        examsByDateTime[key] = [];
      }
      examsByDateTime[key].push({
        examId: exam.exam,
        classId: classSchedule.class,
        venue: exam.venue
      });

      // Check venue conflicts
      if (exam.venue) {
        const venueKey = `${key}_${exam.venue}`;
        if (!venuesByDateTime[venueKey]) {
          venuesByDateTime[venueKey] = [];
        }
        venuesByDateTime[venueKey].push(exam.exam);
      }

      // Check invigilator conflicts
      for (const invigilator of exam.invigilators || []) {
        const invKey = `${key}_${invigilator}`;
        if (!invigilatorsByDateTime[invKey]) {
          invigilatorsByDateTime[invKey] = [];
        }
        invigilatorsByDateTime[invKey].push(exam.exam);
      }
    }
  }

  // Identify time conflicts
  for (const [key, exams] of Object.entries(examsByDateTime)) {
    if (exams.length > 1) {
      const classGroups = {};
      exams.forEach(exam => {
        if (!classGroups[exam.classId]) {
          classGroups[exam.classId] = [];
        }
        classGroups[exam.classId].push(exam.examId);
      });

      for (const [classId, classExams] of Object.entries(classGroups)) {
        if (classExams.length > 1) {
          conflicts.push({
            type: 'time',
            description: `Multiple exams scheduled at same time for class ${classId}`,
            exams: classExams,
            resolved: false
          });
        }
      }
    }
  }

  // Identify venue conflicts
  for (const [key, exams] of Object.entries(venuesByDateTime)) {
    if (exams.length > 1) {
      conflicts.push({
        type: 'venue',
        description: `Venue conflict: Multiple exams in same venue at same time`,
        exams: exams,
        resolved: false
      });
    }
  }

  // Identify invigilator conflicts
  for (const [key, exams] of Object.entries(invigilatorsByDateTime)) {
    if (exams.length > 1) {
      conflicts.push({
        type: 'invigilator',
        description: `Invigilator assigned to multiple exams at same time`,
        exams: exams,
        resolved: false
      });
    }
  }

  this.conflicts = conflicts;
  return conflicts;
};

// Method to add notification
examScheduleSchema.methods.addNotification = function(type, scheduledFor, message, recipients) {
  this.notifications.push({
    type,
    scheduledFor,
    message,
    recipients
  });
  return this.save();
};

// Method to mark notification as sent
examScheduleSchema.methods.markNotificationSent = function(notificationId) {
  const notification = this.notifications.id(notificationId);
  if (notification) {
    notification.sent = true;
    notification.sentAt = new Date();
  }
  return this.save();
};

// Method to cancel schedule
examScheduleSchema.methods.cancel = function(userId) {
  this.status = 'cancelled';
  this.metadata.updatedBy = userId;
  return this.save();
};

// Soft delete
examScheduleSchema.methods.softDelete = function(userId) {
  this.isActive = false;
  this.metadata.deletedBy = userId;
  this.metadata.deletedAt = new Date();
  return this.save();
};

// Static method to find active schedules
examScheduleSchema.statics.findActive = function(filter = {}) {
  return this.find({
    ...filter,
    isActive: true,
    status: { $ne: 'cancelled' },
    'metadata.deletedAt': { $exists: false }
  });
};

// Static method to find current schedule
examScheduleSchema.statics.findCurrent = function(organizationId) {
  const now = new Date();
  return this.findOne({
    organization: organizationId,
    startDate: { $lte: now },
    endDate: { $gte: now },
    status: { $in: ['published', 'ongoing'] },
    isActive: true
  });
};

// Static method to get upcoming exams from schedule
examScheduleSchema.statics.getUpcomingExams = async function(organizationId, days = 7) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);

  const schedules = await this.find({
    organization: organizationId,
    status: { $in: ['published', 'ongoing'] },
    isActive: true,
    'classes.exams.date': {
      $gte: new Date(),
      $lte: futureDate
    }
  }).populate('classes.exams.exam');

  const upcomingExams = [];
  schedules.forEach(schedule => {
    schedule.classes.forEach(classSchedule => {
      classSchedule.exams.forEach(exam => {
        if (exam.date >= new Date() && exam.date <= futureDate) {
          upcomingExams.push({
            ...exam.toObject(),
            scheduleName: schedule.name,
            className: classSchedule.class
          });
        }
      });
    });
  });

  return upcomingExams.sort((a, b) => a.date - b.date);
};

const ExamSchedule = mongoose.model('ExamSchedule', examScheduleSchema);

module.exports = ExamSchedule;