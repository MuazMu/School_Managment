const mongoose = require('mongoose');

const gradeSchema = new mongoose.Schema({
  gradeId: {
    type: String,
    required: true,
    unique: true
  },
  organizationId: {
    type: String,
    required: true,
    index: true
  },
  studentId: {
    type: String,
    required: true,
    index: true
  },
  classId: {
    type: String,
    required: true,
    index: true
  },
  subjectId: {
    type: String,
    required: true
  },
  subjectName: String,
  academicYear: {
    type: String,
    required: true
  },
  term: {
    type: String,
    required: true,
    enum: ['Term 1', 'Term 2', 'Term 3', 'Semester 1', 'Semester 2', 'Annual']
  },
  assessments: [{
    assessmentId: String,
    assessmentType: {
      type: String,
      enum: ['quiz', 'assignment', 'exam', 'project', 'lab', 'participation', 'midterm', 'final']
    },
    assessmentName: String,
    score: Number,
    maxScore: Number,
    weight: Number,
    date: Date,
    remarks: String
  }],
  examScores: {
    midterm: {
      score: Number,
      maxScore: Number,
      percentage: Number,
      date: Date
    },
    final: {
      score: Number,
      maxScore: Number,
      percentage: Number,
      date: Date
    },
    practical: {
      score: Number,
      maxScore: Number,
      percentage: Number,
      date: Date
    }
  },
  continuousAssessment: {
    score: Number,
    maxScore: Number,
    percentage: Number
  },
  totalScore: Number,
  totalMaxScore: Number,
  percentage: Number,
  grade: {
    type: String,
    enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F', 'I', 'W']
  },
  gradePoint: Number,
  credits: Number,
  qualityPoints: Number,
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'pending', 'published'],
    default: 'in_progress'
  },
  attendance: {
    totalClasses: Number,
    attendedClasses: Number,
    percentage: Number
  },
  behavior: {
    score: String,
    remarks: String
  },
  teacherRemarks: String,
  improvementAreas: [String],
  strengths: [String],
  rank: {
    inClass: Number,
    totalStudents: Number
  },
  publishedAt: Date,
  approvedBy: String,
  approvedAt: Date
}, {
  timestamps: true
});

// Compound indexes for performance
gradeSchema.index({ organizationId: 1, academicYear: 1, term: 1 });
gradeSchema.index({ studentId: 1, academicYear: 1, term: 1 });
gradeSchema.index({ classId: 1, subjectId: 1, term: 1 });
gradeSchema.index({ studentId: 1, status: 1 });

// Calculate grade before saving
gradeSchema.pre('save', function(next) {
  // Calculate total score from assessments
  if (this.assessments && this.assessments.length > 0) {
    let weightedScore = 0;
    let totalWeight = 0;
    let totalScore = 0;
    let totalMaxScore = 0;

    this.assessments.forEach(assessment => {
      if (assessment.score !== undefined && assessment.maxScore) {
        if (assessment.weight) {
          weightedScore += (assessment.score / assessment.maxScore) * assessment.weight;
          totalWeight += assessment.weight;
        }
        totalScore += assessment.score;
        totalMaxScore += assessment.maxScore;
      }
    });

    // Add exam scores
    if (this.examScores) {
      if (this.examScores.midterm && this.examScores.midterm.score !== undefined) {
        totalScore += this.examScores.midterm.score;
        totalMaxScore += this.examScores.midterm.maxScore;
      }
      if (this.examScores.final && this.examScores.final.score !== undefined) {
        totalScore += this.examScores.final.score;
        totalMaxScore += this.examScores.final.maxScore;
      }
      if (this.examScores.practical && this.examScores.practical.score !== undefined) {
        totalScore += this.examScores.practical.score;
        totalMaxScore += this.examScores.practical.maxScore;
      }
    }

    this.totalScore = totalScore;
    this.totalMaxScore = totalMaxScore;

    if (totalMaxScore > 0) {
      this.percentage = Math.round((totalScore / totalMaxScore) * 100 * 100) / 100;
    } else if (totalWeight > 0) {
      this.percentage = Math.round((weightedScore / totalWeight) * 100 * 100) / 100;
    }

    // Assign letter grade based on percentage
    if (this.percentage >= 97) this.grade = 'A+';
    else if (this.percentage >= 93) this.grade = 'A';
    else if (this.percentage >= 90) this.grade = 'A-';
    else if (this.percentage >= 87) this.grade = 'B+';
    else if (this.percentage >= 83) this.grade = 'B';
    else if (this.percentage >= 80) this.grade = 'B-';
    else if (this.percentage >= 77) this.grade = 'C+';
    else if (this.percentage >= 73) this.grade = 'C';
    else if (this.percentage >= 70) this.grade = 'C-';
    else if (this.percentage >= 67) this.grade = 'D+';
    else if (this.percentage >= 60) this.grade = 'D';
    else this.grade = 'F';

    // Calculate grade point
    const gradePoints = {
      'A+': 4.0, 'A': 4.0, 'A-': 3.7,
      'B+': 3.3, 'B': 3.0, 'B-': 2.7,
      'C+': 2.3, 'C': 2.0, 'C-': 1.7,
      'D+': 1.3, 'D': 1.0, 'F': 0.0
    };

    this.gradePoint = gradePoints[this.grade] || 0;

    // Calculate quality points
    if (this.credits) {
      this.qualityPoints = this.gradePoint * this.credits;
    }
  }

  // Calculate attendance percentage
  if (this.attendance && this.attendance.totalClasses > 0) {
    this.attendance.percentage = Math.round(
      (this.attendance.attendedClasses / this.attendance.totalClasses) * 100 * 100
    ) / 100;
  }

  next();
});

// Static methods
gradeSchema.statics.findByStudent = function(studentId, filters = {}) {
  return this.find({
    studentId,
    ...filters
  }).sort({ academicYear: -1, term: -1 });
};

gradeSchema.statics.findByClass = function(classId, filters = {}) {
  return this.find({
    classId,
    ...filters
  });
};

gradeSchema.statics.calculateGPA = async function(studentId, academicYear, term) {
  const grades = await this.find({
    studentId,
    academicYear,
    term,
    status: 'published'
  });

  if (grades.length === 0) return null;

  let totalQualityPoints = 0;
  let totalCredits = 0;

  grades.forEach(grade => {
    if (grade.credits && grade.gradePoint !== undefined) {
      totalQualityPoints += grade.qualityPoints || (grade.gradePoint * grade.credits);
      totalCredits += grade.credits;
    }
  });

  if (totalCredits === 0) return null;

  return Math.round((totalQualityPoints / totalCredits) * 100) / 100;
};

gradeSchema.statics.getTranscript = async function(studentId, academicYear) {
  const grades = await this.find({
    studentId,
    academicYear,
    status: 'published'
  }).sort({ term: 1 });

  const transcript = {
    studentId,
    academicYear,
    terms: {},
    overallGPA: 0,
    totalCredits: 0
  };

  let totalQualityPoints = 0;
  let totalCredits = 0;

  grades.forEach(grade => {
    if (!transcript.terms[grade.term]) {
      transcript.terms[grade.term] = {
        subjects: [],
        termGPA: 0,
        termCredits: 0
      };
    }

    transcript.terms[grade.term].subjects.push({
      subjectId: grade.subjectId,
      subjectName: grade.subjectName,
      grade: grade.grade,
      gradePoint: grade.gradePoint,
      credits: grade.credits,
      percentage: grade.percentage
    });

    if (grade.credits) {
      totalQualityPoints += grade.qualityPoints || 0;
      totalCredits += grade.credits;
      transcript.terms[grade.term].termCredits += grade.credits;
    }
  });

  transcript.totalCredits = totalCredits;
  transcript.overallGPA = totalCredits > 0 ?
    Math.round((totalQualityPoints / totalCredits) * 100) / 100 : 0;

  return transcript;
};

module.exports = mongoose.model('Grade', gradeSchema);