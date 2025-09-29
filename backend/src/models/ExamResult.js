const mongoose = require('mongoose');
const { Schema } = mongoose;

const examResultSchema = new Schema({
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization is required'],
    index: true
  },
  exam: {
    type: Schema.Types.ObjectId,
    ref: 'Exam',
    required: [true, 'Exam is required'],
    index: true
  },
  student: {
    type: Schema.Types.ObjectId,
    ref: 'Student',
    required: [true, 'Student is required'],
    index: true
  },
  rollNumber: {
    type: String,
    trim: true,
    index: true
  },
  obtainedMarks: {
    type: Number,
    required: [true, 'Obtained marks is required'],
    min: [0, 'Obtained marks cannot be negative']
  },
  totalMarks: {
    type: Number,
    required: [true, 'Total marks is required'],
    min: [1, 'Total marks must be at least 1']
  },
  percentage: {
    type: Number,
    min: [0, 'Percentage cannot be negative'],
    max: [100, 'Percentage cannot exceed 100']
  },
  grade: {
    type: String,
    trim: true,
    uppercase: true
  },
  gpa: {
    type: Number,
    min: [0, 'GPA cannot be negative'],
    max: [5, 'GPA cannot exceed 5']
  },
  rank: {
    type: Number,
    min: [1, 'Rank must be at least 1']
  },
  percentile: {
    type: Number,
    min: [0, 'Percentile cannot be negative'],
    max: [100, 'Percentile cannot exceed 100']
  },
  status: {
    type: String,
    enum: ['pass', 'fail', 'absent', 'disqualified', 'pending', 'withheld'],
    default: 'pending',
    index: true
  },
  attendanceStatus: {
    type: String,
    enum: ['present', 'absent', 'late'],
    default: 'present'
  },
  submittedAt: {
    type: Date
  },
  timeTaken: {
    type: Number, // Time taken in minutes
    min: [0, 'Time taken cannot be negative']
  },
  answers: [{
    question: {
      type: Schema.Types.ObjectId,
      ref: 'Question'
    },
    studentAnswer: {
      type: Schema.Types.Mixed
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    marksObtained: {
      type: Number,
      default: 0,
      min: 0
    },
    timeTaken: {
      type: Number, // Time in seconds
      min: 0
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: [500, 'Feedback cannot exceed 500 characters']
    }
  }],
  sectionWiseMarks: [{
    section: {
      type: String,
      trim: true
    },
    obtainedMarks: {
      type: Number,
      min: 0
    },
    totalMarks: {
      type: Number,
      min: 0
    },
    percentage: {
      type: Number,
      min: 0,
      max: 100
    }
  }],
  remarks: {
    type: String,
    trim: true,
    maxlength: [1000, 'Remarks cannot exceed 1000 characters']
  },
  teacherComments: {
    type: String,
    trim: true,
    maxlength: [2000, 'Comments cannot exceed 2000 characters']
  },
  evaluatedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  evaluatedAt: {
    type: Date
  },
  verifiedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: {
    type: Date
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  publishedToStudent: {
    type: Boolean,
    default: false
  },
  publishedAt: {
    type: Date
  },
  studentViewedAt: {
    type: Date
  },
  reevaluationRequested: {
    type: Boolean,
    default: false
  },
  reevaluationRequestDate: {
    type: Date
  },
  reevaluationReason: {
    type: String,
    trim: true,
    maxlength: [1000, 'Reason cannot exceed 1000 characters']
  },
  reevaluationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'completed'],
    default: 'pending'
  },
  reevaluationResult: {
    previousMarks: Number,
    newMarks: Number,
    previousGrade: String,
    newGrade: String,
    evaluatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    evaluatedAt: Date,
    remarks: String
  },
  certificateGenerated: {
    type: Boolean,
    default: false
  },
  certificateUrl: {
    type: String,
    trim: true
  },
  certificateGeneratedAt: {
    type: Date
  },
  auditLog: [{
    action: {
      type: String,
      enum: ['created', 'updated', 'evaluated', 'verified', 'published', 'reevaluated']
    },
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    performedAt: {
      type: Date,
      default: Date.now
    },
    changes: {
      type: Schema.Types.Mixed
    },
    remarks: String
  }],
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  metadata: {
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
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

// Compound indexes for performance and uniqueness
examResultSchema.index({ exam: 1, student: 1 }, { unique: true });
examResultSchema.index({ organization: 1, exam: 1, status: 1 });
examResultSchema.index({ organization: 1, student: 1, createdAt: -1 });
examResultSchema.index({ exam: 1, percentage: -1 }); // For ranking

// Virtual for pass/fail status
examResultSchema.virtual('isPassed').get(function() {
  return this.status === 'pass';
});

// Virtual for performance category
examResultSchema.virtual('performanceCategory').get(function() {
  if (this.percentage >= 90) return 'outstanding';
  if (this.percentage >= 80) return 'excellent';
  if (this.percentage >= 70) return 'good';
  if (this.percentage >= 60) return 'satisfactory';
  if (this.percentage >= 50) return 'average';
  return 'below average';
});

// Pre-save middleware
examResultSchema.pre('save', async function(next) {
  // Calculate percentage if not provided
  if (this.obtainedMarks !== undefined && this.totalMarks && !this.percentage) {
    this.percentage = Math.round((this.obtainedMarks / this.totalMarks) * 100 * 100) / 100;
  }

  // Determine pass/fail status
  if (this.status === 'pending' && this.obtainedMarks !== undefined) {
    const exam = await mongoose.model('Exam').findById(this.exam);
    if (exam) {
      const passingPercentage = (exam.passingMarks / exam.totalMarks) * 100;
      this.status = this.percentage >= passingPercentage ? 'pass' : 'fail';
    }
  }

  // Add audit log entry
  if (this.isNew) {
    if (!this.auditLog) this.auditLog = [];
    this.auditLog.push({
      action: 'created',
      performedBy: this.metadata?.createdBy,
      performedAt: new Date()
    });
  } else if (this.isModified()) {
    if (!this.auditLog) this.auditLog = [];
    const modifiedPaths = this.modifiedPaths();
    this.auditLog.push({
      action: 'updated',
      performedBy: this.metadata?.updatedBy,
      performedAt: new Date(),
      changes: modifiedPaths
    });
  }

  next();
});

// Method to calculate grade based on exam grading scheme
examResultSchema.methods.calculateGrade = async function() {
  const exam = await mongoose.model('Exam').findById(this.exam);
  if (!exam || !exam.gradeRanges) return;

  for (const range of exam.gradeRanges) {
    if (this.percentage >= range.minPercentage && this.percentage <= range.maxPercentage) {
      this.grade = range.grade;
      this.gpa = range.gpa;
      break;
    }
  }

  return this.save();
};

// Method to evaluate result
examResultSchema.methods.evaluate = function(evaluatorId, marks, comments) {
  this.obtainedMarks = marks;
  this.evaluatedBy = evaluatorId;
  this.evaluatedAt = new Date();
  this.teacherComments = comments;

  if (!this.auditLog) this.auditLog = [];
  this.auditLog.push({
    action: 'evaluated',
    performedBy: evaluatorId,
    performedAt: new Date(),
    remarks: comments
  });

  return this.save();
};

// Method to verify result
examResultSchema.methods.verify = function(verifierId, remarks) {
  this.isVerified = true;
  this.verifiedBy = verifierId;
  this.verifiedAt = new Date();

  if (!this.auditLog) this.auditLog = [];
  this.auditLog.push({
    action: 'verified',
    performedBy: verifierId,
    performedAt: new Date(),
    remarks: remarks
  });

  return this.save();
};

// Method to publish result to student
examResultSchema.methods.publish = function(publisherId) {
  this.publishedToStudent = true;
  this.publishedAt = new Date();

  if (!this.auditLog) this.auditLog = [];
  this.auditLog.push({
    action: 'published',
    performedBy: publisherId,
    performedAt: new Date()
  });

  return this.save();
};

// Method to request reevaluation
examResultSchema.methods.requestReevaluation = function(reason) {
  this.reevaluationRequested = true;
  this.reevaluationRequestDate = new Date();
  this.reevaluationReason = reason;
  this.reevaluationStatus = 'pending';

  return this.save();
};

// Method to complete reevaluation
examResultSchema.methods.completeReevaluation = function(evaluatorId, newMarks, remarks) {
  this.reevaluationResult = {
    previousMarks: this.obtainedMarks,
    newMarks: newMarks,
    previousGrade: this.grade,
    evaluatedBy: evaluatorId,
    evaluatedAt: new Date(),
    remarks: remarks
  };

  this.obtainedMarks = newMarks;
  this.reevaluationStatus = 'completed';

  if (!this.auditLog) this.auditLog = [];
  this.auditLog.push({
    action: 'reevaluated',
    performedBy: evaluatorId,
    performedAt: new Date(),
    changes: {
      previousMarks: this.reevaluationResult.previousMarks,
      newMarks: newMarks
    },
    remarks: remarks
  });

  return this.save();
};

// Static method to calculate ranks for an exam
examResultSchema.statics.calculateRanks = async function(examId) {
  const results = await this.find({
    exam: examId,
    status: 'pass',
    isActive: true
  }).sort({ percentage: -1 });

  let currentRank = 1;
  let previousPercentage = null;
  let sameRankCount = 0;

  for (let i = 0; i < results.length; i++) {
    if (previousPercentage !== null && results[i].percentage < previousPercentage) {
      currentRank += sameRankCount + 1;
      sameRankCount = 0;
    } else if (results[i].percentage === previousPercentage) {
      sameRankCount++;
    }

    results[i].rank = currentRank;
    results[i].percentile = Math.round(((results.length - currentRank + 1) / results.length) * 100);
    await results[i].save();

    previousPercentage = results[i].percentage;
  }
};

// Static method to get class statistics
examResultSchema.statics.getExamStatistics = async function(examId) {
  const stats = await this.aggregate([
    {
      $match: {
        exam: new mongoose.Types.ObjectId(examId),
        isActive: true,
        status: { $in: ['pass', 'fail'] }
      }
    },
    {
      $group: {
        _id: null,
        totalStudents: { $sum: 1 },
        averageMarks: { $avg: '$obtainedMarks' },
        averagePercentage: { $avg: '$percentage' },
        highestMarks: { $max: '$obtainedMarks' },
        lowestMarks: { $min: '$obtainedMarks' },
        passCount: {
          $sum: { $cond: [{ $eq: ['$status', 'pass'] }, 1, 0] }
        },
        failCount: {
          $sum: { $cond: [{ $eq: ['$status', 'fail'] }, 1, 0] }
        },
        absentCount: {
          $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] }
        }
      }
    }
  ]);

  if (stats.length === 0) return null;

  const result = stats[0];
  result.passPercentage = result.totalStudents > 0
    ? Math.round((result.passCount / result.totalStudents) * 100)
    : 0;

  return result;
};

// Soft delete
examResultSchema.methods.softDelete = function(userId) {
  this.isActive = false;
  this.metadata.deletedBy = userId;
  this.metadata.deletedAt = new Date();
  return this.save();
};

const ExamResult = mongoose.model('ExamResult', examResultSchema);

module.exports = ExamResult;