const mongoose = require('mongoose');
const { Schema } = mongoose;

const examSchema = new Schema({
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
    required: [true, 'Exam name is required'],
    trim: true,
    maxlength: [100, 'Exam name cannot exceed 100 characters']
  },
  type: {
    type: String,
    required: [true, 'Exam type is required'],
    enum: {
      values: ['midterm', 'final', 'quiz', 'assignment', 'test', 'practical', 'oral', 'project'],
      message: 'Exam type must be midterm, final, quiz, assignment, test, practical, oral, or project'
    },
    index: true
  },
  subjectId: {
    type: Schema.Types.ObjectId,
    ref: 'Subject',
    required: [true, 'Subject ID is required'],
    index: true
  },
  classId: {
    type: Schema.Types.ObjectId,
    ref: 'Class',
    required: [true, 'Class ID is required'],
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
  schedule: {
    date: {
      type: Date,
      required: [true, 'Exam date is required'],
      index: true
    },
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
    duration: {
      type: Number, // in minutes
      required: [true, 'Duration is required'],
      min: [15, 'Duration must be at least 15 minutes'],
      max: [300, 'Duration cannot exceed 300 minutes (5 hours)']
    }
  },
  venue: {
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
      min: [1, 'Venue capacity must be at least 1']
    }
  },
  totalMarks: {
    type: Number,
    required: [true, 'Total marks are required'],
    min: [1, 'Total marks must be at least 1'],
    max: [1000, 'Total marks cannot exceed 1000']
  },
  passingMarks: {
    type: Number,
    required: [true, 'Passing marks are required'],
    min: [0, 'Passing marks cannot be negative']
  },
  instructions: {
    type: String,
    maxlength: [2000, 'Instructions cannot exceed 2000 characters']
  },
  syllabus: {
    topics: [{
      type: String,
      trim: true
    }],
    chapters: [{
      type: String,
      trim: true
    }],
    excludedTopics: [{
      type: String,
      trim: true
    }]
  },
  questionPaper: {
    sections: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      instructions: String,
      marks: {
        type: Number,
        required: true,
        min: 1
      },
      questions: [{
        number: {
          type: String,
          required: true
        },
        text: {
          type: String,
          required: true
        },
        marks: {
          type: Number,
          required: true,
          min: 1
        },
        type: {
          type: String,
          enum: ['mcq', 'short', 'long', 'fill', 'true_false', 'match', 'numerical'],
          default: 'short'
        },
        options: [String], // For MCQ questions
        correctAnswer: String,
        difficulty: {
          type: String,
          enum: ['easy', 'medium', 'hard'],
          default: 'medium'
        }
      }]
    }],
    totalQuestions: {
      type: Number,
      min: [1, 'Must have at least 1 question']
    }
  },
  eligibility: {
    minimumAttendance: {
      type: Number,
      min: [0, 'Minimum attendance cannot be negative'],
      max: [100, 'Minimum attendance cannot exceed 100'],
      default: 75
    },
    prerequisites: [{
      examId: {
        type: Schema.Types.ObjectId,
        ref: 'Exam'
      },
      minimumMarks: {
        type: Number,
        min: 0
      }
    }]
  },
  status: {
    type: String,
    enum: {
      values: ['scheduled', 'ongoing', 'completed', 'cancelled', 'postponed'],
      message: 'Status must be scheduled, ongoing, completed, cancelled, or postponed'
    },
    default: 'scheduled',
    index: true
  },
  results: {
    published: {
      type: Boolean,
      default: false
    },
    publishedAt: {
      type: Date
    },
    publishedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    statistics: {
      totalStudents: {
        type: Number,
        default: 0
      },
      appearedStudents: {
        type: Number,
        default: 0
      },
      absentStudents: {
        type: Number,
        default: 0
      },
      averageMarks: {
        type: Number,
        default: 0
      },
      averagePercentage: {
        type: Number,
        default: 0
      },
      highestMarks: {
        type: Number,
        default: 0
      },
      lowestMarks: {
        type: Number,
        default: 0
      },
      passCount: {
        type: Number,
        default: 0
      },
      failCount: {
        type: Number,
        default: 0
      },
      passRate: {
        type: Number,
        default: 0
      }
    }
  },
  supervision: {
    invigilators: [{
      userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      role: {
        type: String,
        enum: ['chief', 'assistant', 'observer'],
        default: 'assistant'
      }
    }],
    externalExaminers: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      designation: String,
      institution: String,
      contact: {
        email: String,
        phone: String
      }
    }]
  },
  attachments: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    url: {
      type: String,
      required: true,
      match: [/^https?:\/\/.+/, 'Attachment URL must be valid']
    },
    type: {
      type: String,
      enum: ['syllabus', 'sample_paper', 'instructions', 'admit_card', 'result', 'answer_key'],
      required: true
    },
    size: {
      type: Number,
      min: [0, 'File size cannot be negative']
    },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  notifications: {
    reminderSent: {
      type: Boolean,
      default: false
    },
    resultNotificationSent: {
      type: Boolean,
      default: false
    },
    admitCardGenerated: {
      type: Boolean,
      default: false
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
examSchema.index({ organizationId: 1, branchId: 1 });
examSchema.index({ organizationId: 1, classId: 1, subjectId: 1 });
examSchema.index({ organizationId: 1, teacherId: 1, status: 1 });
examSchema.index({ organizationId: 1, academicYear: 1, term: 1 });
examSchema.index({ organizationId: 1, 'schedule.date': 1, status: 1 });

// Text index for search
examSchema.index({
  name: 'text',
  'venue.roomNumber': 'text',
  instructions: 'text'
});

// Virtuals
examSchema.virtual('durationInHours').get(function() {
  return Math.round((this.schedule.duration / 60) * 100) / 100;
});

examSchema.virtual('isUpcoming').get(function() {
  return this.schedule.date > new Date() && this.status === 'scheduled';
});

examSchema.virtual('isPast').get(function() {
  return this.schedule.date < new Date();
});

examSchema.virtual('passPercentage').get(function() {
  return this.passingMarks ? Math.round((this.passingMarks / this.totalMarks) * 100) : 0;
});

examSchema.virtual('totalQuestions').get(function() {
  if (this.questionPaper && this.questionPaper.sections) {
    return this.questionPaper.sections.reduce((total, section) => {
      return total + (section.questions ? section.questions.length : 0);
    }, 0);
  }
  return 0;
});

// Pre-save middleware
examSchema.pre('save', function(next) {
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

      // Calculate duration if not provided
      if (!this.schedule.duration) {
        this.schedule.duration = endTime - startTime;
      }
    }

    // Validate passing marks
    if (this.passingMarks > this.totalMarks) {
      throw new Error('Passing marks cannot exceed total marks');
    }

    // Auto-update status based on date
    if (this.schedule.date && this.status === 'scheduled') {
      const now = new Date();
      const examDate = new Date(this.schedule.date);
      const examEndTime = new Date(examDate.getTime() + (this.schedule.duration * 60 * 1000));

      if (now > examEndTime) {
        this.status = 'completed';
      } else if (now >= examDate) {
        this.status = 'ongoing';
      }
    }

    // Calculate total questions in question paper
    if (this.questionPaper && this.questionPaper.sections) {
      this.questionPaper.totalQuestions = this.questionPaper.sections.reduce((total, section) => {
        return total + (section.questions ? section.questions.length : 0);
      }, 0);
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Instance methods
examSchema.methods.addQuestion = function(sectionIndex, question) {
  if (!this.questionPaper.sections[sectionIndex]) {
    throw new Error('Section does not exist');
  }

  if (!this.questionPaper.sections[sectionIndex].questions) {
    this.questionPaper.sections[sectionIndex].questions = [];
  }

  this.questionPaper.sections[sectionIndex].questions.push(question);
  return this.save();
};

examSchema.methods.removeQuestion = function(sectionIndex, questionIndex) {
  if (this.questionPaper.sections[sectionIndex] &&
      this.questionPaper.sections[sectionIndex].questions) {
    this.questionPaper.sections[sectionIndex].questions.splice(questionIndex, 1);
    return this.save();
  }
  return Promise.resolve(this);
};

examSchema.methods.addSection = function(section) {
  if (!this.questionPaper.sections) {
    this.questionPaper.sections = [];
  }

  this.questionPaper.sections.push(section);
  return this.save();
};

examSchema.methods.addInvigilator = function(userId, role = 'assistant') {
  // Check if user is already an invigilator
  const existingInvigilator = this.supervision.invigilators.find(
    inv => inv.userId.toString() === userId.toString()
  );

  if (existingInvigilator) {
    existingInvigilator.role = role;
  } else {
    this.supervision.invigilators.push({ userId, role });
  }

  return this.save();
};

examSchema.methods.removeInvigilator = function(userId) {
  this.supervision.invigilators = this.supervision.invigilators.filter(
    inv => inv.userId.toString() !== userId.toString()
  );
  return this.save();
};

examSchema.methods.addAttachment = function(name, url, type, uploadedBy) {
  this.attachments.push({
    name,
    url,
    type,
    uploadedBy,
    uploadedAt: new Date()
  });
  return this.save();
};

examSchema.methods.updateStatus = function(newStatus) {
  this.status = newStatus;

  if (newStatus === 'completed') {
    this.calculateStatistics();
  }

  return this.save();
};

examSchema.methods.publishResults = function(publishedBy) {
  this.results.published = true;
  this.results.publishedAt = new Date();
  this.results.publishedBy = publishedBy;

  return this.save();
};

examSchema.methods.calculateStatistics = async function() {
  const Grade = mongoose.model('Grade');

  const grades = await Grade.find({
    examId: this._id,
    organizationId: this.organizationId,
    isActive: true
  });

  if (grades.length === 0) return this;

  const stats = {
    totalStudents: grades.length,
    appearedStudents: grades.filter(g => g.marks.obtained >= 0).length,
    absentStudents: grades.filter(g => g.marks.obtained < 0).length,
    averageMarks: 0,
    averagePercentage: 0,
    highestMarks: 0,
    lowestMarks: Infinity,
    passCount: 0,
    failCount: 0,
    passRate: 0
  };

  let totalMarks = 0;
  let totalPercentage = 0;

  grades.forEach(grade => {
    if (grade.marks.obtained >= 0) { // Exclude absent students
      totalMarks += grade.marks.obtained;
      totalPercentage += grade.marks.percentage;

      stats.highestMarks = Math.max(stats.highestMarks, grade.marks.obtained);
      stats.lowestMarks = Math.min(stats.lowestMarks, grade.marks.obtained);

      if (grade.marks.percentage >= this.passPercentage) {
        stats.passCount++;
      } else {
        stats.failCount++;
      }
    }
  });

  if (stats.appearedStudents > 0) {
    stats.averageMarks = Math.round((totalMarks / stats.appearedStudents) * 100) / 100;
    stats.averagePercentage = Math.round((totalPercentage / stats.appearedStudents) * 100) / 100;
    stats.passRate = Math.round((stats.passCount / stats.appearedStudents) * 10000) / 100;
  }

  if (stats.lowestMarks === Infinity) stats.lowestMarks = 0;

  this.results.statistics = stats;
  return this.save();
};

// Static methods
examSchema.statics.findByClass = function(organizationId, classId, academicYear = null, term = null) {
  const query = {
    organizationId,
    classId,
    isActive: true
  };

  if (academicYear) query.academicYear = academicYear;
  if (term) query.term = term;

  return this.find(query)
    .populate('subjectId', 'name code')
    .populate('teacherId', 'firstName lastName')
    .sort({ 'schedule.date': 1 });
};

examSchema.statics.findUpcoming = function(organizationId, days = 7, branchId = null) {
  const query = {
    organizationId,
    status: 'scheduled',
    'schedule.date': {
      $gte: new Date(),
      $lte: new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    },
    isActive: true
  };

  if (branchId) query.branchId = branchId;

  return this.find(query)
    .populate('classId', 'name grade section')
    .populate('subjectId', 'name code')
    .populate('teacherId', 'firstName lastName')
    .sort({ 'schedule.date': 1 });
};

examSchema.statics.findByTeacher = function(organizationId, teacherId, status = null) {
  const query = {
    organizationId,
    teacherId,
    isActive: true
  };

  if (status) query.status = status;

  return this.find(query)
    .populate('classId', 'name grade section')
    .populate('subjectId', 'name code')
    .sort({ 'schedule.date': -1 });
};

examSchema.statics.getExamCalendar = function(organizationId, startDate, endDate, branchId = null) {
  const query = {
    organizationId,
    'schedule.date': {
      $gte: startDate,
      $lte: endDate
    },
    status: { $in: ['scheduled', 'ongoing'] },
    isActive: true
  };

  if (branchId) query.branchId = branchId;

  return this.find(query)
    .populate('classId', 'name grade section')
    .populate('subjectId', 'name code')
    .populate('teacherId', 'firstName lastName')
    .sort({ 'schedule.date': 1, 'schedule.startTime': 1 });
};

examSchema.statics.getExamStatistics = async function(organizationId, academicYear, term = null) {
  const matchStage = {
    organizationId: mongoose.Types.ObjectId(organizationId),
    academicYear,
    isActive: true
  };

  if (term) matchStage.term = term;

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        avgMarks: { $avg: '$results.statistics.averageMarks' },
        avgPassRate: { $avg: '$results.statistics.passRate' }
      }
    },
    {
      $group: {
        _id: null,
        statusCounts: {
          $push: {
            status: '$_id',
            count: '$count',
            avgMarks: '$avgMarks',
            avgPassRate: '$avgPassRate'
          }
        },
        totalExams: { $sum: '$count' }
      }
    }
  ]);
};

module.exports = mongoose.model('Exam', examSchema);