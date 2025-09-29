const express = require('express');
const router = express.Router();
const Class = require('../models/Class');
const Grade = require('../models/Grade');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const User = require('../models/User');
const { authMiddleware, roleMiddleware, permissionMiddleware, branchAccessMiddleware } = require('../middleware/auth');
const logger = require('../utils/logger');
const { body, query, param, validationResult } = require('express-validator');

// Get all classes with filtering and pagination
router.get('/', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().isLength({ min: 1, max: 100 }),
  query('grade').optional(),
  query('section').optional(),
  query('academicYear').optional(),
  query('level').optional().isIn(['kindergarten', 'primary', 'middle', 'high', 'senior']),
  query('status').optional().isIn(['active', 'inactive'])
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

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    let filter = {
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    };

    // Add branch filter for non-admin users
    if (!['super_admin', 'admin'].includes(req.user.role)) {
      filter.branchId = { $in: req.user.branchIds || [] };
    } else if (req.query.branchId) {
      filter.branchId = req.query.branchId;
    }

    // Apply filters
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      filter.$or = [
        { 'basicInfo.name': searchRegex },
        { 'basicInfo.section': searchRegex },
        { 'basicInfo.grade': searchRegex },
        { classId: searchRegex }
      ];
    }

    if (req.query.grade) {
      filter['basicInfo.grade'] = req.query.grade;
    }

    if (req.query.section) {
      filter['basicInfo.section'] = req.query.section;
    }

    if (req.query.academicYear) {
      filter.academicYear = req.query.academicYear;
    }

    if (req.query.level) {
      filter['basicInfo.level'] = req.query.level;
    }

    if (req.query.status !== undefined) {
      filter['metadata.isActive'] = req.query.status === 'active';
    }

    const [classes, total] = await Promise.all([
      Class.find(filter)
        .populate('teachers.classTeacher.teacherId', 'personalInfo.firstName personalInfo.lastName personalInfo.email')
        .populate('students.studentId', 'personalInfo.firstName personalInfo.lastName personalInfo.rollNumber')
        .sort({ 'basicInfo.grade': 1, 'basicInfo.section': 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Class.countDocuments(filter)
    ]);

    // Calculate statistics for each class
    const enrichedClasses = classes.map(cls => ({
      ...cls,
      studentCount: cls.students?.filter(s => s.status === 'active').length || 0,
      teacherCount: (cls.teachers?.subjectTeachers?.length || 0) + (cls.teachers?.classTeacher ? 1 : 0),
      occupancyRate: cls.settings?.maxStudents > 0
        ? Math.round(((cls.students?.filter(s => s.status === 'active').length || 0) / cls.settings.maxStudents) * 100)
        : 0
    }));

    res.json({
      success: true,
      data: {
        classes: enrichedClasses,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalItems: total,
          itemsPerPage: limit,
          hasNextPage: page < Math.ceil(total / limit),
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching classes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch classes',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get class by ID
router.get('/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid class ID',
        errors: errors.array()
      });
    }

    const classDoc = await Class.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    })
    .populate('teachers.classTeacher.teacherId', 'personalInfo.firstName personalInfo.lastName personalInfo.email professionalInfo.designation')
    .populate('teachers.subjectTeachers.teacherId', 'personalInfo.firstName personalInfo.lastName personalInfo.email')
    .populate('students.studentId', 'personalInfo.firstName personalInfo.lastName personalInfo.email personalInfo.rollNumber')
    .lean();

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Calculate additional statistics
    const stats = {
      totalStudents: classDoc.students?.filter(s => s.status === 'active').length || 0,
      totalTeachers: (classDoc.teachers?.subjectTeachers?.length || 0) + (classDoc.teachers?.classTeacher ? 1 : 0),
      totalSubjects: classDoc.subjects?.length || 0,
      occupancyRate: classDoc.settings?.maxStudents > 0
        ? Math.round(((classDoc.students?.filter(s => s.status === 'active').length || 0) / classDoc.settings.maxStudents) * 100)
        : 0,
      averagePerformance: classDoc.performance?.overallPerformance || 0,
      attendanceRate: classDoc.performance?.attendancePercentage || 0
    };

    res.json({
      success: true,
      data: {
        ...classDoc,
        statistics: stats
      }
    });

  } catch (error) {
    logger.error('Error fetching class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch class',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Create new class
router.post('/', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  body('basicInfo.name').notEmpty().trim().withMessage('Class name is required'),
  body('basicInfo.section').notEmpty().trim().withMessage('Section is required'),
  body('basicInfo.grade').notEmpty().withMessage('Grade is required'),
  body('basicInfo.level').isIn(['kindergarten', 'primary', 'middle', 'high', 'senior']).withMessage('Invalid level'),
  body('branchId').notEmpty().withMessage('Branch ID is required'),
  body('academicYear').notEmpty().withMessage('Academic year is required'),
  body('settings.maxStudents').optional().isInt({ min: 1, max: 200 }).withMessage('Max students must be between 1 and 200')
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

    // Check for duplicate class
    const existingClass = await Class.findOne({
      organizationId: req.user.organizationId,
      branchId: req.body.branchId,
      academicYear: req.body.academicYear,
      'basicInfo.grade': req.body.basicInfo.grade,
      'basicInfo.section': req.body.basicInfo.section,
      'metadata.isDeleted': false
    });

    if (existingClass) {
      return res.status(409).json({
        success: false,
        message: 'A class with this grade and section already exists for this academic year'
      });
    }

    // Generate unique class ID
    const classId = `CLS_${req.user.organizationId}_${Date.now()}_${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    const newClass = new Class({
      classId,
      organizationId: req.user.organizationId,
      branchId: req.body.branchId,
      academicYear: req.body.academicYear,
      ...req.body,
      metadata: {
        ...req.body.metadata,
        createdBy: req.user.userId,
        isActive: true,
        isDeleted: false
      }
    });

    await newClass.save();

    logger.info(`Class created: ${classId} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      message: 'Class created successfully',
      data: {
        classId,
        class: newClass
      }
    });

  } catch (error) {
    logger.error('Error creating class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create class',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update class
router.put('/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher']),
  param('id').isMongoId(),
  body('basicInfo.name').optional().trim(),
  body('basicInfo.section').optional().trim(),
  body('basicInfo.grade').optional(),
  body('basicInfo.level').optional().isIn(['kindergarten', 'primary', 'middle', 'high', 'senior']),
  body('settings.maxStudents').optional().isInt({ min: 1, max: 200 })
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

    const classDoc = await Class.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Check permissions for non-admins
    if (!['super_admin', 'admin'].includes(req.user.role)) {
      if (classDoc.teachers?.classTeacher?.teacherId !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'You can only update classes where you are the class teacher'
        });
      }
    }

    // Update fields
    Object.keys(req.body).forEach(key => {
      if (key !== 'metadata') {
        classDoc[key] = { ...classDoc[key], ...req.body[key] };
      }
    });

    classDoc.metadata.updatedBy = req.user.userId;
    classDoc.metadata.lastActivityDate = new Date();

    await classDoc.save();

    logger.info(`Class updated: ${classDoc.classId} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Class updated successfully',
      data: classDoc
    });

  } catch (error) {
    logger.error('Error updating class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update class',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Add student to class
router.post('/:id/students', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId(),
  body('studentId').notEmpty().withMessage('Student ID is required'),
  body('rollNumber').notEmpty().withMessage('Roll number is required')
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

    const classDoc = await Class.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Verify student exists
    const student = await Student.findOne({
      studentId: req.body.studentId,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    try {
      classDoc.addStudent({
        studentId: req.body.studentId,
        rollNumber: req.body.rollNumber,
        name: `${student.personalInfo.firstName} ${student.personalInfo.lastName}`,
        email: student.personalInfo.email
      });

      await classDoc.save();

      logger.info(`Student ${req.body.studentId} added to class ${classDoc.classId} by ${req.user.email}`);

      res.json({
        success: true,
        message: 'Student added to class successfully',
        data: {
          classId: classDoc.classId,
          studentId: req.body.studentId,
          currentStrength: classDoc.settings.currentStrength
        }
      });

    } catch (classError) {
      return res.status(400).json({
        success: false,
        message: classError.message
      });
    }

  } catch (error) {
    logger.error('Error adding student to class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add student to class',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Remove student from class
router.delete('/:id/students/:studentId', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  param('id').isMongoId(),
  param('studentId').notEmpty(),
  body('reason').optional().isIn(['transferred', 'dropped', 'graduated', 'suspended'])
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

    const classDoc = await Class.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    try {
      classDoc.removeStudent(req.params.studentId, req.body.reason || 'transferred');
      await classDoc.save();

      logger.info(`Student ${req.params.studentId} removed from class ${classDoc.classId} by ${req.user.email}`);

      res.json({
        success: true,
        message: 'Student removed from class successfully',
        data: {
          classId: classDoc.classId,
          studentId: req.params.studentId,
          currentStrength: classDoc.settings.currentStrength
        }
      });

    } catch (classError) {
      return res.status(400).json({
        success: false,
        message: classError.message
      });
    }

  } catch (error) {
    logger.error('Error removing student from class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove student from class',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get class statistics
router.get('/:id/statistics', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid class ID',
        errors: errors.array()
      });
    }

    const classDoc = await Class.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    }).lean();

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Calculate detailed statistics
    const activeStudents = classDoc.students?.filter(s => s.status === 'active') || [];
    const totalStudents = activeStudents.length;

    const statistics = {
      enrollment: {
        current: totalStudents,
        capacity: classDoc.settings?.maxStudents || 0,
        occupancyRate: classDoc.settings?.maxStudents > 0
          ? Math.round((totalStudents / classDoc.settings.maxStudents) * 100)
          : 0,
        waitingList: 0
      },
      academic: {
        subjects: classDoc.subjects?.length || 0,
        coreSubjects: classDoc.subjects?.filter(s => s.isCore).length || 0,
        electiveSubjects: classDoc.subjects?.filter(s => s.isElective).length || 0,
        averagePerformance: classDoc.performance?.overallPerformance || 0,
        attendanceRate: classDoc.performance?.attendancePercentage || 0
      },
      teaching: {
        classTeacher: classDoc.teachers?.classTeacher ? 1 : 0,
        subjectTeachers: classDoc.teachers?.subjectTeachers?.length || 0,
        assistantTeachers: classDoc.teachers?.assistantTeachers?.length || 0,
        totalTeachers: (classDoc.teachers?.subjectTeachers?.length || 0) +
                      (classDoc.teachers?.classTeacher ? 1 : 0) +
                      (classDoc.teachers?.assistantTeachers?.length || 0)
      },
      activities: {
        upcomingExams: classDoc.schedule?.examSchedule?.filter(e => new Date(e.date) > new Date()).length || 0,
        recentEvents: classDoc.events?.filter(e => e.isActive && new Date(e.date) > Date.now() - 30 * 24 * 60 * 60 * 1000).length || 0,
        notifications: classDoc.notifications?.filter(n => !n.isRead).length || 0
      }
    };

    res.json({
      success: true,
      data: statistics
    });

  } catch (error) {
    logger.error('Error fetching class statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch class statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Delete class (soft delete)
router.delete('/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid class ID',
        errors: errors.array()
      });
    }

    const classDoc = await Class.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Check if class has active students
    const activeStudents = classDoc.students?.filter(s => s.status === 'active').length || 0;
    if (activeStudents > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete class with ${activeStudents} active students. Please transfer students first.`
      });
    }

    classDoc.metadata.isDeleted = true;
    classDoc.metadata.deletedAt = new Date();
    classDoc.metadata.deletedBy = req.user.userId;
    classDoc.metadata.isActive = false;

    await classDoc.save();

    logger.info(`Class deleted: ${classDoc.classId} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Class deleted successfully'
    });

  } catch (error) {
    logger.error('Error deleting class:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete class',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;