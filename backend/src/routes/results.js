const express = require('express');
const router = express.Router();
const ExamResult = require('../models/ExamResult');
const Exam = require('../models/Exam');
const Student = require('../models/Student');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');
const { body, param, query, validationResult } = require('express-validator');
const gradeCalculator = require('../utils/gradeCalculator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const csv = require('csv-parse');
const xlsx = require('xlsx');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/results');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'results-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /csv|xlsx|xls/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());

    if (extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV and Excel files are allowed.'));
    }
  }
});

// Validation rules
const resultValidationRules = () => [
  body('student').isMongoId().withMessage('Valid student ID is required'),
  body('obtainedMarks').isFloat({ min: 0 }).withMessage('Obtained marks must be non-negative'),
  body('totalMarks').optional().isFloat({ min: 1 }).withMessage('Total marks must be at least 1'),
  body('attendanceStatus').optional().isIn(['present', 'absent', 'late']).withMessage('Invalid attendance status'),
];

// Add/Update exam results for a single student
router.post('/exams/:examId/results',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  param('examId').isMongoId().withMessage('Invalid exam ID'),
  resultValidationRules(),
  validateRequest,
  async (req, res) => {
    const session = await ExamResult.startSession();
    session.startTransaction();

    try {
      // Verify exam exists and belongs to organization
      const exam = await Exam.findOne({
        _id: req.params.examId,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!exam) {
        await session.abortTransaction();
        return res.status(404).json({
          success: false,
          message: 'Exam not found'
        });
      }

      // Check permissions
      if (req.user.role === 'teacher' &&
          exam.examiner.toString() !== req.user.userId) {
        await session.abortTransaction();
        return res.status(403).json({
          success: false,
          message: 'You can only manage results for your own exams'
        });
      }

      // Verify student exists
      const student = await Student.findOne({
        _id: req.body.student,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!student) {
        await session.abortTransaction();
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      // Validate marks
      const totalMarks = req.body.totalMarks || exam.totalMarks;
      const validation = gradeCalculator.validateMarks(req.body.obtainedMarks, totalMarks);

      if (!validation.isValid) {
        await session.abortTransaction();
        return res.status(400).json({
          success: false,
          message: 'Invalid marks',
          errors: validation.errors
        });
      }

      // Calculate percentage and grade
      const percentage = gradeCalculator.calculatePercentage(req.body.obtainedMarks, totalMarks);
      const gradeInfo = gradeCalculator.calculateGrade(percentage, exam.gradeRanges);
      const status = gradeCalculator.determinePassStatus(
        percentage,
        (exam.passingMarks / exam.totalMarks) * 100
      );

      // Check if result already exists
      let result = await ExamResult.findOne({
        exam: req.params.examId,
        student: req.body.student,
        isActive: true
      }).session(session);

      if (result) {
        // Update existing result
        result.obtainedMarks = req.body.obtainedMarks;
        result.totalMarks = totalMarks;
        result.percentage = percentage;
        result.grade = gradeInfo.grade;
        result.gpa = gradeInfo.gpa;
        result.status = status;
        result.attendanceStatus = req.body.attendanceStatus || result.attendanceStatus;
        result.remarks = req.body.remarks || result.remarks;
        result.teacherComments = req.body.teacherComments || result.teacherComments;
        result.evaluatedBy = req.user.userId;
        result.evaluatedAt = new Date();
        result.metadata.updatedBy = req.user.userId;

        // Process answers if provided
        if (req.body.answers) {
          result.answers = req.body.answers;
        }

        // Process section-wise marks if provided
        if (req.body.sectionWiseMarks) {
          result.sectionWiseMarks = req.body.sectionWiseMarks;
        }

        await result.save({ session });
      } else {
        // Create new result
        const resultData = {
          organization: req.user.organizationId,
          exam: req.params.examId,
          student: req.body.student,
          rollNumber: student.rollNumber,
          obtainedMarks: req.body.obtainedMarks,
          totalMarks: totalMarks,
          percentage,
          grade: gradeInfo.grade,
          gpa: gradeInfo.gpa,
          status,
          attendanceStatus: req.body.attendanceStatus || 'present',
          submittedAt: new Date(),
          answers: req.body.answers || [],
          sectionWiseMarks: req.body.sectionWiseMarks || [],
          remarks: req.body.remarks,
          teacherComments: req.body.teacherComments,
          evaluatedBy: req.user.userId,
          evaluatedAt: new Date(),
          metadata: {
            createdBy: req.user.userId
          }
        };

        result = new ExamResult(resultData);
        await result.save({ session });
      }

      await session.commitTransaction();

      // Populate for response
      const populatedResult = await ExamResult.findById(result._id)
        .populate('student', 'name rollNumber')
        .populate('exam', 'name subject')
        .populate('evaluatedBy', 'name');

      res.status(result.isNew ? 201 : 200).json({
        success: true,
        message: `Result ${result.isNew ? 'added' : 'updated'} successfully`,
        data: populatedResult
      });

    } catch (error) {
      await session.abortTransaction();
      console.error('Error saving result:', error);
      res.status(500).json({
        success: false,
        message: 'Error saving result',
        error: error.message
      });
    } finally {
      session.endSession();
    }
  }
);

// Get exam results
router.get('/exams/:examId/results',
  authenticateToken,
  param('examId').isMongoId().withMessage('Invalid exam ID'),
  validateRequest,
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 50,
        sortBy = 'percentage',
        sortOrder = 'desc',
        status,
        search
      } = req.query;

      // Verify exam exists
      const exam = await Exam.findOne({
        _id: req.params.examId,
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
      if (req.user.role === 'student') {
        // Students can only see their own results if published
        if (!exam.resultPublished) {
          return res.status(403).json({
            success: false,
            message: 'Results not yet published'
          });
        }

        const student = await Student.findOne({ user: req.user.userId });
        if (!student) {
          return res.status(404).json({
            success: false,
            message: 'Student profile not found'
          });
        }

        const result = await ExamResult.findOne({
          exam: req.params.examId,
          student: student._id,
          isActive: true
        })
          .populate('student', 'name rollNumber')
          .populate('exam', 'name subject totalMarks');

        return res.json({
          success: true,
          data: result ? [result] : [],
          pagination: {
            page: 1,
            limit: 1,
            total: result ? 1 : 0,
            pages: 1
          }
        });
      }

      // Teachers and admins can see all results
      if (req.user.role === 'teacher' &&
          exam.examiner.toString() !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'You can only view results for your own exams'
        });
      }

      // Build filter
      const filter = {
        exam: req.params.examId,
        isActive: true
      };

      if (status) filter.status = status;

      // Search filter
      if (search) {
        // Need to get student IDs that match search
        const students = await Student.find({
          organization: req.user.organizationId,
          $or: [
            { name: new RegExp(search, 'i') },
            { rollNumber: new RegExp(search, 'i') }
          ]
        }).select('_id');

        filter.student = { $in: students.map(s => s._id) };
      }

      // Pagination
      const skip = (page - 1) * limit;
      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

      // Execute query
      const [results, total] = await Promise.all([
        ExamResult.find(filter)
          .populate('student', 'name rollNumber email class')
          .populate('evaluatedBy', 'name')
          .populate('verifiedBy', 'name')
          .sort(sortOptions)
          .skip(skip)
          .limit(parseInt(limit)),
        ExamResult.countDocuments(filter)
      ]);

      // Calculate statistics
      const statistics = await ExamResult.getExamStatistics(req.params.examId);

      res.json({
        success: true,
        data: results,
        statistics,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching results:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching results',
        error: error.message
      });
    }
  }
);

// Bulk import results
router.post('/exams/:examId/results/bulk',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  param('examId').isMongoId().withMessage('Invalid exam ID'),
  upload.single('file'),
  validateRequest,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Please upload a file'
        });
      }

      // Verify exam exists
      const exam = await Exam.findOne({
        _id: req.params.examId,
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
          message: 'You can only import results for your own exams'
        });
      }

      const filePath = req.file.path;
      const fileExt = path.extname(req.file.originalname).toLowerCase();
      let data = [];

      // Parse file based on extension
      if (fileExt === '.csv') {
        // Parse CSV
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const parser = csv.parse({
          columns: true,
          skip_empty_lines: true,
          trim: true
        });

        parser.on('readable', function() {
          let record;
          while (record = parser.read()) {
            data.push(record);
          }
        });

        await new Promise((resolve, reject) => {
          parser.on('error', reject);
          parser.on('end', resolve);
          parser.write(fileContent);
          parser.end();
        });

      } else if (fileExt === '.xlsx' || fileExt === '.xls') {
        // Parse Excel
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        data = xlsx.utils.sheet_to_json(worksheet);
      }

      // Process and validate data
      const results = [];
      const errors = [];

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const rowNumber = i + 2; // +2 because of header and 0-index

        try {
          // Find student by roll number or email
          const student = await Student.findOne({
            organization: req.user.organizationId,
            $or: [
              { rollNumber: row.rollNumber || row['Roll Number'] },
              { email: row.email || row['Email'] }
            ],
            isActive: true
          });

          if (!student) {
            errors.push({
              row: rowNumber,
              error: `Student not found: ${row.rollNumber || row.email}`
            });
            continue;
          }

          // Parse marks
          const obtainedMarks = parseFloat(row.obtainedMarks || row['Obtained Marks'] || row.marks);
          const totalMarks = parseFloat(row.totalMarks || row['Total Marks']) || exam.totalMarks;

          // Validate marks
          const validation = gradeCalculator.validateMarks(obtainedMarks, totalMarks);
          if (!validation.isValid) {
            errors.push({
              row: rowNumber,
              error: validation.errors.join(', ')
            });
            continue;
          }

          // Calculate percentage and grade
          const percentage = gradeCalculator.calculatePercentage(obtainedMarks, totalMarks);
          const gradeInfo = gradeCalculator.calculateGrade(percentage, exam.gradeRanges);
          const status = gradeCalculator.determinePassStatus(
            percentage,
            (exam.passingMarks / exam.totalMarks) * 100
          );

          results.push({
            organization: req.user.organizationId,
            exam: req.params.examId,
            student: student._id,
            rollNumber: student.rollNumber,
            obtainedMarks,
            totalMarks,
            percentage,
            grade: gradeInfo.grade,
            gpa: gradeInfo.gpa,
            status,
            attendanceStatus: row.attendanceStatus || row['Attendance'] || 'present',
            remarks: row.remarks || row['Remarks'],
            evaluatedBy: req.user.userId,
            evaluatedAt: new Date(),
            metadata: {
              createdBy: req.user.userId
            }
          });

        } catch (error) {
          errors.push({
            row: rowNumber,
            error: error.message
          });
        }
      }

      // Clean up uploaded file
      fs.unlinkSync(filePath);

      if (results.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No valid results to import',
          errors
        });
      }

      // Bulk upsert results
      const bulkOps = results.map(result => ({
        updateOne: {
          filter: {
            exam: result.exam,
            student: result.student
          },
          update: { $set: result },
          upsert: true
        }
      }));

      const bulkResult = await ExamResult.bulkWrite(bulkOps);

      res.json({
        success: true,
        message: 'Results imported successfully',
        summary: {
          total: data.length,
          successful: results.length,
          failed: errors.length,
          inserted: bulkResult.upsertedCount,
          updated: bulkResult.modifiedCount
        },
        errors: errors.length > 0 ? errors : undefined
      });

    } catch (error) {
      console.error('Error importing results:', error);

      // Clean up file if it exists
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      res.status(500).json({
        success: false,
        message: 'Error importing results',
        error: error.message
      });
    }
  }
);

// Get exam analytics
router.get('/exams/:examId/analytics',
  authenticateToken,
  param('examId').isMongoId().withMessage('Invalid exam ID'),
  validateRequest,
  async (req, res) => {
    try {
      // Verify exam exists
      const exam = await Exam.findOne({
        _id: req.params.examId,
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
          message: 'You can only view analytics for your own exams'
        });
      }

      // Get all results for the exam
      const results = await ExamResult.find({
        exam: req.params.examId,
        isActive: true,
        status: { $in: ['pass', 'fail'] }
      }).populate('student', 'name class');

      if (results.length === 0) {
        return res.json({
          success: true,
          message: 'No results available for analytics',
          data: {}
        });
      }

      // Calculate basic statistics
      const basicStats = await ExamResult.getExamStatistics(req.params.examId);

      // Calculate grade distribution
      const gradeDistribution = gradeCalculator.calculateGradeDistribution(
        results.map(r => ({
          percentage: r.percentage,
          grade: r.grade
        })),
        exam.gradeRanges
      );

      // Calculate percentile distribution
      const percentiles = {
        '90th': 0,
        '75th': 0,
        '50th': 0,
        '25th': 0,
        '10th': 0
      };

      const sortedPercentages = results
        .map(r => r.percentage)
        .sort((a, b) => b - a);

      if (sortedPercentages.length > 0) {
        percentiles['90th'] = sortedPercentages[Math.floor(sortedPercentages.length * 0.1)] || 0;
        percentiles['75th'] = sortedPercentages[Math.floor(sortedPercentages.length * 0.25)] || 0;
        percentiles['50th'] = gradeCalculator.calculateMedian(sortedPercentages);
        percentiles['25th'] = sortedPercentages[Math.floor(sortedPercentages.length * 0.75)] || 0;
        percentiles['10th'] = sortedPercentages[Math.floor(sortedPercentages.length * 0.9)] || 0;
      }

      // Calculate performance by attendance status
      const attendanceAnalysis = {
        present: { count: 0, avgPercentage: 0, passRate: 0 },
        absent: { count: 0, avgPercentage: 0, passRate: 0 },
        late: { count: 0, avgPercentage: 0, passRate: 0 }
      };

      results.forEach(result => {
        const status = result.attendanceStatus || 'present';
        if (!attendanceAnalysis[status]) {
          attendanceAnalysis[status] = { count: 0, avgPercentage: 0, passRate: 0 };
        }
        attendanceAnalysis[status].count++;
      });

      // Calculate averages for each attendance status
      for (const status in attendanceAnalysis) {
        if (attendanceAnalysis[status].count > 0) {
          const statusResults = results.filter(r =>
            (r.attendanceStatus || 'present') === status
          );

          attendanceAnalysis[status].avgPercentage =
            gradeCalculator.calculateClassAverage(statusResults);

          const passCount = statusResults.filter(r => r.status === 'pass').length;
          attendanceAnalysis[status].passRate =
            Math.round((passCount / statusResults.length) * 100);
        }
      }

      // Top performers
      const topPerformers = results
        .sort((a, b) => b.percentage - a.percentage)
        .slice(0, 10)
        .map(r => ({
          student: r.student.name,
          rollNumber: r.rollNumber,
          percentage: r.percentage,
          grade: r.grade,
          rank: r.rank
        }));

      // Bottom performers (for remedial support)
      const bottomPerformers = results
        .filter(r => r.status === 'fail')
        .sort((a, b) => a.percentage - b.percentage)
        .slice(0, 10)
        .map(r => ({
          student: r.student.name,
          rollNumber: r.rollNumber,
          percentage: r.percentage,
          grade: r.grade
        }));

      // Standard deviation
      const standardDeviation = gradeCalculator.calculateStandardDeviation(
        results.map(r => r.percentage)
      );

      const analytics = {
        basicStatistics: basicStats,
        gradeDistribution,
        percentiles,
        standardDeviation: Math.round(standardDeviation * 100) / 100,
        attendanceAnalysis,
        topPerformers,
        bottomPerformers,
        examDetails: {
          name: exam.name,
          subject: exam.subject,
          type: exam.type,
          totalMarks: exam.totalMarks,
          passingMarks: exam.passingMarks,
          examDate: exam.examDate
        }
      };

      res.json({
        success: true,
        data: analytics
      });

    } catch (error) {
      console.error('Error fetching analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching analytics',
        error: error.message
      });
    }
  }
);

// Verify result
router.post('/results/:id/verify',
  authenticateToken,
  authorizeRoles(['admin']),
  param('id').isMongoId().withMessage('Invalid result ID'),
  body('remarks').optional().trim().isLength({ max: 500 }),
  validateRequest,
  async (req, res) => {
    try {
      const result = await ExamResult.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Result not found'
        });
      }

      if (result.isVerified) {
        return res.status(400).json({
          success: false,
          message: 'Result is already verified'
        });
      }

      await result.verify(req.user.userId, req.body.remarks);

      res.json({
        success: true,
        message: 'Result verified successfully',
        data: result
      });

    } catch (error) {
      console.error('Error verifying result:', error);
      res.status(500).json({
        success: false,
        message: 'Error verifying result',
        error: error.message
      });
    }
  }
);

// Request reevaluation (student)
router.post('/results/:id/request-reevaluation',
  authenticateToken,
  param('id').isMongoId().withMessage('Invalid result ID'),
  body('reason').notEmpty().trim().isLength({ max: 1000 }).withMessage('Reason is required'),
  validateRequest,
  async (req, res) => {
    try {
      // Find student
      const student = await Student.findOne({ user: req.user.userId });
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student profile not found'
        });
      }

      // Find result
      const result = await ExamResult.findOne({
        _id: req.params.id,
        student: student._id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Result not found'
        });
      }

      if (!result.publishedToStudent) {
        return res.status(400).json({
          success: false,
          message: 'Result not yet published'
        });
      }

      if (result.reevaluationRequested) {
        return res.status(400).json({
          success: false,
          message: 'Reevaluation already requested'
        });
      }

      await result.requestReevaluation(req.body.reason);

      res.json({
        success: true,
        message: 'Reevaluation requested successfully',
        data: result
      });

    } catch (error) {
      console.error('Error requesting reevaluation:', error);
      res.status(500).json({
        success: false,
        message: 'Error requesting reevaluation',
        error: error.message
      });
    }
  }
);

// Process reevaluation
router.post('/results/:id/process-reevaluation',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  param('id').isMongoId().withMessage('Invalid result ID'),
  body('newMarks').isFloat({ min: 0 }).withMessage('New marks must be non-negative'),
  body('remarks').optional().trim().isLength({ max: 500 }),
  validateRequest,
  async (req, res) => {
    try {
      const result = await ExamResult.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      }).populate('exam');

      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Result not found'
        });
      }

      if (!result.reevaluationRequested) {
        return res.status(400).json({
          success: false,
          message: 'No reevaluation request found'
        });
      }

      if (result.reevaluationStatus === 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Reevaluation already completed'
        });
      }

      // Validate new marks
      const validation = gradeCalculator.validateMarks(req.body.newMarks, result.totalMarks);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          message: 'Invalid marks',
          errors: validation.errors
        });
      }

      // Complete reevaluation
      await result.completeReevaluation(
        req.user.userId,
        req.body.newMarks,
        req.body.remarks
      );

      // Recalculate grade
      await result.calculateGrade();

      res.json({
        success: true,
        message: 'Reevaluation completed successfully',
        data: result
      });

    } catch (error) {
      console.error('Error processing reevaluation:', error);
      res.status(500).json({
        success: false,
        message: 'Error processing reevaluation',
        error: error.message
      });
    }
  }
);

// Get student's all results
router.get('/students/:studentId/results',
  authenticateToken,
  param('studentId').isMongoId().withMessage('Invalid student ID'),
  validateRequest,
  async (req, res) => {
    try {
      // Verify access permissions
      if (req.user.role === 'student') {
        const student = await Student.findOne({ user: req.user.userId });
        if (!student || student._id.toString() !== req.params.studentId) {
          return res.status(403).json({
            success: false,
            message: 'You can only view your own results'
          });
        }
      }

      const {
        page = 1,
        limit = 20,
        academicYear,
        term,
        subject,
        examType
      } = req.query;

      // Build filter
      const filter = {
        student: req.params.studentId,
        organization: req.user.organizationId,
        isActive: true
      };

      // Only show published results to students
      if (req.user.role === 'student') {
        filter.publishedToStudent = true;
      }

      // Get exams that match filters
      const examFilter = {};
      if (academicYear) examFilter.academicYear = academicYear;
      if (term) examFilter.term = term;
      if (subject) examFilter.subject = new RegExp(subject, 'i');
      if (examType) examFilter.type = examType;

      const exams = await Exam.find({
        ...examFilter,
        organization: req.user.organizationId,
        isActive: true
      }).select('_id');

      filter.exam = { $in: exams.map(e => e._id) };

      // Pagination
      const skip = (page - 1) * limit;

      // Execute query
      const [results, total] = await Promise.all([
        ExamResult.find(filter)
          .populate('exam', 'name subject type academicYear term totalMarks examDate')
          .populate('evaluatedBy', 'name')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit)),
        ExamResult.countDocuments(filter)
      ]);

      // Calculate overall statistics
      let overallStats = null;
      if (results.length > 0) {
        const percentages = results.map(r => r.percentage).filter(p => p !== undefined);
        overallStats = {
          totalExams: total,
          averagePercentage: gradeCalculator.calculateClassAverage(
            results.map(r => ({ percentage: r.percentage }))
          ),
          highestPercentage: Math.max(...percentages),
          lowestPercentage: Math.min(...percentages),
          passCount: results.filter(r => r.status === 'pass').length,
          failCount: results.filter(r => r.status === 'fail').length
        };
      }

      res.json({
        success: true,
        data: results,
        statistics: overallStats,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching student results:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching student results',
        error: error.message
      });
    }
  }
);

// Export results to CSV/Excel
router.get('/exams/:examId/results/export',
  authenticateToken,
  authorizeRoles(['admin', 'teacher']),
  param('examId').isMongoId().withMessage('Invalid exam ID'),
  query('format').optional().isIn(['csv', 'xlsx']).withMessage('Invalid format'),
  validateRequest,
  async (req, res) => {
    try {
      const format = req.query.format || 'csv';

      // Verify exam exists
      const exam = await Exam.findOne({
        _id: req.params.examId,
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
          message: 'You can only export results for your own exams'
        });
      }

      // Get all results
      const results = await ExamResult.find({
        exam: req.params.examId,
        isActive: true
      })
        .populate('student', 'name rollNumber email')
        .sort({ rollNumber: 1 });

      // Prepare data for export
      const exportData = results.map(r => ({
        'Roll Number': r.rollNumber,
        'Student Name': r.student?.name || '',
        'Email': r.student?.email || '',
        'Obtained Marks': r.obtainedMarks,
        'Total Marks': r.totalMarks,
        'Percentage': r.percentage,
        'Grade': r.grade,
        'Status': r.status,
        'Attendance': r.attendanceStatus,
        'Rank': r.rank || '',
        'Remarks': r.remarks || '',
        'Teacher Comments': r.teacherComments || ''
      }));

      if (format === 'xlsx') {
        // Create Excel workbook
        const ws = xlsx.utils.json_to_sheet(exportData);
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, 'Results');

        // Write to buffer
        const buffer = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=results-${exam.name}-${Date.now()}.xlsx`);
        res.send(buffer);

      } else {
        // Create CSV
        const csvHeader = Object.keys(exportData[0] || {}).join(',');
        const csvRows = exportData.map(row =>
          Object.values(row).map(val =>
            typeof val === 'string' && val.includes(',') ? `"${val}"` : val
          ).join(',')
        );
        const csvContent = [csvHeader, ...csvRows].join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=results-${exam.name}-${Date.now()}.csv`);
        res.send(csvContent);
      }

    } catch (error) {
      console.error('Error exporting results:', error);
      res.status(500).json({
        success: false,
        message: 'Error exporting results',
        error: error.message
      });
    }
  }
);

module.exports = router;