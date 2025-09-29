const express = require('express');
const router = express.Router();
const Question = require('../models/Question');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');
const { body, param, query, validationResult } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/questions');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'question-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images and documents are allowed.'));
    }
  }
});

// Validation rules
const questionValidationRules = () => [
  body('question').notEmpty().trim().isLength({ max: 5000 }).withMessage('Question is required and must not exceed 5000 characters'),
  body('type').isIn(['multiple-choice', 'true-false', 'short-answer', 'essay', 'fill-blanks', 'matching', 'numerical']).withMessage('Invalid question type'),
  body('subject').notEmpty().trim().withMessage('Subject is required'),
  body('difficulty').optional().isIn(['easy', 'medium', 'hard', 'expert']).withMessage('Invalid difficulty level'),
  body('marks').isFloat({ min: 0.5, max: 100 }).withMessage('Marks must be between 0.5 and 100'),
  body('bloomsLevel').optional().isIn(['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create']).withMessage('Invalid Bloom\'s level'),
];

// Create new question
router.post('/',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  upload.array('attachments', 5),
  questionValidationRules(),
  validateRequest,
  async (req, res) => {
    try {
      // Validate options for multiple choice questions
      if (req.body.type === 'multiple-choice') {
        if (!req.body.options || !Array.isArray(req.body.options) || req.body.options.length < 2) {
          return res.status(400).json({
            success: false,
            message: 'Multiple choice questions must have at least 2 options'
          });
        }

        const correctOptions = req.body.options.filter(opt => opt.isCorrect);
        if (correctOptions.length === 0) {
          return res.status(400).json({
            success: false,
            message: 'At least one option must be marked as correct'
          });
        }
      }

      // Validate true/false questions
      if (req.body.type === 'true-false') {
        if (typeof req.body.correctAnswer !== 'boolean') {
          return res.status(400).json({
            success: false,
            message: 'True/False questions must have a boolean correct answer'
          });
        }
      }

      // Process uploaded files
      const attachments = [];
      if (req.files && req.files.length > 0) {
        req.files.forEach(file => {
          attachments.push({
            fileName: file.originalname,
            fileUrl: `/uploads/questions/${file.filename}`,
            fileType: file.mimetype,
            fileSize: file.size
          });
        });
      }

      // Create question object
      const questionData = {
        ...req.body,
        organization: req.user.organizationId,
        attachments,
        metadata: {
          createdBy: req.user.userId
        }
      };

      // Parse arrays if they're strings (from form data)
      if (typeof questionData.options === 'string') {
        questionData.options = JSON.parse(questionData.options);
      }
      if (typeof questionData.acceptableAnswers === 'string') {
        questionData.acceptableAnswers = JSON.parse(questionData.acceptableAnswers);
      }
      if (typeof questionData.hints === 'string') {
        questionData.hints = JSON.parse(questionData.hints);
      }
      if (typeof questionData.tags === 'string') {
        questionData.tags = JSON.parse(questionData.tags);
      }

      const question = new Question(questionData);
      const savedQuestion = await question.save();

      // Auto-approve for admin users
      if (req.user.role === 'admin') {
        await savedQuestion.approve(req.user.userId);
      }

      res.status(201).json({
        success: true,
        message: 'Question created successfully',
        data: savedQuestion
      });

    } catch (error) {
      console.error('Error creating question:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating question',
        error: error.message
      });
    }
  }
);

// Get questions with filters
router.get('/',
  authenticateToken,
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        type,
        subject,
        topic,
        difficulty,
        status,
        class: classId,
        tags,
        bloomsLevel,
        search
      } = req.query;

      // Build filter query
      const filter = {
        organization: req.user.organizationId,
        isActive: true
      };

      // Apply filters
      if (type) filter.type = type;
      if (subject) filter.subject = new RegExp(subject, 'i');
      if (topic) filter.topic = new RegExp(topic, 'i');
      if (difficulty) filter.difficulty = difficulty;
      if (bloomsLevel) filter.bloomsLevel = bloomsLevel;
      if (classId) filter.class = classId;

      // Status filter based on role
      if (req.user.role === 'teacher') {
        if (status) {
          filter.status = status;
        } else {
          filter.$or = [
            { status: 'approved' },
            { 'metadata.createdBy': req.user.userId }
          ];
        }
      } else if (status) {
        filter.status = status;
      }

      // Tags filter
      if (tags) {
        const tagArray = Array.isArray(tags) ? tags : tags.split(',');
        filter.tags = { $in: tagArray };
      }

      // Search filter
      if (search) {
        filter.$or = [
          { question: new RegExp(search, 'i') },
          { subject: new RegExp(search, 'i') },
          { topic: new RegExp(search, 'i') },
          { tags: { $in: [new RegExp(search, 'i')] } }
        ];
      }

      // Pagination
      const skip = (page - 1) * limit;
      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

      // Execute query
      const [questions, total] = await Promise.all([
        Question.find(filter)
          .populate('class', 'name grade')
          .populate('metadata.createdBy', 'name')
          .populate('approvedBy', 'name')
          .sort(sortOptions)
          .skip(skip)
          .limit(parseInt(limit)),
        Question.countDocuments(filter)
      ]);

      res.json({
        success: true,
        data: questions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching questions:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching questions',
        error: error.message
      });
    }
  }
);

// Get question by ID
router.get('/:id',
  authenticateToken,
  param('id').isMongoId().withMessage('Invalid question ID'),
  validateRequest,
  async (req, res) => {
    try {
      const question = await Question.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      })
        .populate('class', 'name grade')
        .populate('metadata.createdBy', 'name')
        .populate('approvedBy', 'name');

      if (!question) {
        return res.status(404).json({
          success: false,
          message: 'Question not found'
        });
      }

      // Check access permissions for teachers
      if (req.user.role === 'teacher' &&
          question.status !== 'approved' &&
          question.metadata.createdBy._id.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      res.json({
        success: true,
        data: question
      });

    } catch (error) {
      console.error('Error fetching question:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching question',
        error: error.message
      });
    }
  }
);

// Update question
router.put('/:id',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  upload.array('attachments', 5),
  param('id').isMongoId().withMessage('Invalid question ID'),
  validateRequest,
  async (req, res) => {
    try {
      const question = await Question.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!question) {
        return res.status(404).json({
          success: false,
          message: 'Question not found'
        });
      }

      // Check permissions
      if (req.user.role === 'teacher' &&
          question.metadata.createdBy.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'You can only update your own questions'
        });
      }

      // Process new attachments
      if (req.files && req.files.length > 0) {
        const newAttachments = [];
        req.files.forEach(file => {
          newAttachments.push({
            fileName: file.originalname,
            fileUrl: `/uploads/questions/${file.filename}`,
            fileType: file.mimetype,
            fileSize: file.size
          });
        });
        req.body.attachments = [...(question.attachments || []), ...newAttachments];
      }

      // Parse arrays if they're strings
      const fieldsToparse = ['options', 'acceptableAnswers', 'hints', 'tags'];
      fieldsToparse.forEach(field => {
        if (req.body[field] && typeof req.body[field] === 'string') {
          req.body[field] = JSON.parse(req.body[field]);
        }
      });

      // Update question
      Object.assign(question, req.body);
      question.metadata.updatedBy = req.user.userId;

      // Reset approval status if question was edited by teacher
      if (req.user.role === 'teacher' && question.status === 'approved') {
        question.status = 'draft';
        question.approvedBy = undefined;
        question.approvedAt = undefined;
      }

      const updatedQuestion = await question.save();

      res.json({
        success: true,
        message: 'Question updated successfully',
        data: updatedQuestion
      });

    } catch (error) {
      console.error('Error updating question:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating question',
        error: error.message
      });
    }
  }
);

// Delete question
router.delete('/:id',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  param('id').isMongoId().withMessage('Invalid question ID'),
  validateRequest,
  async (req, res) => {
    try {
      const question = await Question.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!question) {
        return res.status(404).json({
          success: false,
          message: 'Question not found'
        });
      }

      // Check permissions
      if (req.user.role === 'teacher') {
        if (question.metadata.createdBy.toString() !== req.user.userId) {
          return res.status(403).json({
            success: false,
            message: 'You can only delete your own questions'
          });
        }

        // Teachers can't delete approved questions
        if (question.status === 'approved') {
          return res.status(403).json({
            success: false,
            message: 'Cannot delete approved questions. Please contact admin.'
          });
        }
      }

      // Check if question is used in any exam
      const Exam = require('../models/Exam');
      const examCount = await Exam.countDocuments({
        questions: question._id,
        isActive: true
      });

      if (examCount > 0) {
        return res.status(400).json({
          success: false,
          message: `Cannot delete question. It is used in ${examCount} exam(s)`
        });
      }

      // Soft delete
      await question.softDelete(req.user.userId);

      res.json({
        success: true,
        message: 'Question deleted successfully'
      });

    } catch (error) {
      console.error('Error deleting question:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting question',
        error: error.message
      });
    }
  }
);

// Approve question (admin only)
router.post('/:id/approve',
  authenticateToken,
  authorizeRoles(['admin']),
  param('id').isMongoId().withMessage('Invalid question ID'),
  validateRequest,
  async (req, res) => {
    try {
      const question = await Question.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!question) {
        return res.status(404).json({
          success: false,
          message: 'Question not found'
        });
      }

      if (question.status === 'approved') {
        return res.status(400).json({
          success: false,
          message: 'Question is already approved'
        });
      }

      await question.approve(req.user.userId);

      res.json({
        success: true,
        message: 'Question approved successfully',
        data: question
      });

    } catch (error) {
      console.error('Error approving question:', error);
      res.status(500).json({
        success: false,
        message: 'Error approving question',
        error: error.message
      });
    }
  }
);

// Reject question (admin only)
router.post('/:id/reject',
  authenticateToken,
  authorizeRoles(['admin']),
  param('id').isMongoId().withMessage('Invalid question ID'),
  body('reason').notEmpty().trim().isLength({ max: 500 }).withMessage('Rejection reason is required'),
  validateRequest,
  async (req, res) => {
    try {
      const question = await Question.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!question) {
        return res.status(404).json({
          success: false,
          message: 'Question not found'
        });
      }

      await question.reject(req.user.userId, req.body.reason);

      res.json({
        success: true,
        message: 'Question rejected',
        data: question
      });

    } catch (error) {
      console.error('Error rejecting question:', error);
      res.status(500).json({
        success: false,
        message: 'Error rejecting question',
        error: error.message
      });
    }
  }
);

// Archive question
router.post('/:id/archive',
  authenticateToken,
  authorizeRoles(['admin']),
  param('id').isMongoId().withMessage('Invalid question ID'),
  validateRequest,
  async (req, res) => {
    try {
      const question = await Question.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!question) {
        return res.status(404).json({
          success: false,
          message: 'Question not found'
        });
      }

      await question.archive(req.user.userId);

      res.json({
        success: true,
        message: 'Question archived successfully',
        data: question
      });

    } catch (error) {
      console.error('Error archiving question:', error);
      res.status(500).json({
        success: false,
        message: 'Error archiving question',
        error: error.message
      });
    }
  }
);

// Get random questions for exam creation
router.post('/random',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  body('count').isInt({ min: 1, max: 100 }).withMessage('Count must be between 1 and 100'),
  body('filters').optional().isObject(),
  body('distribution').optional().isObject(),
  validateRequest,
  async (req, res) => {
    try {
      const { count, filters = {}, distribution } = req.body;

      // Add organization filter
      const queryFilter = {
        ...filters,
        organization: req.user.organizationId,
        status: 'approved',
        isActive: true
      };

      let questions;

      if (distribution) {
        // Get questions by difficulty distribution
        questions = await Question.getQuestionsByDifficulty(queryFilter, distribution);
      } else {
        // Get random questions
        questions = await Question.getRandomQuestions(queryFilter, count);
      }

      res.json({
        success: true,
        data: questions,
        count: questions.length
      });

    } catch (error) {
      console.error('Error fetching random questions:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching random questions',
        error: error.message
      });
    }
  }
);

// Get question statistics
router.get('/:id/statistics',
  authenticateToken,
  param('id').isMongoId().withMessage('Invalid question ID'),
  validateRequest,
  async (req, res) => {
    try {
      const question = await Question.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!question) {
        return res.status(404).json({
          success: false,
          message: 'Question not found'
        });
      }

      const statistics = {
        usageCount: question.usageCount,
        totalAttempts: question.totalAttempts,
        correctAttempts: question.correctAttempts,
        successRate: question.successRate,
        averageScore: question.averageScore,
        difficulty: question.difficulty,
        calculatedDifficulty: question.calculatedDifficulty,
        lastUsedAt: question.lastUsedAt
      };

      res.json({
        success: true,
        data: statistics
      });

    } catch (error) {
      console.error('Error fetching question statistics:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching question statistics',
        error: error.message
      });
    }
  }
);

// Bulk import questions
router.post('/bulk-import',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Please upload a file'
        });
      }

      // TODO: Implement CSV/Excel parsing logic
      // For now, return a placeholder response

      res.json({
        success: true,
        message: 'Bulk import feature is under development',
        file: req.file.originalname
      });

    } catch (error) {
      console.error('Error bulk importing questions:', error);
      res.status(500).json({
        success: false,
        message: 'Error bulk importing questions',
        error: error.message
      });
    }
  }
);

module.exports = router;