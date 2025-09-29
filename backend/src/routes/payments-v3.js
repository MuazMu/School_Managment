const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const multer = require('multer');
const path = require('path');

// Controllers and services
const paymentController = require('../controllers/paymentController');

// Middleware
const { authMiddleware, roleMiddleware, permissionMiddleware } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/temp/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['csv', 'xlsx', 'xls'];
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');

    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV and Excel files are allowed'), false);
    }
  }
});

// Apply authentication to all routes
router.use(authMiddleware);

// ==================== PAYMENT CRUD OPERATIONS ====================

/**
 * @route   GET /api/payments/v3
 * @desc    Get payments list with filters and pagination
 * @access  Private (All authenticated users)
 */
router.get('/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('studentId').optional().isMongoId(),
    query('status').optional().isIn(['pending', 'completed', 'failed', 'cancelled', 'refunded', 'partial']),
    query('paymentMethod').optional().isIn(['cash', 'cheque', 'bank_transfer', 'online', 'card', 'upi', 'wallet']),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('academicYear').optional(),
    query('branchId').optional()
  ],
  paymentController.getPayments
);

/**
 * @route   GET /api/payments/v3/:id
 * @desc    Get payment details by ID
 * @access  Private
 */
router.get('/:id',
  [
    param('id').isMongoId().withMessage('Invalid payment ID')
  ],
  paymentController.getPaymentById
);

/**
 * @route   POST /api/payments/v3
 * @desc    Create new payment
 * @access  Private (Admin, Staff)
 */
router.post('/',
  [
    roleMiddleware(['super_admin', 'admin', 'staff']),
    body('studentId').isMongoId().withMessage('Valid student ID required'),
    body('feeCategories').isArray({ min: 1 }).withMessage('At least one fee category required'),
    body('feeCategories.*.feeCategoryId').isMongoId().withMessage('Valid fee category ID required'),
    body('feeCategories.*.amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    body('paymentMethod').isIn(['cash', 'cheque', 'bank_transfer', 'online', 'card', 'upi', 'wallet']),
    body('academicYear').notEmpty().withMessage('Academic year required'),
    body('transactionDetails').optional().isObject(),
    body('remarks').optional().isString().trim()
  ],
  rateLimiter({ windowMs: 1 * 60 * 1000, max: 10 }), // 10 payments per minute
  paymentController.createPayment
);

/**
 * @route   PUT /api/payments/v3/:id
 * @desc    Update payment details
 * @access  Private (Admin)
 */
router.put('/:id',
  [
    roleMiddleware(['super_admin', 'admin']),
    param('id').isMongoId().withMessage('Invalid payment ID'),
    body('remarks').optional().isString().trim(),
    body('tags').optional().isArray(),
    body('transactionDetails').optional().isObject()
  ],
  paymentController.updatePayment
);

/**
 * @route   POST /api/payments/v3/:id/cancel
 * @desc    Cancel a payment
 * @access  Private (Admin)
 */
router.post('/:id/cancel',
  [
    roleMiddleware(['super_admin', 'admin']),
    param('id').isMongoId().withMessage('Invalid payment ID'),
    body('reason').notEmpty().withMessage('Cancellation reason required'),
    body('remarks').optional().isString().trim()
  ],
  paymentController.cancelPayment
);

/**
 * @route   POST /api/payments/v3/:id/refund
 * @desc    Process payment refund
 * @access  Private (Admin)
 */
router.post('/:id/refund',
  [
    roleMiddleware(['super_admin', 'admin']),
    param('id').isMongoId().withMessage('Invalid payment ID'),
    body('amount').isFloat({ min: 0.01 }).withMessage('Refund amount must be greater than 0'),
    body('method').isIn(['cash', 'cheque', 'bank_transfer', 'online']),
    body('reason').notEmpty().withMessage('Refund reason required'),
    body('transactionId').optional().isString()
  ],
  paymentController.processRefund
);

// ==================== ANALYTICS AND REPORTING ====================

/**
 * @route   GET /api/payments/v3/analytics/dashboard
 * @desc    Get payment analytics for dashboard
 * @access  Private
 */
router.get('/analytics/dashboard',
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('branchId').optional(),
    query('academicYear').optional(),
    query('groupBy').optional().isIn(['hour', 'day', 'week', 'month', 'year'])
  ],
  paymentController.getPaymentAnalytics
);

/**
 * @route   GET /api/payments/v3/reports/generate
 * @desc    Generate payment reports
 * @access  Private
 */
router.get('/reports/generate',
  [
    query('reportType').isIn(['summary', 'detailed', 'collection', 'defaulters', 'category-wise', 'student-ledger', 'reconciliation', 'tax']),
    query('format').optional().isIn(['pdf', 'excel', 'csv', 'json']).default('pdf'),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('branchId').optional(),
    query('academicYear').optional(),
    query('studentId').optional().isMongoId(),
    query('feeCategory').optional().isMongoId()
  ],
  paymentController.generateReport
);

/**
 * @route   GET /api/payments/v3/defaulters
 * @desc    Get list of fee defaulters
 * @access  Private (Admin)
 */
router.get('/defaulters/list',
  [
    roleMiddleware(['super_admin', 'admin', 'staff']),
    query('minAmount').optional().isFloat({ min: 0 }),
    query('branchId').optional()
  ],
  paymentController.getDefaulters
);

// ==================== BULK OPERATIONS ====================

/**
 * @route   POST /api/payments/v3/bulk/import
 * @desc    Bulk import payments from CSV/Excel
 * @access  Private (Admin)
 */
router.post('/bulk/import',
  [
    roleMiddleware(['super_admin', 'admin']),
    upload.single('file'),
    body('academicYear').notEmpty().withMessage('Academic year required')
  ],
  paymentController.bulkImportPayments
);

/**
 * @route   GET /api/payments/v3/bulk/template
 * @desc    Download bulk import template
 * @access  Private (Admin)
 */
router.get('/bulk/template',
  roleMiddleware(['super_admin', 'admin']),
  async (req, res) => {
    try {
      const { format = 'excel' } = req.query;
      const bulkImportService = require('../services/bulkImportService');
      const template = await bulkImportService.generateImportTemplate(format);

      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=payment-import-template.csv');
      } else {
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=payment-import-template.xlsx');
      }

      res.send(template);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate template',
        error: error.message
      });
    }
  }
);

// ==================== RECEIPT OPERATIONS ====================

/**
 * @route   GET /api/payments/v3/:id/receipt
 * @desc    Download payment receipt
 * @access  Private
 */
router.get('/:id/receipt',
  [
    param('id').isMongoId().withMessage('Invalid payment ID')
  ],
  paymentController.downloadReceipt
);

/**
 * @route   POST /api/payments/v3/:id/receipt/resend
 * @desc    Resend payment receipt via email
 * @access  Private
 */
router.post('/:id/receipt/resend',
  [
    param('id').isMongoId().withMessage('Invalid payment ID'),
    body('email').optional().isEmail().withMessage('Valid email required')
  ],
  async (req, res) => {
    try {
      const { id } = req.params;
      const { email } = req.body;

      const Payment = require('../models/Payment');
      const { notificationService } = require('../services/notificationService');

      const payment = await Payment.findOne({
        _id: id,
        organizationId: req.user.organizationId
      }).populate('studentId');

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }

      const targetEmail = email || payment.studentId?.userId?.personalInfo?.email;

      if (!targetEmail) {
        return res.status(400).json({
          success: false,
          message: 'No email address available'
        });
      }

      await notificationService.sendPaymentNotification({
        paymentId: payment._id,
        studentId: payment.studentId._id,
        email: targetEmail,
        receiptUrl: payment.receiptDetails.receiptUrl
      });

      res.json({
        success: true,
        message: 'Receipt sent successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to resend receipt',
        error: error.message
      });
    }
  }
);

// ==================== VERIFICATION AND VALIDATION ====================

/**
 * @route   POST /api/payments/v3/verify
 * @desc    Verify payment transaction
 * @access  Private
 */
router.post('/verify',
  [
    body('transactionId').notEmpty().withMessage('Transaction ID required'),
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount required')
  ],
  paymentController.verifyPayment
);

// ==================== FEE CATEGORY MANAGEMENT ====================

/**
 * @route   GET /api/payments/v3/categories
 * @desc    Get fee categories
 * @access  Private
 */
router.get('/categories/list',
  async (req, res) => {
    try {
      const FeeCategory = require('../models/FeeCategory');
      const { branchId, category, isActive = true } = req.query;

      const filter = {
        organizationId: req.user.organizationId,
        isActive: isActive === 'true'
      };

      if (branchId) filter.branchId = branchId;
      if (category) filter.category = category;

      const categories = await FeeCategory.find(filter)
        .sort({ displayOrder: 1, name: 1 })
        .lean();

      res.json({
        success: true,
        data: categories
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch fee categories',
        error: error.message
      });
    }
  }
);

/**
 * @route   POST /api/payments/v3/categories
 * @desc    Create fee category
 * @access  Private (Admin)
 */
router.post('/categories',
  [
    roleMiddleware(['super_admin', 'admin']),
    body('name').notEmpty().trim().withMessage('Category name required'),
    body('category').isIn(['academic', 'transport', 'library', 'laboratory', 'sports', 'hostel', 'uniform', 'books', 'activities', 'examination', 'development', 'admission', 'miscellaneous', 'other']),
    body('amount').isFloat({ min: 0 }).withMessage('Amount must be non-negative'),
    body('frequency').isIn(['one-time', 'monthly', 'quarterly', 'semester', 'annual', 'custom']),
    body('description').optional().trim()
  ],
  async (req, res) => {
    try {
      const FeeCategory = require('../models/FeeCategory');

      const categoryData = {
        ...req.body,
        organizationId: req.user.organizationId,
        branchId: req.body.branchId || req.user.branchId,
        createdBy: req.user.id
      };

      const category = new FeeCategory(categoryData);
      await category.save();

      res.status(201).json({
        success: true,
        message: 'Fee category created successfully',
        data: category
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to create fee category',
        error: error.message
      });
    }
  }
);

/**
 * @route   PUT /api/payments/v3/categories/:id
 * @desc    Update fee category
 * @access  Private (Admin)
 */
router.put('/categories/:id',
  [
    roleMiddleware(['super_admin', 'admin']),
    param('id').isMongoId().withMessage('Invalid category ID'),
    body('name').optional().trim(),
    body('amount').optional().isFloat({ min: 0 }),
    body('isActive').optional().isBoolean()
  ],
  async (req, res) => {
    try {
      const FeeCategory = require('../models/FeeCategory');
      const { id } = req.params;

      const category = await FeeCategory.findOneAndUpdate(
        {
          _id: id,
          organizationId: req.user.organizationId
        },
        {
          ...req.body,
          updatedBy: req.user.id
        },
        { new: true }
      );

      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Fee category not found'
        });
      }

      res.json({
        success: true,
        message: 'Fee category updated successfully',
        data: category
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to update fee category',
        error: error.message
      });
    }
  }
);

/**
 * @route   DELETE /api/payments/v3/categories/:id
 * @desc    Delete (deactivate) fee category
 * @access  Private (Admin)
 */
router.delete('/categories/:id',
  [
    roleMiddleware(['super_admin', 'admin']),
    param('id').isMongoId().withMessage('Invalid category ID')
  ],
  async (req, res) => {
    try {
      const FeeCategory = require('../models/FeeCategory');
      const { id } = req.params;

      const category = await FeeCategory.findOne({
        _id: id,
        organizationId: req.user.organizationId
      });

      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Fee category not found'
        });
      }

      await category.deactivate(req.user.id);

      res.json({
        success: true,
        message: 'Fee category deactivated successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to delete fee category',
        error: error.message
      });
    }
  }
);

// ==================== STUDENT PAYMENT OPERATIONS ====================

/**
 * @route   GET /api/payments/v3/student/:studentId/summary
 * @desc    Get student payment summary
 * @access  Private
 */
router.get('/student/:studentId/summary',
  [
    param('studentId').isMongoId().withMessage('Invalid student ID'),
    query('academicYear').optional()
  ],
  async (req, res) => {
    try {
      const paymentService = require('../services/paymentService');
      const { studentId } = req.params;
      const { academicYear } = req.query;

      const summary = await paymentService.getStudentPaymentSummary(
        studentId,
        academicYear || new Date().getFullYear().toString()
      );

      res.json({
        success: true,
        data: summary
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch student payment summary',
        error: error.message
      });
    }
  }
);

/**
 * @route   GET /api/payments/v3/student/:studentId/pending
 * @desc    Get student pending fees
 * @access  Private
 */
router.get('/student/:studentId/pending',
  [
    param('studentId').isMongoId().withMessage('Invalid student ID'),
    query('academicYear').optional()
  ],
  async (req, res) => {
    try {
      const paymentService = require('../services/paymentService');
      const { studentId } = req.params;
      const { academicYear } = req.query;

      const pendingFees = await paymentService.calculatePendingFees(
        studentId,
        academicYear || new Date().getFullYear().toString()
      );

      res.json({
        success: true,
        data: pendingFees
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to calculate pending fees',
        error: error.message
      });
    }
  }
);

// ==================== REMINDERS AND NOTIFICATIONS ====================

/**
 * @route   POST /api/payments/v3/reminders/generate
 * @desc    Generate payment reminders
 * @access  Private (Admin)
 */
router.post('/reminders/generate',
  [
    roleMiddleware(['super_admin', 'admin']),
    body('minPendingAmount').optional().isFloat({ min: 0 }),
    body('academicYear').optional(),
    body('branchId').optional()
  ],
  async (req, res) => {
    try {
      const paymentService = require('../services/paymentService');

      const reminders = await paymentService.generatePaymentReminders({
        organizationId: req.user.organizationId,
        branchId: req.body.branchId || req.user.branchId,
        minPendingAmount: req.body.minPendingAmount,
        academicYear: req.body.academicYear || new Date().getFullYear().toString()
      });

      res.json({
        success: true,
        message: `Generated ${reminders.length} payment reminders`,
        data: reminders
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate payment reminders',
        error: error.message
      });
    }
  }
);

/**
 * @route   POST /api/payments/v3/reminders/send
 * @desc    Send payment reminders
 * @access  Private (Admin)
 */
router.post('/reminders/send',
  [
    roleMiddleware(['super_admin', 'admin']),
    body('reminderIds').isArray().withMessage('Reminder IDs required'),
    body('method').isIn(['email', 'sms', 'both']).withMessage('Valid notification method required')
  ],
  async (req, res) => {
    try {
      const { notificationService } = require('../services/notificationService');
      const { reminderIds, method } = req.body;

      const results = await notificationService.sendBulkPaymentReminders(
        reminderIds,
        method
      );

      res.json({
        success: true,
        message: 'Reminders sent successfully',
        data: results
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to send reminders',
        error: error.message
      });
    }
  }
);

// ==================== ONLINE PAYMENT INTEGRATION ====================

/**
 * @route   POST /api/payments/v3/online/initiate
 * @desc    Initiate online payment
 * @access  Private
 */
router.post('/online/initiate',
  [
    body('studentId').isMongoId().withMessage('Valid student ID required'),
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    body('feeCategories').isArray({ min: 1 }).withMessage('Fee categories required'),
    body('gateway').isIn(['razorpay', 'paytm', 'stripe']).withMessage('Valid payment gateway required')
  ],
  async (req, res) => {
    try {
      // This would integrate with actual payment gateway
      res.json({
        success: true,
        message: 'Online payment initiated',
        data: {
          orderId: `ORD-${Date.now()}`,
          gateway: req.body.gateway,
          amount: req.body.amount
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to initiate online payment',
        error: error.message
      });
    }
  }
);

/**
 * @route   POST /api/payments/v3/online/callback
 * @desc    Handle online payment callback
 * @access  Public (with signature verification)
 */
router.post('/online/callback',
  async (req, res) => {
    try {
      const paymentService = require('../services/paymentService');

      const result = await paymentService.processOnlinePaymentCallback(req.body);

      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to process payment callback',
        error: error.message
      });
    }
  }
);

// ==================== FORECASTING AND PREDICTIONS ====================

/**
 * @route   GET /api/payments/v3/analytics/forecast
 * @desc    Get payment forecast
 * @access  Private (Admin)
 */
router.get('/analytics/forecast',
  [
    roleMiddleware(['super_admin', 'admin']),
    query('months').optional().isInt({ min: 1, max: 12 }).default(3)
  ],
  async (req, res) => {
    try {
      const paymentAnalyticsService = require('../services/paymentAnalyticsService');
      const { months } = req.query;

      const forecast = await paymentAnalyticsService.getPaymentForecast(
        req.user.organizationId,
        parseInt(months)
      );

      res.json({
        success: true,
        data: forecast
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate payment forecast',
        error: error.message
      });
    }
  }
);

// ==================== ERROR HANDLER ====================

// Error handling middleware
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'FILE_TOO_LARGE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Maximum size is 10MB'
      });
    }
    return res.status(400).json({
      success: false,
      message: 'File upload error',
      error: error.message
    });
  }

  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: error.message
  });
});

module.exports = router;