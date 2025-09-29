const express = require('express');
const router = express.Router();
const Exam = require('../models/Exam');
const ExamResult = require('../models/ExamResult');
const ExamSchedule = require('../models/ExamSchedule');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');
const { body, param, query, validationResult } = require('express-validator');
const mongoose = require('mongoose');

// Validation rules
const examValidationRules = () => [
  body('name').notEmpty().trim().isLength({ max: 200 }).withMessage('Name is required and must not exceed 200 characters'),
  body('type').isIn(['midterm', 'final', 'quiz', 'assignment', 'practical', 'viva', 'project']).withMessage('Invalid exam type'),
  body('academicYear').matches(/^\d{4}-\d{4}$/).withMessage('Academic year must be in format YYYY-YYYY'),
  body('term').isIn(['first', 'second', 'third', 'summer']).withMessage('Invalid term'),
  body('class').isMongoId().withMessage('Valid class ID is required'),
  body('subject').notEmpty().trim().withMessage('Subject is required'),
  body('totalMarks').isInt({ min: 1, max: 1000 }).withMessage('Total marks must be between 1 and 1000'),
  body('passingMarks').isInt({ min: 1 }).withMessage('Passing marks must be at least 1'),
  body('examDate').isISO8601().withMessage('Valid exam date is required'),
  body('startTime').matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Start time must be in HH:MM format'),
  body('endTime').matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('End time must be in HH:MM format'),
  body('duration').isInt({ min: 5, max: 480 }).withMessage('Duration must be between 5 and 480 minutes'),
];

// Create new exam
router.post('/',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  examValidationRules(),
  validateRequest,
  async (req, res) => {
    try {
      // Validate passing marks doesn't exceed total marks
      if (req.body.passingMarks > req.body.totalMarks) {
        return res.status(400).json({
          success: false,
          message: 'Passing marks cannot exceed total marks'
        });
      }

      // Create exam object
      const examData = {
        ...req.body,
        organization: req.user.organizationId,
        examiner: req.body.examiner || req.user.userId,
        metadata: {
          createdBy: req.user.userId
        }
      };

      const exam = new Exam(examData);
      const savedExam = await exam.save();

      // Populate references for response
      const populatedExam = await Exam.findById(savedExam._id)
        .populate('class', 'name section')
        .populate('examiner', 'name email')
        .populate('metadata.createdBy', 'name');

      res.status(201).json({
        success: true,
        message: 'Exam created successfully',
        data: populatedExam
      });

    } catch (error) {
      console.error('Error creating exam:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating exam',
        error: error.message
      });
    }
  }
);

// Get all exams with filters
router.get('/',
  authenticateToken,
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = 'examDate',
        sortOrder = 'desc',
        type,
        status,
        class: classId,
        subject,
        academicYear,
        term,
        fromDate,
        toDate,
        search
      } = req.query;

      // Build filter query
      const filter = {
        organization: req.user.organizationId,
        isActive: true
      };

      if (type) filter.type = type;
      if (status) filter.status = status;
      if (classId) filter.class = classId;
      if (subject) filter.subject = new RegExp(subject, 'i');
      if (academicYear) filter.academicYear = academicYear;
      if (term) filter.term = term;

      // Date range filter
      if (fromDate || toDate) {
        filter.examDate = {};
        if (fromDate) filter.examDate.$gte = new Date(fromDate);
        if (toDate) filter.examDate.$lte = new Date(toDate);
      }

      // Search filter
      if (search) {
        filter.$or = [
          { name: new RegExp(search, 'i') },
          { description: new RegExp(search, 'i') },
          { subject: new RegExp(search, 'i') }
        ];
      }

      // Apply role-based filtering
      if (req.user.role === 'teacher') {
        filter.examiner = req.user.userId;
      } else if (req.user.role === 'student') {
        // Get student's class and filter exams
        const Student = require('../models/Student');
        const student = await Student.findOne({ user: req.user.userId });
        if (student && student.currentClass) {
          filter.class = student.currentClass;
          filter.resultPublished = true; // Students can only see published results
        }
      }

      // Pagination
      const skip = (page - 1) * limit;
      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

      // Execute query
      const [exams, total] = await Promise.all([
        Exam.find(filter)
          .populate('class', 'name section grade')
          .populate('examiner', 'name email')
          .sort(sortOptions)
          .skip(skip)
          .limit(parseInt(limit)),
        Exam.countDocuments(filter)
      ]);

      res.json({
        success: true,
        data: exams,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching exams:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching exams',
        error: error.message
      });
    }
  }
);

// Get specific exam details
router.get('/:id',
  authenticateToken,
  param('id').isMongoId().withMessage('Invalid exam ID'),
  validateRequest,
  async (req, res) => {
    try {
      const exam = await Exam.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      })
        .populate('class', 'name section grade')
        .populate('examiner', 'name email')
        .populate('questions')
        .populate('metadata.createdBy', 'name')
        .populate('metadata.updatedBy', 'name');

      if (!exam) {
        return res.status(404).json({
          success: false,
          message: 'Exam not found'
        });
      }

      // Check access permissions
      if (req.user.role === 'student') {
        const Student = require('../models/Student');
        const student = await Student.findOne({ user: req.user.userId });

        if (!student ||
            (student.currentClass?.toString() !== exam.class._id.toString() && !exam.resultPublished)) {
          return res.status(403).json({
            success: false,
            message: 'Access denied'
          });
        }
      } else if (req.user.role === 'teacher' &&
                 exam.examiner._id.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      // Get exam statistics if results are published
      let statistics = null;
      if (exam.resultPublished) {
        statistics = await ExamResult.getExamStatistics(exam._id);
      }

      res.json({
        success: true,
        data: exam,
        statistics
      });

    } catch (error) {
      console.error('Error fetching exam:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching exam',
        error: error.message
      });
    }
  }
);

// Update exam
router.put('/:id',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  param('id').isMongoId().withMessage('Invalid exam ID'),
  validateRequest,
  async (req, res) => {
    try {
      const exam = await Exam.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!exam) {
        return res.status(404).json({
          success: false,
          message: 'Exam not found'
        });
      }

      // Check permissions
      if (req.user.role === 'teacher' &&
          exam.examiner.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'You can only update your own exams'
        });
      }

      // Prevent updating if exam is completed
      if (exam.status === 'completed' && !req.user.role === 'admin') {
        return res.status(400).json({
          success: false,
          message: 'Cannot update completed exam'
        });
      }

      // Validate passing marks if provided
      if (req.body.passingMarks && req.body.totalMarks) {
        if (req.body.passingMarks > req.body.totalMarks) {
          return res.status(400).json({
            success: false,
            message: 'Passing marks cannot exceed total marks'
          });
        }
      }

      // Update exam
      Object.assign(exam, req.body);
      exam.metadata.updatedBy = req.user.userId;

      const updatedExam = await exam.save();

      // Populate for response
      const populatedExam = await Exam.findById(updatedExam._id)
        .populate('class', 'name section')
        .populate('examiner', 'name email')
        .populate('metadata.updatedBy', 'name');

      res.json({
        success: true,
        message: 'Exam updated successfully',
        data: populatedExam
      });

    } catch (error) {
      console.error('Error updating exam:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating exam',
        error: error.message
      });
    }
  }
);

// Delete exam (soft delete)
router.delete('/:id',
  authenticateToken,
  authorizeRoles(['admin']),
  param('id').isMongoId().withMessage('Invalid exam ID'),
  validateRequest,
  async (req, res) => {
    try {
      const exam = await Exam.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!exam) {
        return res.status(404).json({
          success: false,
          message: 'Exam not found'
        });
      }

      // Check if exam has results
      const resultsCount = await ExamResult.countDocuments({
        exam: exam._id,
        isActive: true
      });

      if (resultsCount > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete exam with existing results'
        });
      }

      // Soft delete
      await exam.softDelete(req.user.userId);

      res.json({
        success: true,
        message: 'Exam deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting exam:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting exam',
        error: error.message
      });
    }
  }
);

// Cancel exam
router.post('/:id/cancel',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  param('id').isMongoId().withMessage('Invalid exam ID'),
  body('reason').optional().trim().isLength({ max: 500 }),
  validateRequest,
  async (req, res) => {
    try {
      const exam = await Exam.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!exam) {
        return res.status(404).json({
          success: false,
          message: 'Exam not found'
        });
      }

      // Check permissions
      if (req.user.role === 'teacher' &&
          exam.examiner.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'You can only cancel your own exams'
        });
      }

      if (exam.status === 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Cannot cancel completed exam'
        });
      }

      // Cancel exam
      await exam.cancelExam(req.user.userId);

      // TODO: Send notifications to affected students

      res.json({
        success: true,
        message: 'Exam cancelled successfully',
        data: exam
      });

    } catch (error) {
      console.error('Error cancelling exam:', error);
      res.status(500).json({
        success: false,
        message: 'Error cancelling exam',
        error: error.message
      });
    }
  }
);

// Postpone exam
router.post('/:id/postpone',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  param('id').isMongoId().withMessage('Invalid exam ID'),
  body('newDate').isISO8601().withMessage('Valid new date is required'),
  body('reason').optional().trim().isLength({ max: 500 }),
  validateRequest,
  async (req, res) => {
    try {
      const exam = await Exam.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!exam) {
        return res.status(404).json({
          success: false,
          message: 'Exam not found'
        });
      }

      // Check permissions
      if (req.user.role === 'teacher' &&
          exam.examiner.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'You can only postpone your own exams'
        });
      }

      if (exam.status === 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Cannot postpone completed exam'
        });
      }

      // Postpone exam
      await exam.postponeExam(new Date(req.body.newDate), req.user.userId);

      // TODO: Send notifications to affected students

      res.json({
        success: true,
        message: 'Exam postponed successfully',
        data: exam
      });

    } catch (error) {
      console.error('Error postponing exam:', error);
      res.status(500).json({
        success: false,
        message: 'Error postponing exam',
        error: error.message
      });
    }
  }
);

// Get upcoming exams
router.get('/upcoming/list',
  authenticateToken,
  async (req, res) => {
    try {
      const { days = 7 } = req.query;

      let filter = { organization: req.user.organizationId };

      // Apply role-based filtering
      if (req.user.role === 'teacher') {
        filter.examiner = req.user.userId;
      } else if (req.user.role === 'student') {
        const Student = require('../models/Student');
        const student = await Student.findOne({ user: req.user.userId });
        if (student && student.currentClass) {
          filter.class = student.currentClass;
        }
      }

      const upcomingExams = await Exam.findUpcoming(req.user.organizationId, parseInt(days))
        .populate('class', 'name section grade')
        .populate('examiner', 'name');

      // Filter based on role if needed
      let filteredExams = upcomingExams;
      if (filter.examiner) {
        filteredExams = upcomingExams.filter(exam =>
          exam.examiner._id.toString() === filter.examiner.toString()
        );
      } else if (filter.class) {
        filteredExams = upcomingExams.filter(exam =>
          exam.class._id.toString() === filter.class.toString()
        );
      }

      res.json({
        success: true,
        data: filteredExams
      });

    } catch (error) {
      console.error('Error fetching upcoming exams:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching upcoming exams',
        error: error.message
      });
    }
  }
);

// Publish exam results
router.post('/:id/publish-results',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  param('id').isMongoId().withMessage('Invalid exam ID'),
  validateRequest,
  async (req, res) => {
    try {
      const exam = await Exam.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!exam) {
        return res.status(404).json({
          success: false,
          message: 'Exam not found'
        });
      }

      // Check permissions
      if (req.user.role === 'teacher' &&
          exam.examiner.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'You can only publish results for your own exams'
        });
      }

      // Check if all results are evaluated
      const pendingResults = await ExamResult.countDocuments({
        exam: exam._id,
        status: 'pending',
        isActive: true
      });

      if (pendingResults > 0) {
        return res.status(400).json({
          success: false,
          message: `Cannot publish results. ${pendingResults} results are still pending evaluation`
        });
      }

      // Publish results
      await exam.publishResults();

      // Calculate ranks
      await ExamResult.calculateRanks(exam._id);

      // TODO: Send notifications to students

      res.json({
        success: true,
        message: 'Results published successfully',
        data: exam
      });

    } catch (error) {
      console.error('Error publishing results:', error);
      res.status(500).json({
        success: false,
        message: 'Error publishing results',
        error: error.message
      });
    }
  }
);

module.exports = router;