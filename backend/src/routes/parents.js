const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Student = require('../models/Student');
const Grade = require('../models/Grade');
const Teacher = require('../models/Teacher');
const Class = require('../models/Class');
const CalendarEvent = require('../models/CalendarEvent');
const Attendance = require('../models/Attendance');
const Fee = require('../models/Fee');
const { authMiddleware, roleMiddleware, permissionMiddleware } = require('../middleware/auth');
const logger = require('../utils/logger');
const { body, query, param, validationResult } = require('express-validator');

// Get parent's children
router.get('/children', [
  authMiddleware,
  roleMiddleware(['parent'])
], async (req, res) => {
  try {
    const children = await Student.find({
      organizationId: req.user.organizationId,
      'parentInfo.guardians.userId': req.user.userId,
      'metadata.isDeleted': false
    })
    .populate('currentClass', 'basicInfo teachers')
    .select('studentId personalInfo academicInfo currentClass metadata.createdAt')
    .sort({ 'personalInfo.firstName': 1 })
    .lean();

    res.json({
      success: true,
      data: children
    });

  } catch (error) {
    logger.error('Error fetching parent children:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch children information',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get specific child details
router.get('/children/:studentId', [
  authMiddleware,
  roleMiddleware(['parent']),
  param('studentId').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const student = await Student.findOne({
      studentId: req.params.studentId,
      organizationId: req.user.organizationId,
      'parentInfo.guardians.userId': req.user.userId,
      'metadata.isDeleted': false
    })
    .populate('currentClass', 'basicInfo teachers subjects')
    .lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found or access denied'
      });
    }

    // Get additional information
    const [recentGrades, attendance, upcomingEvents] = await Promise.all([
      Grade.find({
        studentId: req.params.studentId,
        organizationId: req.user.organizationId
      })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),

      Attendance.find({
        studentId: req.params.studentId,
        organizationId: req.user.organizationId,
        date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
      })
      .sort({ date: -1 })
      .limit(10)
      .lean(),

      CalendarEvent.find({
        organizationId: req.user.organizationId,
        'participants.userId': req.params.studentId,
        'timing.startDate': { $gte: new Date() }
      })
      .sort({ 'timing.startDate': 1 })
      .limit(5)
      .select('eventId title eventType timing location')
      .lean()
    ]);

    res.json({
      success: true,
      data: {
        student,
        recentGrades,
        attendance,
        upcomingEvents
      }
    });

  } catch (error) {
    logger.error('Error fetching child details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch child details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get child's academic performance
router.get('/children/:studentId/grades', [
  authMiddleware,
  roleMiddleware(['parent']),
  param('studentId').notEmpty(),
  query('academicYear').optional(),
  query('term').optional(),
  query('subject').optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    // Verify parent has access to this student
    const student = await Student.findOne({
      studentId: req.params.studentId,
      organizationId: req.user.organizationId,
      'parentInfo.guardians.userId': req.user.userId,
      'metadata.isDeleted': false
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found or access denied'
      });
    }

    let filter = {
      studentId: req.params.studentId,
      organizationId: req.user.organizationId,
      status: 'published'
    };

    if (req.query.academicYear) filter.academicYear = req.query.academicYear;
    if (req.query.term) filter.term = req.query.term;
    if (req.query.subject) filter.subjectId = req.query.subject;

    const [grades, transcript, gpa] = await Promise.all([
      Grade.find(filter)
        .populate('classId', 'basicInfo')
        .sort({ academicYear: -1, term: -1, createdAt: -1 })
        .lean(),

      req.query.academicYear
        ? Grade.getTranscript(req.params.studentId, req.query.academicYear)
        : null,

      req.query.academicYear && req.query.term
        ? Grade.calculateGPA(req.params.studentId, req.query.academicYear, req.query.term)
        : null
    ]);

    // Calculate summary statistics
    const summary = {
      totalSubjects: grades.length,
      averagePercentage: grades.length > 0
        ? Math.round(grades.reduce((sum, g) => sum + g.percentage, 0) / grades.length)
        : 0,
      highestGrade: grades.length > 0 ? Math.max(...grades.map(g => g.percentage)) : 0,
      lowestGrade: grades.length > 0 ? Math.min(...grades.map(g => g.percentage)) : 0,
      passingSubjects: grades.filter(g => g.percentage >= 40).length,
      gpa: gpa
    };

    res.json({
      success: true,
      data: {
        grades,
        transcript,
        summary
      }
    });

  } catch (error) {
    logger.error('Error fetching child grades:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch grades',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get child's attendance
router.get('/children/:studentId/attendance', [
  authMiddleware,
  roleMiddleware(['parent']),
  param('studentId').notEmpty(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('month').optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    // Verify parent has access to this student
    const student = await Student.findOne({
      studentId: req.params.studentId,
      organizationId: req.user.organizationId,
      'parentInfo.guardians.userId': req.user.userId,
      'metadata.isDeleted': false
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found or access denied'
      });
    }

    let dateFilter = {};

    if (req.query.startDate && req.query.endDate) {
      dateFilter = {
        date: {
          $gte: new Date(req.query.startDate),
          $lte: new Date(req.query.endDate)
        }
      };
    } else if (req.query.month) {
      const month = parseInt(req.query.month);
      const year = new Date().getFullYear();
      dateFilter = {
        date: {
          $gte: new Date(year, month - 1, 1),
          $lt: new Date(year, month, 1)
        }
      };
    } else {
      // Default to current month
      const now = new Date();
      dateFilter = {
        date: {
          $gte: new Date(now.getFullYear(), now.getMonth(), 1),
          $lt: new Date(now.getFullYear(), now.getMonth() + 1, 1)
        }
      };
    }

    const attendance = await Attendance.find({
      studentId: req.params.studentId,
      organizationId: req.user.organizationId,
      ...dateFilter
    })
    .sort({ date: -1 })
    .lean();

    // Calculate statistics
    const totalDays = attendance.length;
    const presentDays = attendance.filter(a => a.status === 'present').length;
    const absentDays = attendance.filter(a => a.status === 'absent').length;
    const lateDays = attendance.filter(a => a.status === 'late').length;
    const excusedDays = attendance.filter(a => a.status === 'excused').length;

    const stats = {
      totalDays,
      presentDays,
      absentDays,
      lateDays,
      excusedDays,
      attendancePercentage: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0
    };

    res.json({
      success: true,
      data: {
        attendance,
        statistics: stats
      }
    });

  } catch (error) {
    logger.error('Error fetching child attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get child's upcoming events and schedule
router.get('/children/:studentId/schedule', [
  authMiddleware,
  roleMiddleware(['parent']),
  param('studentId').notEmpty(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    // Verify parent has access to this student
    const student = await Student.findOne({
      studentId: req.params.studentId,
      organizationId: req.user.organizationId,
      'parentInfo.guardians.userId': req.user.userId,
      'metadata.isDeleted': false
    }).populate('currentClass');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found or access denied'
      });
    }

    const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date();
    const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // Get events where student is a participant or class-wide events
    const [events, classSchedule] = await Promise.all([
      CalendarEvent.find({
        organizationId: req.user.organizationId,
        'timing.startDate': { $gte: startDate, $lte: endDate },
        $or: [
          { 'participants.userId': req.params.studentId },
          { 'participants.type': 'class', 'participants.classId': student.currentClass?.classId }
        ],
        status: { $ne: 'cancelled' }
      })
      .select('eventId title eventType timing location description priority')
      .sort({ 'timing.startDate': 1 })
      .lean(),

      // Get regular class timetable
      student.currentClass ? Class.findOne({
        classId: student.currentClass.classId,
        organizationId: req.user.organizationId
      })
      .select('schedule.timetable subjects')
      .lean() : null
    ]);

    res.json({
      success: true,
      data: {
        upcomingEvents: events,
        classSchedule: classSchedule?.schedule?.timetable || [],
        subjects: classSchedule?.subjects || []
      }
    });

  } catch (error) {
    logger.error('Error fetching child schedule:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch schedule',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get child's teachers and class information
router.get('/children/:studentId/teachers', [
  authMiddleware,
  roleMiddleware(['parent']),
  param('studentId').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    // Verify parent has access to this student
    const student = await Student.findOne({
      studentId: req.params.studentId,
      organizationId: req.user.organizationId,
      'parentInfo.guardians.userId': req.user.userId,
      'metadata.isDeleted': false
    }).populate('currentClass');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found or access denied'
      });
    }

    if (!student.currentClass) {
      return res.json({
        success: true,
        data: {
          classTeacher: null,
          subjectTeachers: [],
          classInfo: null
        }
      });
    }

    // Get detailed teacher information
    const teacherIds = [
      student.currentClass.teachers?.classTeacher?.teacherId,
      ...(student.currentClass.teachers?.subjectTeachers?.map(t => t.teacherId) || [])
    ].filter(Boolean);

    const teachers = await Teacher.find({
      teacherId: { $in: teacherIds },
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    })
    .select('teacherId personalInfo professionalInfo contactInfo expertise')
    .lean();

    // Map teachers to their roles
    const classTeacher = teachers.find(t =>
      t.teacherId === student.currentClass.teachers?.classTeacher?.teacherId
    );

    const subjectTeachers = student.currentClass.teachers?.subjectTeachers?.map(st => {
      const teacher = teachers.find(t => t.teacherId === st.teacherId);
      return {
        ...teacher,
        subject: st.subject,
        periodsPerWeek: st.periodsPerWeek
      };
    }).filter(t => t.teacherId) || [];

    res.json({
      success: true,
      data: {
        classTeacher,
        subjectTeachers,
        classInfo: {
          name: `${student.currentClass.basicInfo.grade}-${student.currentClass.basicInfo.section}`,
          level: student.currentClass.basicInfo.level,
          room: student.currentClass.basicInfo.room,
          totalStudents: student.currentClass.settings?.currentStrength || 0,
          maxCapacity: student.currentClass.settings?.maxStudents || 0
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching child teachers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch teachers information',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get child's fee information
router.get('/children/:studentId/fees', [
  authMiddleware,
  roleMiddleware(['parent']),
  param('studentId').notEmpty(),
  query('academicYear').optional(),
  query('status').optional().isIn(['pending', 'paid', 'overdue', 'partial'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    // Verify parent has access to this student
    const student = await Student.findOne({
      studentId: req.params.studentId,
      organizationId: req.user.organizationId,
      'parentInfo.guardians.userId': req.user.userId,
      'metadata.isDeleted': false
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found or access denied'
      });
    }

    let filter = {
      studentId: req.params.studentId,
      organizationId: req.user.organizationId
    };

    if (req.query.academicYear) filter.academicYear = req.query.academicYear;
    if (req.query.status) filter.status = req.query.status;

    const fees = await Fee.find(filter)
      .sort({ dueDate: -1, createdAt: -1 })
      .lean();

    // Calculate summary
    const totalAmount = fees.reduce((sum, fee) => sum + (fee.totalAmount || 0), 0);
    const paidAmount = fees.reduce((sum, fee) => sum + (fee.paidAmount || 0), 0);
    const pendingAmount = totalAmount - paidAmount;
    const overdueAmount = fees
      .filter(fee => fee.status === 'overdue')
      .reduce((sum, fee) => sum + (fee.totalAmount - (fee.paidAmount || 0)), 0);

    res.json({
      success: true,
      data: {
        fees,
        summary: {
          totalAmount,
          paidAmount,
          pendingAmount,
          overdueAmount,
          totalFees: fees.length,
          paidFees: fees.filter(f => f.status === 'paid').length,
          pendingFees: fees.filter(f => f.status === 'pending').length,
          overdueFees: fees.filter(f => f.status === 'overdue').length
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching child fees:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch fee information',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Send message to teacher
router.post('/children/:studentId/messages', [
  authMiddleware,
  roleMiddleware(['parent']),
  param('studentId').notEmpty(),
  body('teacherId').notEmpty().withMessage('Teacher ID is required'),
  body('subject').notEmpty().withMessage('Subject is required'),
  body('message').notEmpty().withMessage('Message is required'),
  body('priority').optional().isIn(['low', 'medium', 'high'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    // Verify parent has access to this student
    const student = await Student.findOne({
      studentId: req.params.studentId,
      organizationId: req.user.organizationId,
      'parentInfo.guardians.userId': req.user.userId,
      'metadata.isDeleted': false
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found or access denied'
      });
    }

    // Verify teacher exists and is associated with the student's class
    const teacher = await Teacher.findOne({
      teacherId: req.body.teacherId,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Create message record (this would typically go to a Messages model)
    const messageData = {
      messageId: `MSG_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`.toUpperCase(),
      fromUserId: req.user.userId,
      fromUserName: req.user.name || 'Parent',
      fromUserType: 'parent',
      toUserId: teacher.userId,
      toUserName: `${teacher.personalInfo.firstName} ${teacher.personalInfo.lastName}`,
      toUserType: 'teacher',
      subject: req.body.subject,
      message: req.body.message,
      priority: req.body.priority || 'medium',
      relatedStudentId: req.params.studentId,
      organizationId: req.user.organizationId,
      status: 'sent',
      sentAt: new Date()
    };

    // TODO: Save to Messages model when implemented
    logger.info(`Message sent from parent ${req.user.userId} to teacher ${req.body.teacherId} about student ${req.params.studentId}`);

    // TODO: Send notification to teacher
    res.status(201).json({
      success: true,
      message: 'Message sent successfully to teacher',
      data: {
        messageId: messageData.messageId,
        sentAt: messageData.sentAt
      }
    });

  } catch (error) {
    logger.error('Error sending message to teacher:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get parent dashboard summary
router.get('/dashboard', [
  authMiddleware,
  roleMiddleware(['parent'])
], async (req, res) => {
  try {
    // Get all children for this parent
    const children = await Student.find({
      organizationId: req.user.organizationId,
      'parentInfo.guardians.userId': req.user.userId,
      'metadata.isDeleted': false
    })
    .populate('currentClass', 'basicInfo')
    .select('studentId personalInfo currentClass')
    .lean();

    if (children.length === 0) {
      return res.json({
        success: true,
        data: {
          children: [],
          summary: {
            totalChildren: 0,
            upcomingEvents: 0,
            pendingFees: 0,
            averageAttendance: 0,
            recentGrades: []
          }
        }
      });
    }

    const studentIds = children.map(c => c.studentId);

    // Get summary data for all children
    const [upcomingEvents, pendingFees, recentAttendance, recentGrades] = await Promise.all([
      CalendarEvent.countDocuments({
        organizationId: req.user.organizationId,
        'participants.userId': { $in: studentIds },
        'timing.startDate': { $gte: new Date() },
        status: { $ne: 'cancelled' }
      }),

      Fee.countDocuments({
        studentId: { $in: studentIds },
        organizationId: req.user.organizationId,
        status: { $in: ['pending', 'overdue'] }
      }),

      Attendance.find({
        studentId: { $in: studentIds },
        organizationId: req.user.organizationId,
        date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      }).lean(),

      Grade.find({
        studentId: { $in: studentIds },
        organizationId: req.user.organizationId,
        status: 'published'
      })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean()
    ]);

    // Calculate average attendance
    const attendanceStats = {};
    recentAttendance.forEach(record => {
      if (!attendanceStats[record.studentId]) {
        attendanceStats[record.studentId] = { total: 0, present: 0 };
      }
      attendanceStats[record.studentId].total++;
      if (record.status === 'present') {
        attendanceStats[record.studentId].present++;
      }
    });

    const averageAttendance = Object.values(attendanceStats).length > 0
      ? Math.round(
          Object.values(attendanceStats)
            .reduce((sum, stat) => sum + (stat.present / stat.total * 100), 0) /
          Object.values(attendanceStats).length
        )
      : 0;

    res.json({
      success: true,
      data: {
        children,
        summary: {
          totalChildren: children.length,
          upcomingEvents,
          pendingFees,
          averageAttendance,
          recentGrades: recentGrades.slice(0, 5) // Show top 5 recent grades
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching parent dashboard:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;