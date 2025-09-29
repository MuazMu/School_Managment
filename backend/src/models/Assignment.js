const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  assignmentId: {
    type: String,
    required: true,
    unique: true
  },
  organizationId: {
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
  teacherId: {
    type: String,
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  instructions: String,
  type: {
    type: String,
    enum: ['homework', 'project', 'quiz', 'exam', 'classwork', 'lab'],
    required: true
  },
  totalMarks: {
    type: Number,
    required: true
  },
  passingMarks: Number,
  dueDate: {
    type: Date,
    required: true,
    index: true
  },
  assignedDate: {
    type: Date,
    default: Date.now
  },
  attachments: [{
    filename: String,
    fileUrl: String,
    fileType: String,
    fileSize: Number,
    uploadedAt: Date
  }],
  submissions: [{
    studentId: {
      type: String,
      required: true
    },
    submittedAt: Date,
    status: {
      type: String,
      enum: ['pending', 'submitted', 'late', 'graded', 'returned'],
      default: 'pending'
    },
    score: Number,
    feedback: String,
    gradedBy: String,
    gradedAt: Date,
    attachments: [{
      filename: String,
      fileUrl: String,
      fileType: String,
      fileSize: Number
    }]
  }],
  rubric: [{
    criteria: String,
    description: String,
    maxPoints: Number
  }],
  status: {
    type: String,
    enum: ['draft', 'published', 'closed', 'archived'],
    default: 'draft'
  },
  visibility: {
    type: String,
    enum: ['all', 'specific_students'],
    default: 'all'
  },
  specificStudentIds: [String],
  allowLateSubmission: {
    type: Boolean,
    default: false
  },
  lateSubmissionDeadline: Date,
  lateSubmissionPenalty: Number,
  academicYear: String,
  term: String,
  week: Number
}, {
  timestamps: true
});

// Compound indexes for performance
assignmentSchema.index({ organizationId: 1, classId: 1, status: 1 });
assignmentSchema.index({ organizationId: 1, teacherId: 1 });
assignmentSchema.index({ organizationId: 1, dueDate: 1 });
assignmentSchema.index({ 'submissions.studentId': 1, status: 1 });

// Virtual for submission statistics
assignmentSchema.virtual('submissionStats').get(function() {
  const total = this.submissions.length;
  const submitted = this.submissions.filter(s =>
    s.status === 'submitted' || s.status === 'graded' || s.status === 'returned'
  ).length;
  const graded = this.submissions.filter(s =>
    s.status === 'graded' || s.status === 'returned'
  ).length;
  const pending = this.submissions.filter(s => s.status === 'pending').length;
  const late = this.submissions.filter(s => s.status === 'late').length;

  return {
    total,
    submitted,
    graded,
    pending,
    late,
    submissionRate: total > 0 ? Math.round((submitted / total) * 100) : 0,
    gradingProgress: submitted > 0 ? Math.round((graded / submitted) * 100) : 0
  };
});

// Virtual for average score
assignmentSchema.virtual('averageScore').get(function() {
  const gradedSubmissions = this.submissions.filter(s =>
    s.score !== undefined && s.score !== null
  );

  if (gradedSubmissions.length === 0) return null;

  const totalScore = gradedSubmissions.reduce((sum, s) => sum + s.score, 0);
  return Math.round((totalScore / gradedSubmissions.length) * 100) / 100;
});

// Method to check if assignment is overdue
assignmentSchema.methods.isOverdue = function() {
  return new Date() > this.dueDate && this.status === 'published';
};

// Method to get submission for a specific student
assignmentSchema.methods.getStudentSubmission = function(studentId) {
  return this.submissions.find(s => s.studentId === studentId);
};

// Static methods
assignmentSchema.statics.findByTeacher = function(teacherId, filters = {}) {
  return this.find({
    teacherId,
    ...filters
  }).sort({ dueDate: -1 });
};

assignmentSchema.statics.findByClass = function(classId, filters = {}) {
  return this.find({
    classId,
    ...filters
  }).sort({ dueDate: -1 });
};

assignmentSchema.statics.findByStudent = function(studentId, classIds, filters = {}) {
  return this.find({
    classId: { $in: classIds },
    $or: [
      { visibility: 'all' },
      { specificStudentIds: studentId }
    ],
    ...filters
  }).sort({ dueDate: -1 });
};

assignmentSchema.statics.getUpcoming = function(organizationId, days = 7) {
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);

  return this.find({
    organizationId,
    dueDate: {
      $gte: startDate,
      $lte: endDate
    },
    status: 'published'
  }).sort({ dueDate: 1 });
};

module.exports = mongoose.model('Assignment', assignmentSchema);