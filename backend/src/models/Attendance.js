const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  attendanceId: {
    type: String,
    required: true,
    unique: true
  },
  organizationId: {
    type: String,
    required: true,
    index: true
  },
  branchId: {
    type: String,
    required: true
  },
  classId: {
    type: String,
    required: true,
    index: true
  },
  date: {
    type: Date,
    required: true,
    index: true
  },
  academicYear: String,
  term: String,
  records: [{
    studentId: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'excused', 'holiday', 'suspended'],
      required: true
    },
    checkInTime: Date,
    checkOutTime: Date,
    lateBy: Number, // minutes
    remarks: String,
    markedBy: String,
    markedAt: {
      type: Date,
      default: Date.now
    }
  }],
  summary: {
    totalStudents: Number,
    present: Number,
    absent: Number,
    late: Number,
    excused: Number,
    attendancePercentage: Number
  },
  type: {
    type: String,
    enum: ['daily', 'period', 'event'],
    default: 'daily'
  },
  periodDetails: {
    periodNumber: Number,
    subjectId: String,
    teacherId: String,
    startTime: String,
    endTime: String
  },
  eventDetails: {
    eventName: String,
    eventType: String,
    eventId: String
  },
  teacherId: String,
  isHoliday: {
    type: Boolean,
    default: false
  },
  holidayName: String,
  notes: String,
  verified: {
    type: Boolean,
    default: false
  },
  verifiedBy: String,
  verifiedAt: Date
}, {
  timestamps: true
});

// Compound indexes for performance
attendanceSchema.index({ organizationId: 1, date: 1 });
attendanceSchema.index({ classId: 1, date: 1 });
attendanceSchema.index({ 'records.studentId': 1, date: 1 });
attendanceSchema.index({ organizationId: 1, academicYear: 1, term: 1 });

// Calculate summary before saving
attendanceSchema.pre('save', function(next) {
  if (this.records && this.records.length > 0) {
    const summary = {
      totalStudents: this.records.length,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0
    };

    this.records.forEach(record => {
      switch (record.status) {
        case 'present':
          summary.present++;
          break;
        case 'absent':
          summary.absent++;
          break;
        case 'late':
          summary.late++;
          summary.present++; // Late students are counted as present
          break;
        case 'excused':
          summary.excused++;
          break;
      }
    });

    summary.attendancePercentage = summary.totalStudents > 0 ?
      Math.round(((summary.present / summary.totalStudents) * 100) * 100) / 100 : 0;

    this.summary = summary;
  }

  // Generate attendance ID if not present
  if (!this.attendanceId) {
    this.attendanceId = `ATT_${this.classId}_${this.date.toISOString().split('T')[0]}_${Date.now()}`;
  }

  next();
});

// Instance methods
attendanceSchema.methods.markStudent = function(studentId, status, remarks) {
  const existingRecord = this.records.find(r => r.studentId === studentId);

  if (existingRecord) {
    existingRecord.status = status;
    existingRecord.remarks = remarks;
    existingRecord.markedAt = new Date();
  } else {
    this.records.push({
      studentId,
      status,
      remarks,
      markedAt: new Date()
    });
  }

  return this.save();
};

attendanceSchema.methods.getStudentStatus = function(studentId) {
  const record = this.records.find(r => r.studentId === studentId);
  return record ? record.status : null;
};

// Static methods
attendanceSchema.statics.findByClass = function(classId, startDate, endDate) {
  const query = { classId };

  if (startDate && endDate) {
    query.date = { $gte: startDate, $lte: endDate };
  }

  return this.find(query).sort({ date: -1 });
};

attendanceSchema.statics.findByStudent = function(studentId, classIds, startDate, endDate) {
  const query = {
    classId: { $in: classIds },
    'records.studentId': studentId
  };

  if (startDate && endDate) {
    query.date = { $gte: startDate, $lte: endDate };
  }

  return this.find(query).sort({ date: -1 });
};

attendanceSchema.statics.getStudentAttendanceSummary = async function(studentId, classId, startDate, endDate) {
  const attendanceRecords = await this.find({
    classId,
    'records.studentId': studentId,
    date: { $gte: startDate, $lte: endDate }
  });

  const summary = {
    totalDays: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    holidays: 0,
    percentage: 0
  };

  attendanceRecords.forEach(attendance => {
    if (attendance.isHoliday) {
      summary.holidays++;
    } else {
      summary.totalDays++;
      const studentRecord = attendance.records.find(r => r.studentId === studentId);

      if (studentRecord) {
        switch (studentRecord.status) {
          case 'present':
            summary.present++;
            break;
          case 'absent':
            summary.absent++;
            break;
          case 'late':
            summary.late++;
            summary.present++; // Count late as present
            break;
          case 'excused':
            summary.excused++;
            break;
        }
      }
    }
  });

  if (summary.totalDays > 0) {
    summary.percentage = Math.round((summary.present / summary.totalDays) * 100 * 100) / 100;
  }

  return summary;
};

attendanceSchema.statics.getClassAttendanceTrends = async function(classId, days = 30) {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const attendance = await this.find({
    classId,
    date: { $gte: startDate, $lte: endDate },
    isHoliday: false
  }).sort({ date: 1 });

  return attendance.map(record => ({
    date: record.date,
    attendancePercentage: record.summary?.attendancePercentage || 0,
    present: record.summary?.present || 0,
    absent: record.summary?.absent || 0,
    late: record.summary?.late || 0
  }));
};

attendanceSchema.statics.getTodayAttendance = function(organizationId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return this.find({
    organizationId,
    date: { $gte: today, $lt: tomorrow }
  });
};

module.exports = mongoose.model('Attendance', attendanceSchema);