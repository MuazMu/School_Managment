const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  classId: {
    type: String,
    required: true,
    unique: true,
    index: true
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
  basicInfo: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    displayName: String,
    section: {
      type: String,
      required: true,
      trim: true
    },
    grade: {
      type: String,
      required: true,
      index: true
    },
    level: {
      type: String,
      enum: ['kindergarten', 'primary', 'middle', 'high', 'senior'],
      required: true
    },
    room: {
      roomNumber: String,
      building: String,
      floor: String,
      capacity: Number
    },
    description: String
  },
  teachers: {
    classTeacher: {
      teacherId: String,
      name: String,
      email: String
    },
    subjectTeachers: [{
      teacherId: String,
      name: String,
      email: String,
      subject: String,
      periodsPerWeek: Number
    }],
    assistantTeachers: [{
      teacherId: String,
      name: String,
      email: String,
      role: String
    }]
  },
  students: [{
    studentId: String,
    rollNumber: String,
    name: String,
    email: String,
    status: {
      type: String,
      enum: ['active', 'inactive', 'transferred', 'dropped'],
      default: 'active'
    },
    joinedDate: Date
  }],
  subjects: [{
    subjectId: String,
    subjectName: String,
    subjectCode: String,
    teacherId: String,
    teacherName: String,
    periodsPerWeek: Number,
    isCore: Boolean,
    isElective: Boolean,
    credits: Number,
    passMarkPercentage: Number
  }],
  schedule: {
    timetable: [{
      day: {
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      },
      periods: [{
        periodNumber: Number,
        startTime: String,
        endTime: String,
        subjectId: String,
        subjectName: String,
        teacherId: String,
        teacherName: String,
        type: {
          type: String,
          enum: ['lecture', 'practical', 'tutorial', 'exam', 'break', 'other']
        }
      }]
    }],
    examSchedule: [{
      examId: String,
      examName: String,
      subjectId: String,
      subjectName: String,
      date: Date,
      startTime: String,
      endTime: String,
      venue: String,
      type: {
        type: String,
        enum: ['unit-test', 'mid-term', 'final', 'practical', 'viva', 'assignment']
      }
    }]
  },
  settings: {
    maxStudents: {
      type: Number,
      default: 50
    },
    currentStrength: {
      type: Number,
      default: 0
    },
    attendanceRequired: {
      type: Boolean,
      default: true
    },
    allowLateEnrollment: {
      type: Boolean,
      default: false
    },
    feeStructure: {
      tuitionFee: Number,
      examFee: Number,
      libraryFee: Number,
      labFee: Number,
      otherFees: [{
        name: String,
        amount: Number,
        frequency: {
          type: String,
          enum: ['monthly', 'quarterly', 'annually', 'one-time']
        }
      }]
    },
    gradeSettings: {
      gradingScale: {
        type: String,
        enum: ['percentage', 'gpa', 'cgpa', 'letter'],
        default: 'percentage'
      },
      passPercentage: {
        type: Number,
        default: 40
      },
      grades: [{
        grade: String,
        minPercentage: Number,
        maxPercentage: Number,
        gpaValue: Number
      }]
    }
  },
  performance: {
    overallPerformance: {
      type: Number,
      default: 0
    },
    attendancePercentage: {
      type: Number,
      default: 0
    },
    lastExamAverage: {
      type: Number,
      default: 0
    },
    subjectWisePerformance: [{
      subjectId: String,
      subjectName: String,
      averageMarks: Number,
      attendancePercentage: Number,
      completionPercentage: Number
    }],
    disciplineScore: {
      type: Number,
      default: 100
    }
  },
  notifications: [{
    type: {
      type: String,
      enum: ['announcement', 'exam', 'event', 'assignment', 'fee', 'attendance', 'other']
    },
    title: String,
    message: String,
    date: Date,
    targetAudience: {
      type: String,
      enum: ['students', 'parents', 'teachers', 'all']
    },
    isRead: Boolean,
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent']
    }
  }],
  events: [{
    eventId: String,
    title: String,
    description: String,
    date: Date,
    startTime: String,
    endTime: String,
    venue: String,
    type: {
      type: String,
      enum: ['class-activity', 'exam', 'meeting', 'celebration', 'trip', 'sports', 'other']
    },
    organizer: {
      name: String,
      role: String,
      contact: String
    },
    isActive: Boolean
  }],
  metadata: {
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true
    },
    deletedAt: Date,
    deletedBy: String,
    createdBy: String,
    updatedBy: String,
    notes: String,
    tags: [String],
    lastActivityDate: Date,
    curriculum: String,
    language: String
  }
}, {
  timestamps: true
});

// Indexes for performance
classSchema.index({ organizationId: 1, branchId: 1, academicYear: 1 });
classSchema.index({ 'basicInfo.grade': 1, 'basicInfo.section': 1 });
classSchema.index({ 'students.studentId': 1 });
classSchema.index({ 'teachers.classTeacher.teacherId': 1 });
classSchema.index({ 'subjects.teacherId': 1 });
classSchema.index({ 'metadata.isActive': 1, 'metadata.isDeleted': 1 });

// Virtual for full class name
classSchema.virtual('fullName').get(function() {
  return `${this.basicInfo.grade}-${this.basicInfo.section}`;
});

// Method to get student count
classSchema.methods.getStudentCount = function() {
  return this.students.filter(student => student.status === 'active').length;
};

// Method to check if class is full
classSchema.methods.isFull = function() {
  return this.getStudentCount() >= this.settings.maxStudents;
};

// Method to add student
classSchema.methods.addStudent = function(studentData) {
  if (this.isFull()) {
    throw new Error('Class is full');
  }

  const existingStudent = this.students.find(s => s.studentId === studentData.studentId);
  if (existingStudent) {
    throw new Error('Student already exists in this class');
  }

  this.students.push({
    ...studentData,
    status: 'active',
    joinedDate: new Date()
  });

  this.settings.currentStrength = this.getStudentCount();
};

// Method to remove student
classSchema.methods.removeStudent = function(studentId, reason = 'transferred') {
  const student = this.students.find(s => s.studentId === studentId);
  if (!student) {
    throw new Error('Student not found in this class');
  }

  student.status = reason;
  this.settings.currentStrength = this.getStudentCount();
};

// Pre-save middleware to update current strength
classSchema.pre('save', function(next) {
  this.settings.currentStrength = this.getStudentCount();
  this.metadata.lastActivityDate = new Date();
  next();
});

module.exports = mongoose.model('Class', classSchema);