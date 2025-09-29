const mongoose = require('mongoose');
const { Schema } = mongoose;

const questionSchema = new Schema({
  organization: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization is required'],
    index: true
  },
  question: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
    maxlength: [5000, 'Question cannot exceed 5000 characters']
  },
  type: {
    type: String,
    enum: ['multiple-choice', 'true-false', 'short-answer', 'essay', 'fill-blanks', 'matching', 'numerical'],
    required: [true, 'Question type is required']
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    index: true
  },
  topic: {
    type: String,
    trim: true,
    index: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard', 'expert'],
    default: 'medium',
    index: true
  },
  marks: {
    type: Number,
    required: [true, 'Marks is required'],
    min: [0.5, 'Marks must be at least 0.5'],
    max: [100, 'Marks cannot exceed 100']
  },
  options: [{
    text: {
      type: String,
      required: function() {
        return ['multiple-choice', 'matching'].includes(this.type);
      },
      trim: true
    },
    isCorrect: {
      type: Boolean,
      default: false
    },
    explanation: {
      type: String,
      trim: true,
      maxlength: [1000, 'Explanation cannot exceed 1000 characters']
    }
  }],
  correctAnswer: {
    type: Schema.Types.Mixed,
    required: function() {
      return !['essay'].includes(this.type);
    }
  },
  acceptableAnswers: [{
    type: String,
    trim: true
  }],
  solution: {
    type: String,
    trim: true,
    maxlength: [5000, 'Solution cannot exceed 5000 characters']
  },
  hints: [{
    type: String,
    trim: true,
    maxlength: [500, 'Hint cannot exceed 500 characters']
  }],
  explanation: {
    type: String,
    trim: true,
    maxlength: [2000, 'Explanation cannot exceed 2000 characters']
  },
  attachments: [{
    fileName: String,
    fileUrl: String,
    fileType: String,
    fileSize: Number,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  category: {
    type: String,
    trim: true,
    index: true
  },
  subCategory: {
    type: String,
    trim: true
  },
  class: {
    type: Schema.Types.ObjectId,
    ref: 'Class',
    index: true
  },
  academicYear: {
    type: String,
    validate: {
      validator: function(v) {
        return /^\d{4}-\d{4}$/.test(v);
      },
      message: 'Academic year must be in format YYYY-YYYY'
    }
  },
  bloomsLevel: {
    type: String,
    enum: ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'],
    default: 'understand'
  },
  timeToSolve: {
    type: Number, // Time in seconds
    min: [10, 'Time to solve must be at least 10 seconds']
  },
  usageCount: {
    type: Number,
    default: 0,
    min: 0
  },
  correctAttempts: {
    type: Number,
    default: 0,
    min: 0
  },
  totalAttempts: {
    type: Number,
    default: 0,
    min: 0
  },
  averageScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  lastUsedAt: {
    type: Date
  },
  status: {
    type: String,
    enum: ['draft', 'approved', 'rejected', 'archived'],
    default: 'draft',
    index: true
  },
  approvedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  rejectionReason: {
    type: String,
    trim: true,
    maxlength: [500, 'Rejection reason cannot exceed 500 characters']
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
questionSchema.index({ organization: 1, subject: 1, difficulty: 1 });
questionSchema.index({ organization: 1, type: 1, status: 1 });
questionSchema.index({ organization: 1, tags: 1 });
questionSchema.index({ organization: 1, class: 1, subject: 1 });

// Virtual for success rate
questionSchema.virtual('successRate').get(function() {
  if (this.totalAttempts === 0) return 0;
  return Math.round((this.correctAttempts / this.totalAttempts) * 100);
});

// Virtual for difficulty score based on success rate
questionSchema.virtual('calculatedDifficulty').get(function() {
  const successRate = this.successRate;
  if (successRate >= 80) return 'easy';
  if (successRate >= 60) return 'medium';
  if (successRate >= 40) return 'hard';
  return 'expert';
});

// Pre-save middleware
questionSchema.pre('save', function(next) {
  // Validate options for multiple choice questions
  if (this.type === 'multiple-choice') {
    if (!this.options || this.options.length < 2) {
      return next(new Error('Multiple choice questions must have at least 2 options'));
    }

    const correctOptions = this.options.filter(opt => opt.isCorrect);
    if (correctOptions.length === 0) {
      return next(new Error('Multiple choice questions must have at least one correct option'));
    }
  }

  // Validate true/false questions
  if (this.type === 'true-false') {
    if (typeof this.correctAnswer !== 'boolean') {
      return next(new Error('True/False questions must have a boolean correct answer'));
    }
  }

  // Set default time to solve based on question type
  if (!this.timeToSolve) {
    const defaultTimes = {
      'multiple-choice': 60,
      'true-false': 30,
      'short-answer': 120,
      'essay': 600,
      'fill-blanks': 60,
      'matching': 90,
      'numerical': 90
    };
    this.timeToSolve = defaultTimes[this.type] || 60;
  }

  next();
});

// Method to update usage statistics
questionSchema.methods.updateUsageStats = function(wasCorrect, score) {
  this.usageCount++;
  this.totalAttempts++;
  if (wasCorrect) {
    this.correctAttempts++;
  }
  if (score !== undefined) {
    // Calculate new average score
    const totalScore = this.averageScore * (this.totalAttempts - 1) + score;
    this.averageScore = Math.round(totalScore / this.totalAttempts);
  }
  this.lastUsedAt = new Date();
  return this.save();
};

// Method to approve question
questionSchema.methods.approve = function(userId) {
  this.status = 'approved';
  this.approvedBy = userId;
  this.approvedAt = new Date();
  this.rejectionReason = undefined;
  return this.save();
};

// Method to reject question
questionSchema.methods.reject = function(userId, reason) {
  this.status = 'rejected';
  this.approvedBy = undefined;
  this.approvedAt = undefined;
  this.rejectionReason = reason;
  this.metadata.updatedBy = userId;
  return this.save();
};

// Method to archive question
questionSchema.methods.archive = function(userId) {
  this.status = 'archived';
  this.isActive = false;
  this.metadata.updatedBy = userId;
  return this.save();
};

// Soft delete
questionSchema.methods.softDelete = function(userId) {
  this.isActive = false;
  this.metadata.deletedBy = userId;
  this.metadata.deletedAt = new Date();
  return this.save();
};

// Static method to find active questions
questionSchema.statics.findActive = function(filter = {}) {
  return this.find({
    ...filter,
    isActive: true,
    status: { $in: ['approved', 'draft'] },
    'metadata.deletedAt': { $exists: false }
  });
};

// Static method to find approved questions
questionSchema.statics.findApproved = function(filter = {}) {
  return this.find({
    ...filter,
    isActive: true,
    status: 'approved',
    'metadata.deletedAt': { $exists: false }
  });
};

// Static method to get random questions
questionSchema.statics.getRandomQuestions = async function(filter, count = 10) {
  const questions = await this.aggregate([
    {
      $match: {
        ...filter,
        isActive: true,
        status: 'approved',
        'metadata.deletedAt': { $exists: false }
      }
    },
    { $sample: { size: count } }
  ]);
  return questions;
};

// Static method to get questions by difficulty distribution
questionSchema.statics.getQuestionsByDifficulty = async function(filter, distribution) {
  // distribution = { easy: 3, medium: 4, hard: 3 }
  const questions = [];

  for (const [difficulty, count] of Object.entries(distribution)) {
    const difficultyQuestions = await this.getRandomQuestions(
      { ...filter, difficulty },
      count
    );
    questions.push(...difficultyQuestions);
  }

  return questions;
};

const Question = mongoose.model('Question', questionSchema);

module.exports = Question;