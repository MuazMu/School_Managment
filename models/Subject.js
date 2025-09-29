const mongoose = require('mongoose');
const { Schema } = mongoose;

const subjectSchema = new Schema({
  organizationId: {
    type: Schema.Types.ObjectId,
    ref: 'Organization',
    required: [true, 'Organization ID is required'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Subject name is required'],
    trim: true,
    maxlength: [100, 'Subject name cannot exceed 100 characters']
  },
  code: {
    type: String,
    required: [true, 'Subject code is required'],
    uppercase: true,
    trim: true,
    match: [/^[A-Z0-9]{2,8}$/, 'Subject code must be 2-8 alphanumeric characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  grade: {
    type: Number,
    required: [true, 'Grade level is required'],
    min: [1, 'Grade must be at least 1'],
    max: [12, 'Grade cannot exceed 12'],
    index: true
  },
  type: {
    type: String,
    required: [true, 'Subject type is required'],
    enum: {
      values: ['core', 'elective', 'extracurricular', 'language', 'practical'],
      message: 'Subject type must be core, elective, extracurricular, language, or practical'
    },
    index: true
  },
  credits: {
    type: Number,
    required: [true, 'Credits are required'],
    min: [0.5, 'Credits must be at least 0.5'],
    max: [10, 'Credits cannot exceed 10']
  },
  department: {
    type: String,
    trim: true,
    enum: ['science', 'mathematics', 'english', 'social_studies', 'arts', 'physical_education', 'computer_science', 'languages']
  },
  prerequisites: [{
    subjectId: {
      type: Schema.Types.ObjectId,
      ref: 'Subject'
    },
    minimumGrade: {
      type: String,
      enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D'],
      default: 'C'
    }
  }],
  syllabus: {
    topics: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      description: String,
      estimatedHours: {
        type: Number,
        min: 1
      },
      order: {
        type: Number,
        default: 1
      }
    }],
    objectives: [{
      type: String,
      trim: true
    }],
    assessmentCriteria: [{
      type: String,
      trim: true
    }],
    resources: [{
      type: String,
      trim: true
    }]
  },
  grading: {
    passingMarks: {
      type: Number,
      required: [true, 'Passing marks are required'],
      min: [0, 'Passing marks cannot be negative'],
      max: [100, 'Passing marks cannot exceed 100'],
      default: 40
    },
    fullMarks: {
      type: Number,
      required: [true, 'Full marks are required'],
      min: [1, 'Full marks must be at least 1'],
      default: 100
    },
    gradeScale: [{
      grade: {
        type: String,
        required: true,
        enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F']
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
        required: true,
        min: 0,
        max: 4
      }
    }]
  },
  schedule: {
    periodsPerWeek: {
      type: Number,
      required: [true, 'Periods per week is required'],
      min: [1, 'Must have at least 1 period per week'],
      max: [10, 'Cannot exceed 10 periods per week']
    },
    periodDuration: {
      type: Number, // in minutes
      required: [true, 'Period duration is required'],
      min: [30, 'Period must be at least 30 minutes'],
      max: [120, 'Period cannot exceed 120 minutes'],
      default: 45
    }
  },
  resources: {
    textbooks: [{
      title: String,
      author: String,
      isbn: String,
      publisher: String,
      edition: String,
      isRequired: Boolean
    }],
    equipment: [{
      name: String,
      description: String,
      isRequired: Boolean
    }],
    onlineResources: [{
      title: String,
      url: String,
      description: String
    }]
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
subjectSchema.index({ organizationId: 1, code: 1 }, { unique: true });
subjectSchema.index({ organizationId: 1, grade: 1, type: 1 });
subjectSchema.index({ organizationId: 1, isActive: 1 });
subjectSchema.index({ organizationId: 1, department: 1 });

// Text index for search
subjectSchema.index({
  name: 'text',
  code: 'text',
  description: 'text'
});

// Virtuals
subjectSchema.virtual('totalHours').get(function() {
  if (this.syllabus && this.syllabus.topics) {
    return this.syllabus.topics.reduce((total, topic) => total + (topic.estimatedHours || 0), 0);
  }
  return 0;
});

subjectSchema.virtual('weeklyHours').get(function() {
  return this.schedule.periodsPerWeek * (this.schedule.periodDuration / 60);
});

subjectSchema.virtual('hasPrerequisites').get(function() {
  return this.prerequisites && this.prerequisites.length > 0;
});

// Pre-save middleware
subjectSchema.pre('save', function(next) {
  // Set default grade scale if not provided
  if (!this.grading.gradeScale || this.grading.gradeScale.length === 0) {
    this.grading.gradeScale = [
      { grade: 'A+', minPercentage: 90, maxPercentage: 100, gpa: 4.0 },
      { grade: 'A', minPercentage: 80, maxPercentage: 89, gpa: 3.5 },
      { grade: 'B+', minPercentage: 70, maxPercentage: 79, gpa: 3.0 },
      { grade: 'B', minPercentage: 60, maxPercentage: 69, gpa: 2.5 },
      { grade: 'C+', minPercentage: 50, maxPercentage: 59, gpa: 2.0 },
      { grade: 'C', minPercentage: 40, maxPercentage: 49, gpa: 1.5 },
      { grade: 'D+', minPercentage: 30, maxPercentage: 39, gpa: 1.0 },
      { grade: 'D', minPercentage: 20, maxPercentage: 29, gpa: 0.5 },
      { grade: 'F', minPercentage: 0, maxPercentage: 19, gpa: 0.0 }
    ];
  }

  // Sort syllabus topics by order
  if (this.syllabus && this.syllabus.topics) {
    this.syllabus.topics.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  next();
});

// Instance methods
subjectSchema.methods.addTopic = function(topic) {
  if (!this.syllabus.topics) {
    this.syllabus.topics = [];
  }

  const maxOrder = this.syllabus.topics.reduce((max, t) => Math.max(max, t.order || 0), 0);
  topic.order = topic.order || (maxOrder + 1);

  this.syllabus.topics.push(topic);
  return this.save();
};

subjectSchema.methods.removeTopic = function(topicId) {
  if (this.syllabus.topics) {
    this.syllabus.topics = this.syllabus.topics.filter(
      topic => topic._id.toString() !== topicId.toString()
    );
    return this.save();
  }
  return Promise.resolve(this);
};

subjectSchema.methods.updateTopic = function(topicId, updateData) {
  if (this.syllabus.topics) {
    const topic = this.syllabus.topics.find(
      t => t._id.toString() === topicId.toString()
    );
    if (topic) {
      Object.assign(topic, updateData);
      return this.save();
    }
  }
  return Promise.resolve(this);
};

subjectSchema.methods.addPrerequisite = function(subjectId, minimumGrade = 'C') {
  if (!this.prerequisites.some(prereq => prereq.subjectId.toString() === subjectId.toString())) {
    this.prerequisites.push({ subjectId, minimumGrade });
    return this.save();
  }
  return Promise.resolve(this);
};

subjectSchema.methods.removePrerequisite = function(subjectId) {
  this.prerequisites = this.prerequisites.filter(
    prereq => prereq.subjectId.toString() !== subjectId.toString()
  );
  return this.save();
};

subjectSchema.methods.getGradeFromPercentage = function(percentage) {
  const gradeScale = this.grading.gradeScale.find(scale =>
    percentage >= scale.minPercentage && percentage <= scale.maxPercentage
  );
  return gradeScale || { grade: 'F', gpa: 0.0 };
};

subjectSchema.methods.addTextbook = function(textbook) {
  if (!this.resources.textbooks) {
    this.resources.textbooks = [];
  }
  this.resources.textbooks.push(textbook);
  return this.save();
};

subjectSchema.methods.addEquipment = function(equipment) {
  if (!this.resources.equipment) {
    this.resources.equipment = [];
  }
  this.resources.equipment.push(equipment);
  return this.save();
};

// Static methods
subjectSchema.statics.findByCode = function(organizationId, code) {
  return this.findOne({
    organizationId,
    code: code.toUpperCase(),
    isActive: true
  });
};

subjectSchema.statics.findByGrade = function(organizationId, grade, type = null) {
  const query = {
    organizationId,
    grade,
    isActive: true
  };

  if (type) query.type = type;

  return this.find(query).sort({ name: 1 });
};

subjectSchema.statics.findByDepartment = function(organizationId, department) {
  return this.find({
    organizationId,
    department,
    isActive: true
  }).sort({ grade: 1, name: 1 });
};

subjectSchema.statics.getCoreSubjects = function(organizationId, grade) {
  return this.find({
    organizationId,
    grade,
    type: 'core',
    isActive: true
  }).sort({ name: 1 });
};

subjectSchema.statics.getElectiveSubjects = function(organizationId, grade) {
  return this.find({
    organizationId,
    grade,
    type: 'elective',
    isActive: true
  }).sort({ name: 1 });
};

subjectSchema.statics.getSubjectStats = async function(organizationId) {
  return this.aggregate([
    {
      $match: {
        organizationId: mongoose.Types.ObjectId(organizationId),
        isActive: true
      }
    },
    {
      $group: {
        _id: {
          grade: '$grade',
          type: '$type'
        },
        count: { $sum: 1 },
        totalCredits: { $sum: '$credits' },
        avgCredits: { $avg: '$credits' }
      }
    },
    {
      $group: {
        _id: '$_id.grade',
        types: {
          $push: {
            type: '$_id.type',
            count: '$count',
            totalCredits: '$totalCredits',
            avgCredits: '$avgCredits'
          }
        },
        totalSubjects: { $sum: '$count' },
        totalCredits: { $sum: '$totalCredits' }
      }
    },
    {
      $project: {
        grade: '$_id',
        types: 1,
        totalSubjects: 1,
        totalCredits: 1,
        _id: 0
      }
    },
    { $sort: { grade: 1 } }
  ]);
};

subjectSchema.statics.searchSubjects = function(organizationId, searchTerm, grade = null) {
  const query = {
    organizationId,
    isActive: true,
    $or: [
      { name: { $regex: searchTerm, $options: 'i' } },
      { code: { $regex: searchTerm, $options: 'i' } },
      { description: { $regex: searchTerm, $options: 'i' } }
    ]
  };

  if (grade) query.grade = grade;

  return this.find(query).sort({ grade: 1, name: 1 }).limit(50);
};

subjectSchema.statics.getPrerequisiteChain = async function(subjectId) {
  const subject = await this.findById(subjectId).populate('prerequisites.subjectId');
  if (!subject || !subject.prerequisites.length) {
    return [];
  }

  const chain = [];
  for (const prereq of subject.prerequisites) {
    chain.push(prereq.subjectId);
    const nestedChain = await this.getPrerequisiteChain(prereq.subjectId._id);
    chain.push(...nestedChain);
  }

  return [...new Set(chain)]; // Remove duplicates
};

module.exports = mongoose.model('Subject', subjectSchema);