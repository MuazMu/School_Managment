const express = require('express');
const { query, param, body, validationResult } = require('express-validator');
const router = express.Router();
const Student = require('../models/Student');
const Class = require('../models/Class');
const Teacher = require('../models/Teacher');
const Grade = require('../models/Grade');
const Organization = require('../models/Organization');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// Get student's own profile
router.get('/profile', [
  authMiddleware,
  roleMiddleware(['student'])
], async (req, res) => {
  try {
    const student = await Student.findOne({
      organizationId: req.user.organizationId,
      'metadata.userId': req.user.userId,
      'metadata.isDeleted': false
    })
    .populate('currentClass', 'basicInfo teachers subjects schedule')
    .populate({
      path: 'currentClass.teachers',
      populate: {
        path: 'teacherId',
        model: 'Teacher',
        select: 'personalInfo professionalInfo'
      }
    })
    .lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found'
      });
    }

    // Remove sensitive information
    delete student.parentInfo.guardians;
    delete student.metadata.userId;

    res.json({
      success: true,
      data: student
    });
  } catch (error) {
    console.error('Error fetching student profile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch student profile',
      error: error.message
    });
  }
});

// Get student dashboard data
router.get('/dashboard', [
  authMiddleware,
  roleMiddleware(['student'])
], async (req, res) => {
  try {
    const student = await Student.findOne({
      organizationId: req.user.organizationId,
      'metadata.userId': req.user.userId,
      'metadata.isDeleted': false
    }).select('_id studentId personalInfo currentClass academicInfo').lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Get recent grades
    const recentGrades = await Grade.find({
      organizationId: req.user.organizationId,
      studentId: student._id,
      'metadata.isDeleted': false
    })
    .sort({ 'gradingInfo.gradedDate': -1 })
    .limit(5)
    .select('subject examInfo gradingInfo comments metadata.createdAt')
    .lean();

    // Calculate overall statistics
    const allGrades = await Grade.find({
      organizationId: req.user.organizationId,
      studentId: student._id,
      'metadata.isDeleted': false
    }).select('gradingInfo').lean();

    // Calculate GPA
    let totalGradePoints = 0;
    let totalCredits = 0;
    allGrades.forEach(grade => {
      const percentage = grade.gradingInfo.percentage;
      let gradePoint = 0;
      if (percentage >= 90) gradePoint = 4.0;
      else if (percentage >= 80) gradePoint = 3.0;
      else if (percentage >= 70) gradePoint = 2.0;
      else if (percentage >= 60) gradePoint = 1.0;

      totalGradePoints += gradePoint;
      totalCredits += 1;
    });

    const currentGPA = totalCredits > 0 ? (totalGradePoints / totalCredits).toFixed(2) : 0;

    // Get class information
    const currentClass = await Class.findById(student.currentClass)
      .populate('teachers.teacherId', 'personalInfo professionalInfo')
      .select('basicInfo subjects schedule teachers')
      .lean();

    // Mock upcoming assignments (in real implementation, this would come from assignments collection)
    const upcomingAssignments = [
      {
        id: 'assign_1',
        subject: 'Mathematics',
        title: 'Calculus Problem Set',
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
        status: 'pending'
      },
      {
        id: 'assign_2',
        subject: 'Physics',
        title: 'Lab Report - Motion',
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
        status: 'pending'
      }
    ];

    // Mock recent activities
    const recentActivities = [
      {
        type: 'grade',
        title: 'New Grade Posted',
        description: 'Physics Quiz - Score: 85/100',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
      },
      {
        type: 'assignment',
        title: 'Assignment Submitted',
        description: 'Mathematics homework submitted successfully',
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) // 1 day ago
      },
      {
        type: 'announcement',
        title: 'Class Announcement',
        description: 'Tomorrow\'s chemistry lab has been moved to room 205',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
      }
    ];

    // Mock attendance data (in real implementation, this would come from attendance collection)
    const attendanceData = {
      totalDays: 180,
      presentDays: 165,
      absentDays: 12,
      lateDays: 3,
      percentage: ((165 / 180) * 100).toFixed(1)
    };

    const dashboardData = {
      student: {
        _id: student._id,
        studentId: student.studentId,
        name: `${student.personalInfo.firstName} ${student.personalInfo.lastName}`,
        currentClass: currentClass,
        academicInfo: student.academicInfo
      },
      stats: {
        currentGPA: parseFloat(currentGPA),
        totalSubjects: currentClass?.subjects?.length || 0,
        attendancePercentage: parseFloat(attendanceData.percentage),
        upcomingAssignments: upcomingAssignments.length
      },
      recentGrades: recentGrades.map(grade => ({
        _id: grade._id,
        subject: grade.subject,
        examType: grade.examInfo.type,
        marks: grade.gradingInfo.marksObtained,
        totalMarks: grade.gradingInfo.totalMarks,
        percentage: grade.gradingInfo.percentage,
        grade: grade.gradingInfo.letterGrade,
        date: grade.gradingInfo.gradedDate || grade.metadata.createdAt
      })),
      upcomingAssignments,
      recentActivities,
      attendance: attendanceData
    };

    res.json({
      success: true,
      data: dashboardData
    });
  } catch (error) {
    console.error('Error fetching student dashboard:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch student dashboard',
      error: error.message
    });
  }
});

// Get student's grades
router.get('/grades', [
  authMiddleware,
  roleMiddleware(['student']),
  query('subject').optional().isString(),
  query('examType').optional().isString(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const student = await Student.findOne({
      organizationId: req.user.organizationId,
      'metadata.userId': req.user.userId,
      'metadata.isDeleted': false
    }).select('_id').lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const { subject, examType, page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {
      organizationId: req.user.organizationId,
      studentId: student._id,
      'metadata.isDeleted': false
    };

    if (subject) filter.subject = new RegExp(subject, 'i');
    if (examType) filter['examInfo.type'] = examType;

    const grades = await Grade.find(filter)
      .sort({ 'gradingInfo.gradedDate': -1, 'metadata.createdAt': -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('subject examInfo gradingInfo comments metadata.createdAt')
      .lean();

    const total = await Grade.countDocuments(filter);

    // Calculate statistics
    const allGrades = await Grade.find({
      organizationId: req.user.organizationId,
      studentId: student._id,
      'metadata.isDeleted': false
    }).select('gradingInfo subject').lean();

    const statistics = {
      totalGrades: allGrades.length,
      averagePercentage: allGrades.length > 0
        ? (allGrades.reduce((sum, grade) => sum + grade.gradingInfo.percentage, 0) / allGrades.length).toFixed(2)
        : 0,
      subjectBreakdown: {}
    };

    // Calculate subject-wise statistics
    allGrades.forEach(grade => {
      if (!statistics.subjectBreakdown[grade.subject]) {
        statistics.subjectBreakdown[grade.subject] = {
          count: 0,
          totalPercentage: 0,
          average: 0
        };
      }
      statistics.subjectBreakdown[grade.subject].count++;
      statistics.subjectBreakdown[grade.subject].totalPercentage += grade.gradingInfo.percentage;
    });

    Object.keys(statistics.subjectBreakdown).forEach(subject => {
      const subjectData = statistics.subjectBreakdown[subject];
      subjectData.average = (subjectData.totalPercentage / subjectData.count).toFixed(2);
      delete subjectData.totalPercentage;
    });

    res.json({
      success: true,
      data: {
        grades: grades.map(grade => ({
          _id: grade._id,
          subject: grade.subject,
          examInfo: grade.examInfo,
          gradingInfo: grade.gradingInfo,
          comments: grade.comments,
          createdAt: grade.metadata.createdAt
        })),
        statistics,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalRecords: total,
          hasNext: skip + limit < total,
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching student grades:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch grades',
      error: error.message
    });
  }
});

// Get student's attendance
router.get('/attendance', [
  authMiddleware,
  roleMiddleware(['student']),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const student = await Student.findOne({
      organizationId: req.user.organizationId,
      'metadata.userId': req.user.userId,
      'metadata.isDeleted': false
    }).select('_id personalInfo').lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Mock attendance data (in real implementation, this would come from attendance collection)
    const { startDate, endDate, page = 1, limit = 30 } = req.query;

    const mockAttendanceRecords = [];
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);

    // Generate mock attendance for the last 30 days
    for (let i = 0; i < 30; i++) {
      const date = new Date(thirtyDaysAgo);
      date.setDate(date.getDate() + i);

      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue;

      const statuses = ['present', 'absent', 'late', 'excused'];
      const weights = [80, 10, 8, 2]; // 80% present, 10% absent, 8% late, 2% excused

      let randomStatus = 'present';
      const random = Math.random() * 100;
      let cumulative = 0;
      for (let j = 0; j < weights.length; j++) {
        cumulative += weights[j];
        if (random <= cumulative) {
          randomStatus = statuses[j];
          break;
        }
      }

      mockAttendanceRecords.push({
        _id: `attendance_${i}`,
        date: date.toISOString().split('T')[0],
        status: randomStatus,
        subject: i % 2 === 0 ? 'Mathematics' : 'Physics',
        period: Math.floor(Math.random() * 6) + 1,
        remarks: randomStatus === 'late' ? 'Traffic delay' :
                randomStatus === 'absent' ? 'Sick leave' :
                randomStatus === 'excused' ? 'Medical appointment' : null
      });
    }

    // Apply date filtering
    let filteredRecords = mockAttendanceRecords;
    if (startDate) {
      filteredRecords = filteredRecords.filter(record => record.date >= startDate);
    }
    if (endDate) {
      filteredRecords = filteredRecords.filter(record => record.date <= endDate);
    }

    // Pagination
    const skip = (page - 1) * limit;
    const paginatedRecords = filteredRecords.slice(skip, skip + parseInt(limit));

    // Calculate statistics
    const totalDays = filteredRecords.length;
    const presentDays = filteredRecords.filter(r => r.status === 'present').length;
    const absentDays = filteredRecords.filter(r => r.status === 'absent').length;
    const lateDays = filteredRecords.filter(r => r.status === 'late').length;
    const excusedDays = filteredRecords.filter(r => r.status === 'excused').length;

    const statistics = {
      totalDays,
      presentDays,
      absentDays,
      lateDays,
      excusedDays,
      attendancePercentage: totalDays > 0 ? ((presentDays / totalDays) * 100).toFixed(1) : 0
    };

    res.json({
      success: true,
      data: {
        records: paginatedRecords,
        statistics,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(filteredRecords.length / limit),
          totalRecords: filteredRecords.length,
          hasNext: skip + limit < filteredRecords.length,
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching student attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance',
      error: error.message
    });
  }
});

// Get student's class information
router.get('/class', [
  authMiddleware,
  roleMiddleware(['student'])
], async (req, res) => {
  try {
    const student = await Student.findOne({
      organizationId: req.user.organizationId,
      'metadata.userId': req.user.userId,
      'metadata.isDeleted': false
    })
    .populate({
      path: 'currentClass',
      populate: {
        path: 'teachers.teacherId',
        model: 'Teacher',
        select: 'personalInfo professionalInfo contactInfo'
      }
    })
    .select('currentClass')
    .lean();

    if (!student || !student.currentClass) {
      return res.status(404).json({
        success: false,
        message: 'Class information not found'
      });
    }

    res.json({
      success: true,
      data: student.currentClass
    });
  } catch (error) {
    console.error('Error fetching class information:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch class information',
      error: error.message
    });
  }
});

// Get student's teachers
router.get('/teachers', [
  authMiddleware,
  roleMiddleware(['student'])
], async (req, res) => {
  try {
    const student = await Student.findOne({
      organizationId: req.user.organizationId,
      'metadata.userId': req.user.userId,
      'metadata.isDeleted': false
    })
    .populate({
      path: 'currentClass',
      populate: {
        path: 'teachers.teacherId',
        model: 'Teacher',
        select: 'personalInfo professionalInfo contactInfo'
      }
    })
    .select('currentClass.teachers')
    .lean();

    if (!student || !student.currentClass) {
      return res.status(404).json({
        success: false,
        message: 'Teachers information not found'
      });
    }

    const teachers = student.currentClass.teachers.map(teacher => ({
      _id: teacher.teacherId._id,
      personalInfo: teacher.teacherId.personalInfo,
      professionalInfo: teacher.teacherId.professionalInfo,
      contactInfo: teacher.teacherId.contactInfo,
      role: teacher.role,
      subjects: teacher.subjects,
      isClassTeacher: teacher.role === 'class_teacher'
    }));

    res.json({
      success: true,
      data: teachers
    });
  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch teachers information',
      error: error.message
    });
  }
});

// Get student's schedule
router.get('/schedule', [
  authMiddleware,
  roleMiddleware(['student'])
], async (req, res) => {
  try {
    const student = await Student.findOne({
      organizationId: req.user.organizationId,
      'metadata.userId': req.user.userId,
      'metadata.isDeleted': false
    })
    .populate('currentClass', 'schedule')
    .select('currentClass.schedule')
    .lean();

    if (!student || !student.currentClass) {
      return res.status(404).json({
        success: false,
        message: 'Schedule not found'
      });
    }

    res.json({
      success: true,
      data: student.currentClass.schedule || {}
    });
  } catch (error) {
    console.error('Error fetching schedule:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch schedule',
      error: error.message
    });
  }
});

// Update student profile (limited fields)
router.patch('/profile', [
  authMiddleware,
  roleMiddleware(['student']),
  body('personalInfo.phone').optional().isMobilePhone(),
  body('personalInfo.email').optional().isEmail(),
  body('personalInfo.address').optional().isObject(),
  body('personalInfo.profileImage').optional().isURL()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const allowedUpdates = {
      'personalInfo.phone': req.body.personalInfo?.phone,
      'personalInfo.email': req.body.personalInfo?.email,
      'personalInfo.address': req.body.personalInfo?.address,
      'personalInfo.profileImage': req.body.personalInfo?.profileImage
    };

    // Remove undefined values
    Object.keys(allowedUpdates).forEach(key => {
      if (allowedUpdates[key] === undefined) {
        delete allowedUpdates[key];
      }
    });

    const updatedStudent = await Student.findOneAndUpdate(
      {
        organizationId: req.user.organizationId,
        'metadata.userId': req.user.userId,
        'metadata.isDeleted': false
      },
      {
        $set: {
          ...allowedUpdates,
          'metadata.updatedAt': new Date(),
          'metadata.lastUpdatedBy': req.user.userId
        }
      },
      { new: true, runValidators: true }
    )
    .select('personalInfo academicInfo currentClass metadata')
    .lean();

    if (!updatedStudent) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedStudent
    });
  } catch (error) {
    console.error('Error updating student profile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: error.message
    });
  }
});

module.exports = router;