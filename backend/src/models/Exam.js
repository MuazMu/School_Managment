const mongoose = require('mongoose');
const { Schema } = mongoose;

const examSchema = new Schema({
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Exam name is required'],
    trim: true,
    maxlength: [200, 'Exam name cannot exceed 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  type: {
    type: String,
    enum: ['midterm', 'final', 'quiz', 'assignment', 'practical', 'viva', 'project'],
    required: [true, 'Exam type is required']
  },
  academicYear: {
    type: String,
    required: [true, 'Academic year is required'],
    validate: {
      validator: function(v) {
        return /^\d{4}-\d{4}$/.test(v); // Format: 2023-2024
      },
      message: 'Academic year must be in format YYYY-YYYY'
    }
  },
  term: {
    type: String,
    enum: ['first', 'second', 'third', 'summer'],
    required: [true, 'Term is required']
  },
  class: {
    type: Schema.Types.ObjectId,
    ref: 'Class',
    required: [true, 'Class is required'],
    index: true
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true
  },
  totalMarks: {
    type: Number,
    required: [true, 'Total marks is required'],
    min: [1, 'Total marks must be at least 1'],
    max: [1000, 'Total marks cannot exceed 1000']
  },
  passingMarks: {
    type: Number,
    required: [true, 'Passing marks is required'],
    validate: {
      validator: function(v) {
        return v <= this.totalMarks && v > 0;
      },
      message: 'Passing marks must be between 1 and total marks'
    }
  },
  weightage: {
    type: Number,
    default: 100,
    min: [0, 'Weightage cannot be negative'],
    max: [100, 'Weightage cannot exceed 100']
  },
  examDate: {
    type: Date,
    required: [true, 'Exam date is required'],
    index: true
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required'],
    validate: {
      validator: function(v) {
        return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v); // HH:MM format
      },
      message: 'Start time must be in HH:MM format'
    }
  },
  endTime: {
    type: String,
    required: [true, 'End time is required'],
    validate: {
      validator: function(v) {
        return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(v); // HH:MM format
      },
      message: 'End time must be in HH:MM format'
    }
  },
  duration: {
    type: Number, // Duration in minutes
    required: [true, 'Duration is required'],
    min: [5, 'Duration must be at least 5 minutes'],
    max: [480, 'Duration cannot exceed 480 minutes (8 hours)']
  },
  venue: {
    type: String,
    trim: true,
    maxlength: [200, 'Venue cannot exceed 200 characters']
  },
  instructions: {
    type: String,
    trim: true,
    maxlength: [2000, 'Instructions cannot exceed 2000 characters']
  },
  examiner: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Examiner is required']
  },
  questions: [{
    type: Schema.Types.ObjectId,
    ref: 'Question'
  }],
  status: {
    type: String,
    enum: ['scheduled', 'ongoing', 'completed', 'cancelled', 'postponed'],
    default: 'scheduled',
    index: true
  },
  resultPublished: {
    type: Boolean,
    default: false
  },
  resultPublishedAt: {
    type: Date
  },
  gradingScheme: {
    type: String,
    enum: ['percentage', 'gpa', 'grade', 'pass-fail'],
    default: 'percentage'
  },
  gradeRanges: [{
    grade: {
      type: String,
      required: true
    },
    minPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    maxPercentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    gpa: {
      type: Number,
      min: 0,
      max: 5
    }
  }],
  allowLateSbmission: {
    type: Boolean,
    default: false
  },
  latePenalty: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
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
examSchema.index({ organization: 1, examDate: -1 });
examSchema.index({ organization: 1, class: 1, subject: 1 });
examSchema.index({ organization: 1, status: 1 });
examSchema.index({ organization: 1, academicYear: 1, term: 1 });

// Virtual for exam duration validation
examSchema.virtual('isUpcoming').get(function() {
  return this.examDate > new Date() && this.status === 'scheduled';
});

examSchema.virtual('isOngoing').get(function() {
  const now = new Date();
  const examDateTime = new Date(this.examDate);
  const [startHour, startMinute] = this.startTime.split(':').map(Number);
  const [endHour, endMinute] = this.endTime.split(':').map(Number);

  examDateTime.setHours(startHour, startMinute);
  const startDateTime = new Date(examDateTime);

  examDateTime.setHours(endHour, endMinute);
  const endDateTime = new Date(examDateTime);

  return now >= startDateTime && now <= endDateTime && this.status === 'ongoing';
});

// Pre-save middleware
examSchema.pre('save', function(next) {
  // Calculate duration if not provided
  if (this.startTime && this.endTime && !this.duration) {
    const [startHour, startMinute] = this.startTime.split(':').map(Number);
    const [endHour, endMinute] = this.endTime.split(':').map(Number);

    const startMinutes = startHour * 60 + startMinute;
    const endMinutes = endHour * 60 + endMinute;

    this.duration = endMinutes - startMinutes;

    if (this.duration <= 0) {
      return next(new Error('End time must be after start time'));
    }
  }

  // Set default grade ranges if not provided
  if (!this.gradeRanges || this.gradeRanges.length === 0) {
    this.gradeRanges = [
      { grade: 'A+', minPercentage: 90, maxPercentage: 100, gpa: 4.0 },
      { grade: 'A', minPercentage: 85, maxPercentage: 89, gpa: 3.7 },
      { grade: 'B+', minPercentage: 80, maxPercentage: 84, gpa: 3.3 },
      { grade: 'B', minPercentage: 75, maxPercentage: 79, gpa: 3.0 },
      { grade: 'C+', minPercentage: 70, maxPercentage: 74, gpa: 2.7 },
      { grade: 'C', minPercentage: 65, maxPercentage: 69, gpa: 2.3 },
      { grade: 'D+', minPercentage: 60, maxPercentage: 64, gpa: 2.0 },
      { grade: 'D', minPercentage: 55, maxPercentage: 59, gpa: 1.7 },
      { grade: 'F', minPercentage: 0, maxPercentage: 54, gpa: 0.0 }
    ];
  }

  next();
});

// Method to publish results
examSchema.methods.publishResults = function() {
  this.resultPublished = true;
  this.resultPublishedAt = new Date();
  return this.save();
};

// Method to cancel exam
examSchema.methods.cancelExam = function(userId) {
  this.status = 'cancelled';
  this.metadata.updatedBy = userId;
  return this.save();
};

// Method to postpone exam
examSchema.methods.postponeExam = function(newDate, userId) {
  this.status = 'postponed';
  this.examDate = newDate;
  this.metadata.updatedBy = userId;
  return this.save();
};

// Soft delete
examSchema.methods.softDelete = function(userId) {
  this.isActive = false;
  this.metadata.deletedBy = userId;
  this.metadata.deletedAt = new Date();
  return this.save();
};

// Static method to find active exams
examSchema.statics.findActive = function(filter = {}) {
  return this.find({ ...filter, isActive: true, 'metadata.deletedAt': { $exists: false } });
};

// Static method to find upcoming exams
examSchema.statics.findUpcoming = function(organizationId, days = 7) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);

  return this.find({
    organization: organizationId,
    examDate: {
      $gte: new Date(),
      $lte: futureDate
    },
    status: 'scheduled',
    isActive: true
  }).sort('examDate');
};

const Exam = mongoose.model('Exam', examSchema);

module.exports = Exam;