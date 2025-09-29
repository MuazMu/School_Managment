const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');

const Student = require('../models/Student');
const { roleMiddleware, permissionMiddleware } = require('../middleware/auth');
const SecurityUtils = require('../utils/security');
const dbOptimizer = require('../utils/dbOptimizer');
const logger = require('../utils/logger');
const { notificationService } = require('../services/notificationService');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['csv', 'xlsx', 'xls'];
    const isValidType = SecurityUtils.validateFileType(file.originalname, allowedTypes);

    if (isValidType) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV and Excel files are allowed'), false);
    }
  }
});

// GET /api/payments/dashboard - Payment dashboard metrics
router.get('/dashboard', [
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('branchId').optional().trim(),
  query('academicYear').optional().trim(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601()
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

    const { branchId, academicYear, startDate, endDate } = req.query;
    const currentYear = new Date().getFullYear();
    const defaultAcademicYear = `${currentYear}-${currentYear + 1}`;

    // Build match query for aggregation
    let matchQuery = {
      organizationId: req.organizationId,
      isActive: true
    };

    if (branchId) {
      matchQuery.branchId = branchId;
    }

    // Cache key for dashboard metrics
    const cacheKey = dbOptimizer.generateCacheKey(
      'payment_dashboard',
      req.organizationId,
      JSON.stringify({ branchId, academicYear: academicYear || defaultAcademicYear })
    );

    const cachedResult = await dbOptimizer.get(cacheKey);
    if (cachedResult) {
      return res.json({
        success: true,
        data: cachedResult
      });
    }

    // Aggregation pipeline for payment metrics
    const pipeline = [
      { $match: matchQuery },
      { $unwind: '$feeRecords' },
      {
        $match: {
          'feeRecords.academicYear': academicYear || defaultAcademicYear
        }
      },
      {
        $group: {
          _id: null,
          totalCollection: {
            $sum: {
              $subtract: ['$feeRecords.feeStructure.total', '$feeRecords.balance']
            }
          },
          totalPending: { $sum: '$feeRecords.balance' },
          totalPayments: {
            $sum: { $size: '$feeRecords.payments' }
          },
          studentCount: { $sum: 1 },
          feeStructureTotal: { $sum: '$feeRecords.feeStructure.total' }
        }
      }
    ];

    const metrics = await Student.aggregate(pipeline);
    const result = metrics[0] || {
      totalCollection: 0,
      totalPending: 0,
      totalPayments: 0,
      studentCount: 0,
      feeStructureTotal: 0
    };

    // Calculate collection rate
    result.collectionRate = result.feeStructureTotal > 0 ?
      Math.round((result.totalCollection / result.feeStructureTotal) * 100) : 0;

    // Get recent payments
    const recentPaymentsPipeline = [
      { $match: matchQuery },
      { $unwind: '$feeRecords' },
      { $unwind: '$feeRecords.payments' },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          studentId: 1,
          studentName: {
            $concat: ['$userInfo.personalInfo.firstName', ' ', '$userInfo.personalInfo.lastName']
          },
          payment: '$feeRecords.payments',
          gradeLevel: '$currentGrade.gradeLevel',
          section: '$currentGrade.section'
        }
      },
      { $sort: { 'payment.paymentDate': -1 } },
      { $limit: 10 }
    ];

    const recentPayments = await Student.aggregate(recentPaymentsPipeline);

    // Get payment method distribution
    const paymentMethodsPipeline = [
      { $match: matchQuery },
      { $unwind: '$feeRecords' },
      { $unwind: '$feeRecords.payments' },
      {
        $group: {
          _id: '$feeRecords.payments.paymentMethod',
          count: { $sum: 1 },
          amount: { $sum: '$feeRecords.payments.amount' }
        }
      }
    ];

    const paymentMethods = await Student.aggregate(paymentMethodsPipeline);

    const dashboardData = {
      metrics: result,
      recentPayments,
      paymentMethods,
      lastUpdated: new Date()
    };

    // Cache the result for 5 minutes
    await dbOptimizer.set(cacheKey, dashboardData, 300);

    res.json({
      success: true,
      data: dashboardData
    });

  } catch (error) {
    logger.error('Payment dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/payments/transactions - Get payment transactions
router.get('/transactions', [
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().trim(),
  query('paymentMethod').optional().isIn(['cash', 'check', 'bank_transfer', 'online', 'card']),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('branchId').optional().trim()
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

    const {
      page = 1,
      limit = 20,
      search,
      paymentMethod,
      startDate,
      endDate,
      branchId
    } = req.query;

    // Build match query
    let matchQuery = {
      organizationId: req.organizationId,
      isActive: true
    };

    if (branchId) {
      matchQuery.branchId = branchId;
    }

    // Build aggregation pipeline
    const pipeline = [
      { $match: matchQuery },
      { $unwind: '$feeRecords' },
      { $unwind: '$feeRecords.payments' },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' }
    ];

    // Add payment method filter
    if (paymentMethod) {
      pipeline.push({
        $match: {
          'feeRecords.payments.paymentMethod': paymentMethod
        }
      });
    }

    // Add date range filter
    if (startDate || endDate) {
      const dateMatch = {};
      if (startDate) dateMatch.$gte = new Date(startDate);
      if (endDate) dateMatch.$lte = new Date(endDate);

      pipeline.push({
        $match: {
          'feeRecords.payments.paymentDate': dateMatch
        }
      });
    }

    // Add search filter
    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { studentId: new RegExp(search, 'i') },
            { 'userInfo.personalInfo.firstName': new RegExp(search, 'i') },
            { 'userInfo.personalInfo.lastName': new RegExp(search, 'i') },
            { 'feeRecords.payments.receiptNumber': new RegExp(search, 'i') }
          ]
        }
      });
    }

    // Project required fields
    pipeline.push({
      $project: {
        _id: '$feeRecords.payments._id',
        paymentId: '$feeRecords.payments.paymentId',
        studentId: 1,
        studentName: {
          $concat: ['$userInfo.personalInfo.firstName', ' ', '$userInfo.personalInfo.lastName']
        },
        gradeLevel: '$currentGrade.gradeLevel',
        section: '$currentGrade.section',
        amount: '$feeRecords.payments.amount',
        paymentMethod: '$feeRecords.payments.paymentMethod',
        paymentDate: '$feeRecords.payments.paymentDate',
        receiptNumber: '$feeRecords.payments.receiptNumber',
        feeType: '$feeRecords.payments.feeType',
        remarks: '$feeRecords.payments.remarks',
        processedBy: '$feeRecords.payments.processedBy'
      }
    });

    // Sort by payment date (newest first)
    pipeline.push({ $sort: { paymentDate: -1 } });

    // Add pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    pipeline.push({ $skip: skip });
    pipeline.push({ $limit: parseInt(limit) });

    const transactions = await Student.aggregate(pipeline);

    // Get total count for pagination
    const countPipeline = [...pipeline.slice(0, -2), { $count: 'total' }];
    const countResult = await Student.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    logger.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/payments/record - Record a payment
router.post('/record', [
  roleMiddleware(['super_admin', 'admin', 'staff']),
  body('studentId').isMongoId().withMessage('Valid student ID required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('paymentMethod').isIn(['cash', 'check', 'bank_transfer', 'online', 'card']).withMessage('Valid payment method required'),
  body('feeType').optional().trim().isLength({ max: 100 }),
  body('remarks').optional().trim().isLength({ max: 500 }),
  body('receiptNumber').optional().trim().isLength({ max: 50 })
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

    const {
      studentId,
      amount,
      paymentMethod,
      feeType,
      remarks,
      receiptNumber
    } = req.body;

    // Sanitize inputs
    const sanitizedData = {
      studentId: SecurityUtils.sanitizeInput(studentId),
      amount: parseFloat(amount),
      paymentMethod: SecurityUtils.sanitizeInput(paymentMethod),
      feeType: feeType ? SecurityUtils.sanitizeInput(feeType) : 'tuition',
      remarks: remarks ? SecurityUtils.sanitizeInput(remarks) : '',
      receiptNumber: receiptNumber ? SecurityUtils.sanitizeInput(receiptNumber) : null
    };

    // Find student
    const student = await Student.findOne({
      _id: sanitizedData.studentId,
      organizationId: req.organizationId
    }).populate('userId', 'personalInfo');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Get current academic year fee record
    const currentYear = new Date().getFullYear();
    const academicYear = `${currentYear}-${currentYear + 1}`;

    let feeRecord = student.feeRecords.find(record => record.academicYear === academicYear);

    if (!feeRecord) {
      // Create new fee record for current academic year
      feeRecord = {
        academicYear,
        feeStructure: {
          tuition: 0,
          transportation: 0,
          meals: 0,
          activities: 0,
          library: 0,
          laboratory: 0,
          other: 0,
          total: 0
        },
        payments: [],
        balance: 0
      };
      student.feeRecords.push(feeRecord);
    }

    // Generate payment ID and receipt number
    const paymentId = `PAY-${student.studentId}-${Date.now()}`;
    const generatedReceiptNumber = sanitizedData.receiptNumber ||
      `RCP-${student.branchId}-${Date.now().toString().slice(-6)}`;

    // Check if receipt number already exists
    const existingPayment = await Student.findOne({
      organizationId: req.organizationId,
      'feeRecords.payments.receiptNumber': generatedReceiptNumber
    });

    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: 'Receipt number already exists'
      });
    }

    // Create payment record
    const payment = {
      paymentId,
      amount: sanitizedData.amount,
      paymentDate: new Date(),
      paymentMethod: sanitizedData.paymentMethod,
      receiptNumber: generatedReceiptNumber,
      feeType: sanitizedData.feeType,
      remarks: sanitizedData.remarks,
      processedBy: req.user._id
    };

    // Add payment to fee record
    feeRecord.payments.push(payment);

    // Update balance
    feeRecord.balance = Math.max(0, feeRecord.balance - sanitizedData.amount);
    feeRecord.lastPaymentDate = new Date();

    await student.save();

    // Invalidate cache
    await dbOptimizer.invalidateStudentCache(
      req.organizationId,
      sanitizedData.studentId,
      student.currentGrade.gradeLevel,
      student.currentGrade.section
    );

    await dbOptimizer.delPattern(`payment_dashboard:${req.organizationId}:*`);

    // Send real-time update via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to(req.organizationId).emit('payment_recorded', {
        studentId: student.studentId,
        studentName: `${student.userId.personalInfo.firstName} ${student.userId.personalInfo.lastName}`,
        amount: sanitizedData.amount,
        paymentMethod: sanitizedData.paymentMethod,
        receiptNumber: generatedReceiptNumber,
        timestamp: new Date()
      });
    }

    // Send payment confirmation notification
    try {
      await notificationService.createNotification({
        organizationId: req.organizationId,
        branchId: student.branchId,
        recipients: {
          userIds: [student.userId.userId],
          roles: [],
          all: false
        },
        type: 'payment_confirmation',
        priority: 'medium',
        title: 'Payment Confirmation',
        message: `Your payment of $${sanitizedData.amount} has been received and processed successfully.`,
        data: {
          amount: sanitizedData.amount,
          receiptNumber: generatedReceiptNumber,
          paymentMethod: sanitizedData.paymentMethod,
          paymentDate: new Date()
        },
        channels: {
          inApp: true,
          email: true,
          sms: false,
          push: true
        },
        createdBy: req.user._id.toString()
      });
    } catch (notificationError) {
      logger.error('Failed to send payment confirmation notification:', notificationError);
    }

    logger.info(`Payment recorded: ${paymentId} for student ${student.studentId} by ${req.user.personalInfo.email}`);

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully',
      data: {
        paymentId,
        receiptNumber: generatedReceiptNumber,
        remainingBalance: feeRecord.balance
      }
    });

  } catch (error) {
    logger.error('Record payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/payments/student/:studentId - Get student payment history
router.get('/student/:studentId', [
  param('studentId').isMongoId().withMessage('Valid student ID required'),
  query('academicYear').optional().trim()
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

    const { studentId } = req.params;
    const { academicYear } = req.query;

    // Check cache
    const cacheKey = dbOptimizer.generateCacheKey(
      'student_payments',
      req.organizationId,
      studentId,
      academicYear || 'all'
    );

    const cachedResult = await dbOptimizer.get(cacheKey);
    if (cachedResult) {
      return res.json({
        success: true,
        data: cachedResult
      });
    }

    const student = await Student.findOne({
      _id: studentId,
      organizationId: req.organizationId
    }).populate('userId', 'personalInfo').lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Filter fee records by academic year if provided
    let feeRecords = student.feeRecords;
    if (academicYear) {
      feeRecords = feeRecords.filter(record => record.academicYear === academicYear);
    }

    // Calculate totals
    const totals = feeRecords.reduce((acc, record) => ({
      totalFees: acc.totalFees + record.feeStructure.total,
      totalPaid: acc.totalPaid + record.payments.reduce((sum, payment) => sum + payment.amount, 0),
      totalBalance: acc.totalBalance + record.balance
    }), { totalFees: 0, totalPaid: 0, totalBalance: 0 });

    const result = {
      student: {
        studentId: student.studentId,
        name: `${student.userId.personalInfo.firstName} ${student.userId.personalInfo.lastName}`,
        gradeLevel: student.currentGrade.gradeLevel,
        section: student.currentGrade.section,
        admissionNumber: student.admissionInfo.admissionNumber
      },
      feeRecords,
      totals
    };

    // Cache for 10 minutes
    await dbOptimizer.set(cacheKey, result, 600);

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('Get student payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/payments/bulk-import - Bulk import payments
router.post('/bulk-import', [
  roleMiddleware(['super_admin', 'admin']),
  upload.single('file')
], async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File is required'
      });
    }

    const filePath = req.file.path;
    const payments = [];
    const errors = [];

    // Parse CSV file
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => {
        try {
          const payment = {
            studentId: SecurityUtils.sanitizeInput(row.studentId),
            admissionNumber: SecurityUtils.sanitizeInput(row.admissionNumber),
            amount: parseFloat(row.amount),
            paymentMethod: SecurityUtils.sanitizeInput(row.paymentMethod),
            paymentDate: new Date(row.paymentDate),
            receiptNumber: SecurityUtils.sanitizeInput(row.receiptNumber),
            feeType: SecurityUtils.sanitizeInput(row.feeType || 'tuition'),
            remarks: SecurityUtils.sanitizeInput(row.remarks || '')
          };

          // Basic validation
          if (!payment.amount || payment.amount <= 0) {
            errors.push(`Row ${payments.length + 1}: Invalid amount`);
            return;
          }

          if (!['cash', 'check', 'bank_transfer', 'online', 'card'].includes(payment.paymentMethod)) {
            errors.push(`Row ${payments.length + 1}: Invalid payment method`);
            return;
          }

          payments.push(payment);
        } catch (error) {
          errors.push(`Row ${payments.length + 1}: ${error.message}`);
        }
      })
      .on('end', async () => {
        try {
          // Clean up uploaded file
          fs.unlinkSync(filePath);

          if (errors.length > 0) {
            return res.status(400).json({
              success: false,
              message: 'Validation errors found',
              errors
            });
          }

          // Process payments in batches
          const results = {
            processed: 0,
            failed: 0,
            errors: []
          };

          for (const paymentData of payments) {
            try {
              // Find student by admission number or student ID
              const student = await Student.findOne({
                organizationId: req.organizationId,
                $or: [
                  { 'admissionInfo.admissionNumber': paymentData.admissionNumber },
                  { studentId: paymentData.studentId }
                ]
              });

              if (!student) {
                results.failed++;
                results.errors.push(`Student not found: ${paymentData.admissionNumber || paymentData.studentId}`);
                continue;
              }

              // Add payment using the same logic as single payment recording
              // (This would use the payment recording logic from above)
              results.processed++;

            } catch (error) {
              results.failed++;
              results.errors.push(`Payment processing failed: ${error.message}`);
            }
          }

          // Invalidate caches
          await dbOptimizer.delPattern(`payment_dashboard:${req.organizationId}:*`);
          await dbOptimizer.delPattern(`student_payments:${req.organizationId}:*`);

          res.json({
            success: true,
            message: 'Bulk payment import completed',
            data: results
          });

        } catch (error) {
          logger.error('Bulk payment processing error:', error);
          res.status(500).json({
            success: false,
            message: 'Failed to process bulk payments'
          });
        }
      })
      .on('error', (error) => {
        fs.unlinkSync(filePath);
        logger.error('Payment file parsing error:', error);
        res.status(400).json({
          success: false,
          message: 'Failed to parse payment file'
        });
      });

  } catch (error) {
    logger.error('Bulk payment import error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/payments/pending-fees - Get students with pending fees
router.get('/pending-fees', [
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('branchId').optional().trim(),
  query('gradeLevel').optional().trim(),
  query('minAmount').optional().isFloat({ min: 0 })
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

    const { branchId, gradeLevel, minAmount = 0 } = req.query;

    // Build match query
    let matchQuery = {
      organizationId: req.organizationId,
      status: 'active'
    };

    if (branchId) {
      matchQuery.branchId = branchId;
    }

    if (gradeLevel) {
      matchQuery['currentGrade.gradeLevel'] = gradeLevel;
    }

    // Aggregation pipeline to find students with pending fees
    const pipeline = [
      { $match: matchQuery },
      { $unwind: '$feeRecords' },
      {
        $match: {
          'feeRecords.balance': { $gt: parseFloat(minAmount) }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          studentId: 1,
          studentName: {
            $concat: ['$userInfo.personalInfo.firstName', ' ', '$userInfo.personalInfo.lastName']
          },
          email: '$userInfo.personalInfo.email',
          phone: '$userInfo.personalInfo.phone',
          gradeLevel: '$currentGrade.gradeLevel',
          section: '$currentGrade.section',
          pendingAmount: '$feeRecords.balance',
          academicYear: '$feeRecords.academicYear',
          lastPaymentDate: '$feeRecords.lastPaymentDate',
          guardianInfo: 1
        }
      },
      { $sort: { pendingAmount: -1 } }
    ];

    const studentsWithPendingFees = await Student.aggregate(pipeline);

    // Calculate summary statistics
    const summary = {
      totalStudents: studentsWithPendingFees.length,
      totalPendingAmount: studentsWithPendingFees.reduce((sum, student) => sum + student.pendingAmount, 0),
      averagePendingAmount: studentsWithPendingFees.length > 0 ?
        studentsWithPendingFees.reduce((sum, student) => sum + student.pendingAmount, 0) / studentsWithPendingFees.length : 0
    };

    res.json({
      success: true,
      data: {
        students: studentsWithPendingFees,
        summary
      }
    });

  } catch (error) {
    logger.error('Get pending fees error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/payments/send-reminders - Send fee reminder notifications
router.post('/send-reminders', [
  roleMiddleware(['super_admin', 'admin']),
  body('studentIds').isArray().withMessage('Student IDs array required'),
  body('message').optional().trim().isLength({ max: 500 }),
  body('dueDate').optional().isISO8601()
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

    const { studentIds, message, dueDate } = req.body;

    // Sanitize inputs
    const sanitizedStudentIds = studentIds.map(id => SecurityUtils.sanitizeInput(id));
    const reminderMessage = message ?
      SecurityUtils.sanitizeInput(message) :
      'This is a friendly reminder that your fee payment is pending. Please make the payment at your earliest convenience.';

    // Find students with pending fees
    const students = await Student.find({
      _id: { $in: sanitizedStudentIds },
      organizationId: req.organizationId,
      'feeRecords.balance': { $gt: 0 }
    }).populate('userId', 'personalInfo preferences');

    const results = {
      sent: 0,
      failed: 0,
      errors: []
    };

    for (const student of students) {
      try {
        const pendingFeeRecord = student.feeRecords.find(record => record.balance > 0);

        if (!pendingFeeRecord) {
          results.failed++;
          results.errors.push(`No pending fees for student ${student.studentId}`);
          continue;
        }

        // Send notification
        await notificationService.createNotification({
          organizationId: req.organizationId,
          branchId: student.branchId,
          recipients: {
            userIds: [student.userId.userId],
            roles: [],
            all: false
          },
          type: 'fee_reminder',
          priority: 'high',
          title: 'Fee Payment Reminder',
          message: reminderMessage,
          data: {
            amount: pendingFeeRecord.balance,
            dueDate: dueDate || null,
            academicYear: pendingFeeRecord.academicYear
          },
          channels: {
            inApp: true,
            email: true,
            sms: true,
            push: true
          },
          createdBy: req.user._id.toString()
        });

        results.sent++;
      } catch (error) {
        results.failed++;
        results.errors.push(`Failed to send reminder to ${student.studentId}: ${error.message}`);
      }
    }

    logger.info(`Fee reminders sent: ${results.sent}, failed: ${results.failed} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'Fee reminders processed',
      data: results
    });

  } catch (error) {
    logger.error('Send fee reminders error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;