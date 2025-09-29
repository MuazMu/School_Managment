const mongoose = require('mongoose');
const { Schema } = mongoose;

const gradeSchema = new Schema({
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
    required: [true, 'Subject ID is required'],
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
  examId: {
    type: Schema.Types.ObjectId,
    ref: 'Exam',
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
    required: [true, 'Term is required'],
    enum: {
      values: ['1st Term', '2nd Term', '3rd Term', 'Final', 'Mid-term', 'Annual'],
      message: 'Term must be 1st Term, 2nd Term, 3rd Term, Final, Mid-term, or Annual'
    },
    index: true
  },
  gradeType: {
    type: String,
    required: [true, 'Grade type is required'],
    enum: {
      values: ['assignment', 'quiz', 'test', 'midterm', 'final', 'project', 'practical', 'oral', 'attendance'],
      message: 'Grade type must be assignment, quiz, test, midterm, final, project, practical, oral, or attendance'
    },
    index: true
  },
  marks: {
    obtained: {
      type: Number,
      required: [true, 'Obtained marks are required'],
      min: [0, 'Obtained marks cannot be negative']
    },
    total: {
      type: Number,
      required: [true, 'Total marks are required'],
      min: [1, 'Total marks must be at least 1']
    },
    percentage: {
      type: Number,
      min: [0, 'Percentage cannot be negative'],
      max: [100, 'Percentage cannot exceed 100']
    },
    grade: {
      type: String,
      enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'E', 'F'],
      required: [true, 'Letter grade is required']
    },
    gpa: {
      type: Number,
      min: [0, 'GPA cannot be negative'],
      max: [4, 'GPA cannot exceed 4.0']
    },
    remarks: {
      type: String,
      enum: ['Excellent', 'Very Good', 'Good', 'Satisfactory', 'Needs Improvement', 'Poor', 'Fail'],
      required: [true, 'Remarks are required']
    }
  },
  weightage: {
    type: Number,
    min: [0, 'Weightage cannot be negative'],
    max: [100, 'Weightage cannot exceed 100'],
    default: 100 // 100% weightage by default
  },
  submission: {
    submittedAt: {
      type: Date,
      default: Date.now
    },
    dueDate: {
      type: Date
    },
    isLate: {
      type: Boolean,
      default: false
    },
    lateDays: {
      type: Number,
      min: [0, 'Late days cannot be negative'],
      default: 0
    },
    comments: {
      type: String,
      maxlength: [500, 'Comments cannot exceed 500 characters']
    }
  },
  feedback: {
    strengths: [{
      type: String,
      trim: true
    }],
    improvements: [{
      type: String,
      trim: true
    }],
    teacherNotes: {
      type: String,
      maxlength: [1000, 'Teacher notes cannot exceed 1000 characters']
    },
    parentViewed: {
      type: Boolean,
      default: false
    },
    parentViewedAt: {
      type: Date
    }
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
    previousMarks: {
      obtained: Number,
      total: Number,
      percentage: Number,
      grade: String,
      gpa: Number
    },
    reason: {
      type: String,
      required: [true, 'Correction reason is required'],
      maxlength: [200, 'Correction reason cannot exceed 200 characters']
    }
  }],
  isPublished: {
    type: Boolean,
    default: false
  },
  publishedAt: {
    type: Date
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
gradeSchema.index({ organizationId: 1, studentId: 1, academicYear: 1 });
gradeSchema.index({ organizationId: 1, classId: 1, subjectId: 1, term: 1 });
gradeSchema.index({ organizationId: 1, teacherId: 1, gradeType: 1 });
gradeSchema.index({ organizationId: 1, examId: 1 });
gradeSchema.index({ organizationId: 1, academicYear: 1, term: 1, isPublished: 1 });

// Unique index to prevent duplicate grades for same student, subject, and assessment
gradeSchema.index({
  organizationId: 1,
  studentId: 1,
  subjectId: 1,
  examId: 1,
  gradeType: 1,
  term: 1,
  academicYear: 1
}, { unique: true });

// Virtuals
gradeSchema.virtual('isPassing').get(function() {
  return this.marks.percentage >= 40; // Assuming 40% is passing
});

gradeSchema.virtual('status').get(function() {
  if (this.marks.percentage >= 90) return 'Excellent';
  if (this.marks.percentage >= 80) return 'Very Good';
  if (this.marks.percentage >= 70) return 'Good';
  if (this.marks.percentage >= 60) return 'Satisfactory';
  if (this.marks.percentage >= 40) return 'Pass';
  return 'Fail';
});

gradeSchema.virtual('isOverdue').get(function() {
  if (this.submission.dueDate && !this.isPublished) {
    return new Date() > this.submission.dueDate;
  }
  return false;
});

gradeSchema.virtual('daysLate').get(function() {
  if (this.submission.dueDate && this.submission.submittedAt) {
    const diffTime = this.submission.submittedAt - this.submission.dueDate;
    return Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  }
  return 0;
});

// Pre-save middleware
gradeSchema.pre('save', function(next) {
  try {
    // Calculate percentage
    if (this.marks.obtained !== undefined && this.marks.total > 0) {
      this.marks.percentage = Math.round((this.marks.obtained / this.marks.total) * 100 * 100) / 100;
    }

    // Calculate letter grade and GPA based on percentage
    this.calculateGradeAndGPA();

    // Calculate late submission
    if (this.submission.dueDate && this.submission.submittedAt) {
      const diffTime = this.submission.submittedAt - this.submission.dueDate;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 0) {
        this.submission.isLate = true;
        this.submission.lateDays = diffDays;
      } else {
        this.submission.isLate = false;
        this.submission.lateDays = 0;
      }
    }

    // Set published timestamp
    if (this.isModified('isPublished') && this.isPublished && !this.publishedAt) {
      this.publishedAt = new Date();
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Instance methods
gradeSchema.methods.calculateGradeAndGPA = function() {
  const percentage = this.marks.percentage;

  if (percentage >= 90) {
    this.marks.grade = 'A+';
    this.marks.gpa = 4.0;
    this.marks.remarks = 'Excellent';
  } else if (percentage >= 80) {
    this.marks.grade = 'A';
    this.marks.gpa = 3.5;
    this.marks.remarks = 'Very Good';
  } else if (percentage >= 70) {
    this.marks.grade = 'B+';
    this.marks.gpa = 3.0;
    this.marks.remarks = 'Good';
  } else if (percentage >= 60) {
    this.marks.grade = 'B';
    this.marks.gpa = 2.5;
    this.marks.remarks = 'Good';
  } else if (percentage >= 50) {
    this.marks.grade = 'C+';
    this.marks.gpa = 2.0;
    this.marks.remarks = 'Satisfactory';
  } else if (percentage >= 40) {
    this.marks.grade = 'C';
    this.marks.gpa = 1.5;
    this.marks.remarks = 'Satisfactory';
  } else if (percentage >= 30) {
    this.marks.grade = 'D+';
    this.marks.gpa = 1.0;
    this.marks.remarks = 'Needs Improvement';
  } else if (percentage >= 20) {
    this.marks.grade = 'D';
    this.marks.gpa = 0.5;
    this.marks.remarks = 'Poor';
  } else {
    this.marks.grade = 'F';
    this.marks.gpa = 0.0;
    this.marks.remarks = 'Fail';
  }
};

gradeSchema.methods.addCorrection = function(correctedBy, reason) {
  const previousMarks = {
    obtained: this.marks.obtained,
    total: this.marks.total,
    percentage: this.marks.percentage,
    grade: this.marks.grade,
    gpa: this.marks.gpa
  };

  this.corrections.push({
    correctedBy,
    reason,
    previousMarks
  });

  return this.save();
};

gradeSchema.methods.updateMarks = function(obtained, total = null) {
  if (total) this.marks.total = total;
  this.marks.obtained = obtained;

  // This will trigger the pre-save middleware to recalculate everything
  return this.save();
};

gradeSchema.methods.addFeedback = function(teacherNotes, strengths = [], improvements = []) {
  this.feedback.teacherNotes = teacherNotes;
  this.feedback.strengths = strengths;
  this.feedback.improvements = improvements;

  return this.save();
};

gradeSchema.methods.markAsViewedByParent = function() {
  this.feedback.parentViewed = true;
  this.feedback.parentViewedAt = new Date();

  return this.save();
};

gradeSchema.methods.publish = function() {
  this.isPublished = true;
  this.publishedAt = new Date();

  return this.save();
};

gradeSchema.methods.unpublish = function() {
  this.isPublished = false;
  this.publishedAt = null;

  return this.save();
};

// Static methods
gradeSchema.statics.findStudentGrades = function(organizationId, studentId, academicYear = null, term = null) {
  const query = {
    organizationId,
    studentId,
    isActive: true
  };

  if (academicYear) query.academicYear = academicYear;
  if (term) query.term = term;

  return this.find(query)
    .populate('subjectId', 'name code credits')
    .populate('teacherId', 'firstName lastName')
    .sort({ term: 1, createdAt: 1 });
};

gradeSchema.statics.findClassGrades = function(organizationId, classId, subjectId = null, term = null, academicYear = null) {
  const query = {
    organizationId,
    classId,
    isPublished: true,
    isActive: true
  };

  if (subjectId) query.subjectId = subjectId;
  if (term) query.term = term;
  if (academicYear) query.academicYear = academicYear;

  return this.find(query)
    .populate('studentId', 'firstName lastName studentId')
    .populate('subjectId', 'name code')
    .sort({ 'studentId.firstName': 1, term: 1 });
};

gradeSchema.statics.calculateStudentGPA = async function(organizationId, studentId, academicYear, term = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    studentId: mongoose.Types.ObjectId(studentId),
    academicYear,
    isPublished: true,
    isActive: true
  };

  if (term) matchStage.term = term;

  const result = await this.aggregate([
    { $match: matchStage },
    {
      $lookup: {
        from: 'subjects',
        localField: 'subjectId',
        foreignField: '_id',
        as: 'subject'
      }
    },
    { $unwind: '$subject' },
    {
      $group: {
        _id: null,
        totalCredits: { $sum: '$subject.credits' },
        weightedGPA: {
          $sum: {
            $multiply: ['$marks.gpa', '$subject.credits']
          }
        },
        totalSubjects: { $sum: 1 },
        averagePercentage: { $avg: '$marks.percentage' }
      }
    },
    {
      $project: {
        gpa: {
          $cond: [
            { $gt: ['$totalCredits', 0] },
            { $divide: ['$weightedGPA', '$totalCredits'] },
            0
          ]
        },
        totalCredits: 1,
        totalSubjects: 1,
        averagePercentage: { $round: ['$averagePercentage', 2] },
        _id: 0
      }
    }
  ]);

  return result[0] || { gpa: 0, totalCredits: 0, totalSubjects: 0, averagePercentage: 0 };
};

gradeSchema.statics.getClassStatistics = async function(organizationId, classId, subjectId, term, academicYear) {
  const result = await this.aggregate([
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        classId: mongoose.Types.ObjectId(classId),
        subjectId: mongoose.Types.ObjectId(subjectId),
        term,
        academicYear,
        isPublished: true,
        isActive: true
      }
    },
    {
      $group: {
        _id: null,
        totalStudents: { $sum: 1 },
        averageMarks: { $avg: '$marks.obtained' },
        averagePercentage: { $avg: '$marks.percentage' },
        highestMarks: { $max: '$marks.obtained' },
        lowestMarks: { $min: '$marks.obtained' },
        passCount: {
          $sum: {
            $cond: [{ $gte: ['$marks.percentage', 40] }, 1, 0]
          }
        }
      }
    },
    {
      $project: {
        totalStudents: 1,
        averageMarks: { $round: ['$averageMarks', 2] },
        averagePercentage: { $round: ['$averagePercentage', 2] },
        highestMarks: 1,
        lowestMarks: 1,
        passCount: 1,
        failCount: { $subtract: ['$totalStudents', '$passCount'] },
        passPercentage: {
          $round: [
            { $multiply: [{ $divide: ['$passCount', '$totalStudents'] }, 100] },
            2
          ]
        },
        _id: 0
      }
    }
  ]);

  return result[0] || {
    totalStudents: 0,
    averageMarks: 0,
    averagePercentage: 0,
    highestMarks: 0,
    lowestMarks: 0,
    passCount: 0,
    failCount: 0,
    passPercentage: 0
  };
};

gradeSchema.statics.getTopPerformers = function(organizationId, academicYear, term, limit = 10, classId = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    academicYear,
    term,
    isPublished: true,
    isActive: true
  };

  if (classId) matchStage.classId = mongoose.Types.ObjectId(classId);

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$studentId',
        averagePercentage: { $avg: '$marks.percentage' },
        totalSubjects: { $sum: 1 }
      }
    },
    {
      $lookup: {
        from: 'students',
        localField: '_id',
        foreignField: '_id',
        as: 'student'
      }
    },
    { $unwind: '$student' },
    {
      $lookup: {
        from: 'classes',
        localField: 'student.currentClass.classId',
        foreignField: '_id',
        as: 'class'
      }
    },
    { $unwind: '$class' },
    {
      $project: {
        studentName: {
          $concat: ['$student.firstName', ' ', '$student.lastName']
        },
        studentId: '$student.studentId',
        class: '$class.name',
        section: '$student.currentClass.section',
        averagePercentage: { $round: ['$averagePercentage', 2] },
        totalSubjects: 1
      }
    },
    { $sort: { averagePercentage: -1 } },
    { $limit: limit }
  ]);
};

gradeSchema.statics.findUnpublishedGrades = function(organizationId, teacherId = null, classId = null) {
  const query = {
    organizationId,
    isPublished: false,
    isActive: true
  };

  if (teacherId) query.teacherId = teacherId;
  if (classId) query.classId = classId;

  return this.find(query)
    .populate('studentId', 'firstName lastName studentId')
    .populate('subjectId', 'name code')
    .populate('classId', 'name grade section')
    .sort({ createdAt: -1 });
};

module.exports = mongoose.model('Grade', gradeSchema);