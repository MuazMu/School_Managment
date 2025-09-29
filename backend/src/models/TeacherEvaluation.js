const mongoose = require('mongoose');

const teacherEvaluationSchema = new mongoose.Schema({
  evaluationId: {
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
  teacherName: {
    type: String,
    required: true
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
    required: true
  },
  evaluationType: {
    type: String,
    enum: ['annual', 'mid-year', 'quarterly', 'monthly', 'peer-review',
           'student-feedback', 'self-assessment', 'probation', 'special'],
    required: true,
    index: true
  },
  evaluationPeriod: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  },
  evaluator: {
    userId: String,
    name: {
      type: String,
      required: true
    },
    role: String,
    designation: String,
    department: String
  },
  status: {
    type: String,
    enum: ['draft', 'in-progress', 'submitted', 'reviewed', 'approved',
           'rejected', 'completed', 'archived'],
    default: 'draft',
    index: true
  },
  performanceMetrics: {
    teachingQuality: {
      score: {
        type: Number,
        min: 0,
        max: 10,
        required: true
      },
      weight: {
        type: Number,
        default: 30
      },
      criteria: [{
        name: String,
        score: Number,
        maxScore: Number,
        comments: String
      }],
      strengths: [String],
      improvements: [String]
    },
    subjectKnowledge: {
      score: {
        type: Number,
        min: 0,
        max: 10,
        required: true
      },
      weight: {
        type: Number,
        default: 20
      },
      criteria: [{
        name: String,
        score: Number,
        maxScore: Number,
        comments: String
      }],
      strengths: [String],
      improvements: [String]
    },
    classroomManagement: {
      score: {
        type: Number,
        min: 0,
        max: 10,
        required: true
      },
      weight: {
        type: Number,
        default: 15
      },
      criteria: [{
        name: String,
        score: Number,
        maxScore: Number,
        comments: String
      }],
      strengths: [String],
      improvements: [String]
    },
    studentEngagement: {
      score: {
        type: Number,
        min: 0,
        max: 10,
        required: true
      },
      weight: {
        type: Number,
        default: 15
      },
      criteria: [{
        name: String,
        score: Number,
        maxScore: Number,
        comments: String
      }],
      strengths: [String],
      improvements: [String]
    },
    professionalDevelopment: {
      score: {
        type: Number,
        min: 0,
        max: 10,
        required: true
      },
      weight: {
        type: Number,
        default: 10
      },
      trainingsAttended: Number,
      certificationsEarned: Number,
      workshopsConducted: Number,
      criteria: [{
        name: String,
        score: Number,
        maxScore: Number,
        comments: String
      }]
    },
    collaboration: {
      score: {
        type: Number,
        min: 0,
        max: 10,
        required: true
      },
      weight: {
        type: Number,
        default: 10
      },
      criteria: [{
        name: String,
        score: Number,
        maxScore: Number,
        comments: String
      }],
      peerFeedback: [String],
      teamContributions: [String]
    }
  },
  academicPerformance: {
    classesAssigned: Number,
    classesConducted: Number,
    attendancePercentage: Number,
    syllabusCompletion: {
      percentage: Number,
      onTrack: Boolean,
      delayReasons: [String]
    },
    studentResults: {
      averageScore: Number,
      passPercentage: Number,
      distinctionPercentage: Number,
      improvementFromLastTerm: Number,
      subjectWisePerformance: [{
        subjectName: String,
        averageScore: Number,
        passPercentage: Number
      }]
    },
    innovativeTeachingMethods: [{
      method: String,
      description: String,
      impact: String,
      studentFeedback: String
    }],
    extraCurricularContributions: [{
      activity: String,
      role: String,
      achievements: String
    }]
  },
  studentFeedback: {
    totalResponses: Number,
    averageRating: {
      type: Number,
      min: 0,
      max: 5
    },
    categories: [{
      category: String,
      rating: Number,
      comments: [String]
    }],
    positiveComments: [String],
    suggestionsForImprovement: [String],
    detailedResponses: [{
      studentId: String,
      anonymous: Boolean,
      ratings: {
        teaching: Number,
        communication: Number,
        availability: Number,
        fairness: Number,
        enthusiasm: Number
      },
      comments: String,
      date: Date
    }]
  },
  peerReview: {
    reviewers: [{
      teacherId: String,
      name: String,
      department: String
    }],
    averageRating: {
      type: Number,
      min: 0,
      max: 5
    },
    feedback: [{
      reviewerId: String,
      reviewerName: String,
      rating: Number,
      strengths: [String],
      areasOfImprovement: [String],
      recommendations: String,
      date: Date
    }]
  },
  classroomObservations: [{
    observerId: String,
    observerName: String,
    observerRole: String,
    date: Date,
    classDetails: {
      className: String,
      subject: String,
      topic: String,
      duration: Number,
      studentCount: Number
    },
    observations: {
      lessonPlanning: {
        score: Number,
        comments: String
      },
      contentDelivery: {
        score: Number,
        comments: String
      },
      studentInteraction: {
        score: Number,
        comments: String
      },
      timeManagement: {
        score: Number,
        comments: String
      },
      useOfResources: {
        score: Number,
        comments: String
      },
      assessmentTechniques: {
        score: Number,
        comments: String
      }
    },
    overallScore: Number,
    recommendations: String
  }],
  goals: {
    previousGoals: [{
      goal: String,
      targetDate: Date,
      status: {
        type: String,
        enum: ['achieved', 'partial', 'not-achieved', 'in-progress']
      },
      actualAchievement: String,
      comments: String
    }],
    currentGoals: [{
      goal: String,
      category: {
        type: String,
        enum: ['teaching', 'research', 'professional-development',
               'administrative', 'student-engagement']
      },
      targetDate: Date,
      metrics: String,
      actionPlan: String,
      resources: String
    }]
  },
  attendance: {
    totalWorkingDays: Number,
    daysPresent: Number,
    daysAbsent: Number,
    casualLeavesTaken: Number,
    sickLeavesTaken: Number,
    otherLeavesTaken: Number,
    lateArrivals: Number,
    earlyDepartures: Number,
    unauthorizedAbsences: Number
  },
  disciplinaryRecord: [{
    date: Date,
    type: {
      type: String,
      enum: ['warning', 'written-warning', 'suspension', 'fine', 'other']
    },
    description: String,
    actionTaken: String,
    followUp: String
  }],
  recognitionsAndAwards: [{
    title: String,
    description: String,
    date: Date,
    awardedBy: String,
    category: String
  }],
  overallRating: {
    score: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },
    grade: {
      type: String,
      enum: ['A+', 'A', 'B+', 'B', 'C', 'D', 'F'],
      required: true
    },
    percentile: Number,
    comparisonWithPeers: {
      departmentRank: Number,
      departmentTotal: Number,
      schoolRank: Number,
      schoolTotal: Number
    }
  },
  recommendations: {
    promotionRecommended: Boolean,
    salaryIncrementRecommended: Boolean,
    incrementPercentage: Number,
    trainingNeeded: [String],
    roleChange: {
      recommended: Boolean,
      suggestedRole: String,
      reason: String
    },
    contractRenewal: {
      recommended: Boolean,
      duration: String,
      conditions: [String]
    },
    additionalComments: String
  },
  actionPlan: {
    immediateActions: [{
      action: String,
      timeline: String,
      responsible: String
    }],
    shortTermGoals: [{
      goal: String,
      timeline: String,
      support: String
    }],
    longTermGoals: [{
      goal: String,
      timeline: String,
      milestones: [String]
    }],
    supportRequired: [{
      type: {
        type: String,
        enum: ['training', 'mentoring', 'resources', 'administrative', 'other']
      },
      description: String,
      priority: {
        type: String,
        enum: ['high', 'medium', 'low']
      }
    }]
  },
  signatures: {
    teacher: {
      signed: Boolean,
      date: Date,
      comments: String,
      disagreements: [String]
    },
    evaluator: {
      signed: Boolean,
      date: Date,
      name: String,
      designation: String
    },
    reviewer: {
      signed: Boolean,
      date: Date,
      name: String,
      designation: String,
      comments: String
    },
    approver: {
      signed: Boolean,
      date: Date,
      name: String,
      designation: String
    }
  },
  attachments: [{
    type: {
      type: String,
      enum: ['lesson-plan', 'student-results', 'certificates', 'feedback-forms',
             'observation-notes', 'evidence', 'other']
    },
    name: String,
    url: String,
    uploadedBy: String,
    uploadedAt: Date
  }],
  nextEvaluationDate: Date,
  metadata: {
    createdBy: String,
    updatedBy: String,
    submittedAt: Date,
    reviewedAt: Date,
    approvedAt: Date,
    version: {
      type: Number,
      default: 1
    },
    previousVersions: [{
      version: Number,
      modifiedAt: Date,
      modifiedBy: String,
      changes: String
    }],
    tags: [String],
    notes: String
  },
  confidentiality: {
    isConfidential: {
      type: Boolean,
      default: true
    },
    accessControl: [{
      userId: String,
      permission: {
        type: String,
        enum: ['view', 'edit', 'approve']
      }
    }]
  }
}, {
  timestamps: true
});

// Indexes for performance
teacherEvaluationSchema.index({ teacherId: 1, academicYear: 1, term: 1 });
teacherEvaluationSchema.index({ organizationId: 1, branchId: 1, status: 1 });
teacherEvaluationSchema.index({ evaluationType: 1, 'evaluationPeriod.startDate': 1 });

// Method to calculate overall score
teacherEvaluationSchema.methods.calculateOverallScore = function() {
  const metrics = this.performanceMetrics;
  let totalScore = 0;
  let totalWeight = 0;

  const categories = [
    'teachingQuality',
    'subjectKnowledge',
    'classroomManagement',
    'studentEngagement',
    'professionalDevelopment',
    'collaboration'
  ];

  for (let category of categories) {
    if (metrics[category]) {
      totalScore += (metrics[category].score * metrics[category].weight);
      totalWeight += metrics[category].weight;
    }
  }

  const overallScore = totalWeight > 0 ? (totalScore / totalWeight) * 10 : 0;

  // Calculate grade based on score
  let grade;
  if (overallScore >= 90) grade = 'A+';
  else if (overallScore >= 80) grade = 'A';
  else if (overallScore >= 70) grade = 'B+';
  else if (overallScore >= 60) grade = 'B';
  else if (overallScore >= 50) grade = 'C';
  else if (overallScore >= 40) grade = 'D';
  else grade = 'F';

  this.overallRating = {
    score: overallScore,
    grade: grade
  };

  return this.overallRating;
};

// Method to get improvement areas
teacherEvaluationSchema.methods.getImprovementAreas = function() {
  const areas = [];
  const metrics = this.performanceMetrics;

  for (let category in metrics) {
    if (metrics[category] && metrics[category].score < 6) {
      areas.push({
        category: category,
        score: metrics[category].score,
        improvements: metrics[category].improvements || []
      });
    }
  }

  return areas.sort((a, b) => a.score - b.score);
};

// Method to get strengths
teacherEvaluationSchema.methods.getStrengths = function() {
  const strengths = [];
  const metrics = this.performanceMetrics;

  for (let category in metrics) {
    if (metrics[category] && metrics[category].score >= 8) {
      strengths.push({
        category: category,
        score: metrics[category].score,
        strengths: metrics[category].strengths || []
      });
    }
  }

  return strengths.sort((a, b) => b.score - a.score);
};

// Pre-save middleware to calculate overall score
teacherEvaluationSchema.pre('save', function(next) {
  this.calculateOverallScore();
  next();
});

const TeacherEvaluation = mongoose.model('TeacherEvaluation', teacherEvaluationSchema);

module.exports = TeacherEvaluation;