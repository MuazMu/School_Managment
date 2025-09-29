const express = require('express');
const router = express.Router();
const Grade = require('../models/Grade');
const Class = require('../models/Class');
const Student = require('../models/Student');
const { authMiddleware, roleMiddleware, permissionMiddleware, branchAccessMiddleware } = require('../middleware/auth');
const logger = require('../utils/logger');
const { body, query, param, validationResult } = require('express-validator');

// Get all student grades with filtering and pagination
router.get('/', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff', 'student', 'parent']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('studentId').optional(),
  query('classId').optional(),
  query('subjectId').optional(),
  query('academicYear').optional(),
  query('term').optional().isIn(['Term 1', 'Term 2', 'Term 3', 'Semester 1', 'Semester 2', 'Annual']),
  query('status').optional().isIn(['in_progress', 'completed', 'pending', 'published'])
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
      organizationId: req.user.organizationId
    };

    // Role-based filtering
    if (req.user.role === 'student') {
      filter.studentId = req.user.userId;
    } else if (req.user.role === 'parent') {
      // Get children's grades
      const children = await Student.find({
        organizationId: req.user.organizationId,
        'parentInfo.guardians.userId': req.user.userId,
        'metadata.isDeleted': false
      }).select('studentId');

      filter.studentId = { $in: children.map(c => c.studentId) };
    } else if (req.user.role === 'teacher' && !['super_admin', 'admin'].includes(req.user.role)) {
      // Teachers can see grades for their classes/subjects
      const teacherClasses = await Class.find({
        organizationId: req.user.organizationId,
        $or: [
          { 'teachers.classTeacher.teacherId': req.user.userId },
          { 'teachers.subjectTeachers.teacherId': req.user.userId }
        ],
        'metadata.isDeleted': false
      }).select('classId');

      filter.classId = { $in: teacherClasses.map(c => c.classId) };
    }

    // Apply additional filters
    if (req.query.studentId) {
      filter.studentId = req.query.studentId;
    }

    if (req.query.classId) {
      filter.classId = req.query.classId;
    }

    if (req.query.subjectId) {
      filter.subjectId = req.query.subjectId;
    }

    if (req.query.academicYear) {
      filter.academicYear = req.query.academicYear;
    }

    if (req.query.term) {
      filter.term = req.query.term;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const [grades, total] = await Promise.all([
      Grade.find(filter)
        .populate('studentId', 'personalInfo.firstName personalInfo.lastName personalInfo.rollNumber')
        .populate('classId', 'basicInfo.name basicInfo.section basicInfo.grade')
        .sort({ academicYear: -1, term: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Grade.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: {
        grades,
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
    logger.error('Error fetching grades:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch grades',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get grade by ID
router.get('/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff', 'student', 'parent']),
  param('id').isMongoId()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid grade ID',
        errors: errors.array()
      });
    }

    let filter = {
      _id: req.params.id,
      organizationId: req.user.organizationId
    };

    // Role-based access control
    if (req.user.role === 'student') {
      filter.studentId = req.user.userId;
    } else if (req.user.role === 'parent') {
      const children = await Student.find({
        organizationId: req.user.organizationId,
        'parentInfo.guardians.userId': req.user.userId,
        'metadata.isDeleted': false
      }).select('studentId');

      filter.studentId = { $in: children.map(c => c.studentId) };
    }

    const grade = await Grade.findOne(filter)
      .populate('studentId', 'personalInfo.firstName personalInfo.lastName personalInfo.rollNumber personalInfo.email')
      .populate('classId', 'basicInfo.name basicInfo.section basicInfo.grade teachers.classTeacher')
      .lean();

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: 'Grade not found'
      });
    }

    res.json({
      success: true,
      data: grade
    });

  } catch (error) {
    logger.error('Error fetching grade:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch grade',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Create new grade entry
router.post('/', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher']),
  body('studentId').notEmpty().withMessage('Student ID is required'),
  body('classId').notEmpty().withMessage('Class ID is required'),
  body('subjectId').notEmpty().withMessage('Subject ID is required'),
  body('subjectName').notEmpty().withMessage('Subject name is required'),
  body('academicYear').notEmpty().withMessage('Academic year is required'),
  body('term').isIn(['Term 1', 'Term 2', 'Term 3', 'Semester 1', 'Semester 2', 'Annual']).withMessage('Invalid term'),
  body('assessments').optional().isArray(),
  body('credits').optional().isNumeric()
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

    // Check if grade entry already exists
    const existingGrade = await Grade.findOne({
      organizationId: req.user.organizationId,
      studentId: req.body.studentId,
      classId: req.body.classId,
      subjectId: req.body.subjectId,
      academicYear: req.body.academicYear,
      term: req.body.term
    });

    if (existingGrade) {
      return res.status(409).json({
        success: false,
        message: 'Grade entry already exists for this student, subject, and term'
      });
    }

    // Verify student and class exist
    const [student, classDoc] = await Promise.all([
      Student.findOne({
        studentId: req.body.studentId,
        organizationId: req.user.organizationId,
        'metadata.isDeleted': false
      }),
      Class.findOne({
        classId: req.body.classId,
        organizationId: req.user.organizationId,
        'metadata.isDeleted': false
      })
    ]);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    // Generate unique grade ID
    const gradeId = `GRD_${req.user.organizationId}_${Date.now()}_${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    const newGrade = new Grade({
      gradeId,
      organizationId: req.user.organizationId,
      ...req.body
    });

    await newGrade.save();

    logger.info(`Grade entry created: ${gradeId} for student ${req.body.studentId} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      message: 'Grade entry created successfully',
      data: {
        gradeId,
        grade: newGrade
      }
    });

  } catch (error) {
    logger.error('Error creating grade entry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create grade entry',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update grade entry
router.put('/:id', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher']),
  param('id').isMongoId(),
  body('assessments').optional().isArray(),
  body('examScores').optional().isObject(),
  body('continuousAssessment').optional().isObject(),
  body('teacherRemarks').optional().isString(),
  body('status').optional().isIn(['in_progress', 'completed', 'pending', 'published'])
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

    const grade = await Grade.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId
    });

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: 'Grade entry not found'
      });
    }

    // Check if user can update this grade
    if (req.user.role === 'teacher') {
      const classDoc = await Class.findOne({
        classId: grade.classId,
        organizationId: req.user.organizationId,
        $or: [
          { 'teachers.classTeacher.teacherId': req.user.userId },
          { 'teachers.subjectTeachers.teacherId': req.user.userId }
        ]
      });

      if (!classDoc) {
        return res.status(403).json({
          success: false,
          message: 'You can only update grades for your assigned classes/subjects'
        });
      }
    }

    // Update grade fields
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined) {
        grade[key] = req.body[key];
      }
    });

    await grade.save();

    logger.info(`Grade updated: ${grade.gradeId} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Grade updated successfully',
      data: grade
    });

  } catch (error) {
    logger.error('Error updating grade:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update grade',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Bulk update grades
router.put('/bulk/:classId/:subjectId', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher']),
  param('classId').notEmpty(),
  param('subjectId').notEmpty(),
  body('grades').isArray().withMessage('Grades must be an array'),
  body('academicYear').notEmpty().withMessage('Academic year is required'),
  body('term').isIn(['Term 1', 'Term 2', 'Term 3', 'Semester 1', 'Semester 2', 'Annual'])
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

    const { classId, subjectId } = req.params;
    const { grades, academicYear, term } = req.body;

    // Verify class exists and user has permission
    const classDoc = await Class.findOne({
      classId: classId,
      organizationId: req.user.organizationId,
      'metadata.isDeleted': false
    });

    if (!classDoc) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    if (req.user.role === 'teacher') {
      const hasPermission = classDoc.teachers?.classTeacher?.teacherId === req.user.userId ||
                           classDoc.teachers?.subjectTeachers?.some(t => t.teacherId === req.user.userId);

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          message: 'You can only update grades for your assigned classes/subjects'
        });
      }
    }

    const updatePromises = grades.map(async (gradeData) => {
      const existingGrade = await Grade.findOne({
        organizationId: req.user.organizationId,
        studentId: gradeData.studentId,
        classId: classId,
        subjectId: subjectId,
        academicYear: academicYear,
        term: term
      });

      if (existingGrade) {
        // Update existing grade
        Object.keys(gradeData).forEach(key => {
          if (key !== 'studentId' && gradeData[key] !== undefined) {
            existingGrade[key] = gradeData[key];
          }
        });
        return await existingGrade.save();
      } else {
        // Create new grade entry
        const gradeId = `GRD_${req.user.organizationId}_${Date.now()}_${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
        const newGrade = new Grade({
          gradeId,
          organizationId: req.user.organizationId,
          classId: classId,
          subjectId: subjectId,
          academicYear: academicYear,
          term: term,
          ...gradeData
        });
        return await newGrade.save();
      }
    });

    const updatedGrades = await Promise.all(updatePromises);

    logger.info(`Bulk grade update for class ${classId}, subject ${subjectId} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Grades updated successfully',
      data: {
        updatedCount: updatedGrades.length,
        grades: updatedGrades
      }
    });

  } catch (error) {
    logger.error('Error updating grades in bulk:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update grades',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get student transcript
router.get('/transcript/:studentId', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff', 'student', 'parent']),
  param('studentId').notEmpty(),
  query('academicYear').optional()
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

    const { studentId } = req.params;
    const { academicYear } = req.query;

    // Check access permissions
    if (req.user.role === 'student' && req.user.userId !== studentId) {
      return res.status(403).json({
        success: false,
        message: 'You can only view your own transcript'
      });
    }

    if (req.user.role === 'parent') {
      const student = await Student.findOne({
        studentId: studentId,
        organizationId: req.user.organizationId,
        'parentInfo.guardians.userId': req.user.userId,
        'metadata.isDeleted': false
      });

      if (!student) {
        return res.status(403).json({
          success: false,
          message: 'You can only view your children\'s transcripts'
        });
      }
    }

    let transcript;
    if (academicYear) {
      transcript = await Grade.getTranscript(studentId, academicYear);
    } else {
      // Get all academic years for this student
      const academicYears = await Grade.distinct('academicYear', {
        organizationId: req.user.organizationId,
        studentId: studentId,
        status: 'published'
      });

      const transcripts = {};
      for (const year of academicYears) {
        transcripts[year] = await Grade.getTranscript(studentId, year);
      }
      transcript = transcripts;
    }

    if (!transcript || (typeof transcript === 'object' && Object.keys(transcript).length === 0)) {
      return res.status(404).json({
        success: false,
        message: 'No transcript found for the specified criteria'
      });
    }

    res.json({
      success: true,
      data: transcript
    });

  } catch (error) {
    logger.error('Error fetching transcript:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transcript',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Calculate GPA
router.get('/gpa/:studentId', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff', 'student', 'parent']),
  param('studentId').notEmpty(),
  query('academicYear').notEmpty().withMessage('Academic year is required'),
  query('term').optional().isIn(['Term 1', 'Term 2', 'Term 3', 'Semester 1', 'Semester 2', 'Annual'])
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

    const { studentId } = req.params;
    const { academicYear, term } = req.query;

    // Check access permissions (same as transcript)
    if (req.user.role === 'student' && req.user.userId !== studentId) {
      return res.status(403).json({
        success: false,
        message: 'You can only view your own GPA'
      });
    }

    if (req.user.role === 'parent') {
      const student = await Student.findOne({
        studentId: studentId,
        organizationId: req.user.organizationId,
        'parentInfo.guardians.userId': req.user.userId,
        'metadata.isDeleted': false
      });

      if (!student) {
        return res.status(403).json({
          success: false,
          message: 'You can only view your children\'s GPA'
        });
      }
    }

    const gpa = await Grade.calculateGPA(studentId, academicYear, term);

    if (gpa === null) {
      return res.status(404).json({
        success: false,
        message: 'No published grades found for GPA calculation'
      });
    }

    res.json({
      success: true,
      data: {
        studentId,
        academicYear,
        term: term || 'All Terms',
        gpa: gpa
      }
    });

  } catch (error) {
    logger.error('Error calculating GPA:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate GPA',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Publish grades
router.put('/publish/:classId/:subjectId', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher']),
  param('classId').notEmpty(),
  param('subjectId').notEmpty(),
  body('academicYear').notEmpty(),
  body('term').isIn(['Term 1', 'Term 2', 'Term 3', 'Semester 1', 'Semester 2', 'Annual'])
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

    const { classId, subjectId } = req.params;
    const { academicYear, term } = req.body;

    // Verify permissions
    if (req.user.role === 'teacher') {
      const classDoc = await Class.findOne({
        classId: classId,
        organizationId: req.user.organizationId,
        $or: [
          { 'teachers.classTeacher.teacherId': req.user.userId },
          { 'teachers.subjectTeachers.teacherId': req.user.userId }
        ]
      });

      if (!classDoc) {
        return res.status(403).json({
          success: false,
          message: 'You can only publish grades for your assigned classes/subjects'
        });
      }
    }

    const updateResult = await Grade.updateMany({
      organizationId: req.user.organizationId,
      classId: classId,
      subjectId: subjectId,
      academicYear: academicYear,
      term: term,
      status: { $in: ['completed', 'pending'] }
    }, {
      status: 'published',
      publishedAt: new Date(),
      approvedBy: req.user.userId,
      approvedAt: new Date()
    });

    logger.info(`Grades published for class ${classId}, subject ${subjectId}, ${term} ${academicYear} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Grades published successfully',
      data: {
        publishedCount: updateResult.modifiedCount
      }
    });

  } catch (error) {
    logger.error('Error publishing grades:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to publish grades',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Delete grade entry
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
        message: 'Invalid grade ID',
        errors: errors.array()
      });
    }

    const grade = await Grade.findOne({
      _id: req.params.id,
      organizationId: req.user.organizationId
    });

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: 'Grade entry not found'
      });
    }

    // Check if grade is already published
    if (grade.status === 'published') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete published grades'
      });
    }

    await Grade.findByIdAndDelete(req.params.id);

    logger.info(`Grade deleted: ${grade.gradeId} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Grade entry deleted successfully'
    });

  } catch (error) {
    logger.error('Error deleting grade:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete grade entry',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;