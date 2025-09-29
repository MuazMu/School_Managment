const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

// Models
const Payment = require('../models/Payment');
const Student = require('../models/Student');
const User = require('../models/User');
const FeeCategory = require('../models/FeeCategory');
const FeeStructure = require('../models/FeeStructure');
const Organization = require('../models/Organization');

// Middleware and utilities
const { authMiddleware, roleMiddleware, permissionMiddleware } = require('../middleware/auth');
const SecurityUtils = require('../utils/security');
const dbOptimizer = require('../utils/dbOptimizer');
const logger = require('../utils/logger');
const receiptService = require('../services/receiptService');
const { notificationService } = require('../services/notificationService');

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

// ==================== CORE PAYMENT APIs ====================

// POST /api/payments/v2/create - Create new payment with receipt generation
router.post('/create', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  body('studentId').isMongoId().withMessage('Valid student ID required'),
  body('paymentDetails').isArray({ min: 1 }).withMessage('Payment details required'),
  body('paymentDetails.*.feeCategoryId').isMongoId().withMessage('Valid fee category ID required'),
  body('paymentDetails.*.amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('paymentMethod').isIn(['cash', 'cheque', 'bank_transfer', 'online', 'card', 'upi', 'wallet']),
  body('academicYear').notEmpty().withMessage('Academic year required'),
  body('transactionDetails').optional().isObject()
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
      paymentDetails,
      paymentMethod,
      academicYear,
      transactionDetails,
      remarks
    } = req.body;

    // Find student with user details
    const student = await Student.findById(studentId).populate('userId');
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Verify student belongs to the organization
    if (student.organizationId !== req.organizationId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized access'
      });
    }

    // Process fee categories and calculate amounts
    const processedDetails = [];
    let totalAmount = 0;
    let totalDiscount = 0;
    let totalFine = 0;

    for (const detail of paymentDetails) {
      const feeCategory = await FeeCategory.findById(detail.feeCategoryId);
      if (!feeCategory) {
        return res.status(400).json({
          success: false,
          message: `Fee category ${detail.feeCategoryId} not found`
        });
      }

      const processedDetail = {
        feeCategory: feeCategory._id,
        feeName: feeCategory.name,
        amount: detail.amount,
        discount: detail.discount || 0,
        fine: detail.fine || 0,
        netAmount: detail.amount - (detail.discount || 0) + (detail.fine || 0),
        description: detail.description
      };

      processedDetails.push(processedDetail);
      totalAmount += detail.amount;
      totalDiscount += detail.discount || 0;
      totalFine += detail.fine || 0;
    }

    // Generate payment ID and receipt number
    const paymentId = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const receiptNumber = `RCP-${req.organizationId.substring(0, 6)}-${Date.now().toString().slice(-8)}`;

    // Create payment record
    const payment = new Payment({
      paymentId,
      organizationId: req.organizationId,
      branchId: student.branchId,
      receiptNumber,
      studentId: student._id,
      userId: student.userId._id,
      academicYear,
      paymentType: 'fee_payment',
      paymentStatus: 'completed',
      paymentMethod,
      paymentDetails: processedDetails,
      totalAmount,
      totalDiscount,
      totalFine,
      netAmount: totalAmount - totalDiscount + totalFine,
      paymentDate: new Date(),
      transactionDetails: transactionDetails || {},
      processedBy: req.user._id,
      remarks,
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        deviceType: req.get('X-Device-Type') || 'web'
      }
    });

    await payment.save();

    // Generate PDF receipt
    const organization = await Organization.findOne({ organizationId: req.organizationId });
    const branch = organization.branches.find(b => b.branchId === student.branchId);

    const receiptData = await receiptService.generateReceipt(
      {
        paymentId: payment.paymentId,
        receiptNumber: payment.receiptNumber,
        paymentDate: payment.paymentDate,
        academicYear: payment.academicYear,
        paymentMethod: payment.paymentMethod,
        paymentDetails: payment.paymentDetails,
        totalAmount: payment.totalAmount,
        totalDiscount: payment.totalDiscount,
        totalFine: payment.totalFine,
        netAmount: payment.netAmount,
        transactionDetails: payment.transactionDetails,
        studentId: student.studentId
      },
      {
        name: organization.name,
        branch: branch,
        logoPath: organization.logoPath
      },
      {
        name: student.userId.fullName,
        studentId: student.studentId,
        admissionNumber: student.admissionInfo.admissionNumber,
        gradeLevel: student.currentGrade.gradeLevel,
        section: student.currentGrade.section,
        rollNumber: student.rollNumber,
        phone: student.userId.personalInfo.phone,
        email: student.userId.personalInfo.email
      }
    );

    // Update payment with receipt details
    payment.receiptDetails = {
      receiptUrl: receiptData.url,
      receiptGeneratedAt: new Date()
    };
    await payment.save();

    // Add audit log
    await payment.addAuditLog('payment_created', req.user._id, 'Payment created and receipt generated', req.ip);

    // Send notification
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
        title: 'Payment Received',
        message: `Your payment of ${payment.netAmount} has been received. Receipt Number: ${payment.receiptNumber}`,
        data: {
          paymentId: payment.paymentId,
          receiptNumber: payment.receiptNumber,
          amount: payment.netAmount,
          receiptUrl: receiptData.url
        },
        channels: {
          inApp: true,
          email: true,
          sms: true,
          push: true
        },
        createdBy: req.user._id.toString()
      });
    } catch (notificationError) {
      logger.error('Failed to send payment notification:', notificationError);
    }

    // Send real-time update via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to(req.organizationId).emit('payment_created', {
        paymentId: payment.paymentId,
        studentId: student.studentId,
        studentName: student.userId.fullName,
        amount: payment.netAmount,
        receiptNumber: payment.receiptNumber,
        timestamp: new Date()
      });
    }

    logger.info(`Payment created: ${payment.paymentId} for student ${student.studentId} by ${req.user.personalInfo.email}`);

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully',
      data: {
        payment: {
          paymentId: payment.paymentId,
          receiptNumber: payment.receiptNumber,
          netAmount: payment.netAmount,
          paymentDate: payment.paymentDate,
          receiptUrl: receiptData.url
        }
      }
    });

  } catch (error) {
    logger.error('Create payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create payment',
      error: error.message
    });
  }
});

// GET /api/payments/v2/student/:studentId - Get payment history for a student
router.get('/student/:studentId', [
  authMiddleware,
  param('studentId').isMongoId().withMessage('Valid student ID required'),
  query('academicYear').optional().trim(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('status').optional().isIn(['pending', 'completed', 'failed', 'cancelled', 'refunded'])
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
    const { academicYear, startDate, endDate, status } = req.query;

    // Build query
    const query = {
      studentId,
      organizationId: req.organizationId,
      isDeleted: false
    };

    if (academicYear) query.academicYear = academicYear;
    if (status) query.paymentStatus = status;

    if (startDate || endDate) {
      query.paymentDate = {};
      if (startDate) query.paymentDate.$gte = new Date(startDate);
      if (endDate) query.paymentDate.$lte = new Date(endDate);
    }

    // Fetch payments
    const payments = await Payment.find(query)
      .populate('paymentDetails.feeCategory', 'name code category')
      .populate('processedBy', 'personalInfo.firstName personalInfo.lastName')
      .sort({ paymentDate: -1 });

    // Calculate summary
    const summary = {
      totalPayments: payments.length,
      totalPaid: payments
        .filter(p => p.paymentStatus === 'completed')
        .reduce((sum, p) => sum + p.netAmount, 0),
      totalRefunded: payments
        .filter(p => p.paymentStatus === 'refunded')
        .reduce((sum, p) => sum + (p.refundDetails?.refundAmount || 0), 0),
      totalPending: payments
        .filter(p => p.paymentStatus === 'pending')
        .reduce((sum, p) => sum + p.netAmount, 0)
    };

    res.json({
      success: true,
      data: {
        payments,
        summary
      }
    });

  } catch (error) {
    logger.error('Get student payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment history'
    });
  }
});

// PUT /api/payments/v2/:paymentId/cancel - Cancel a payment
router.put('/:paymentId/cancel', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  param('paymentId').notEmpty(),
  body('reason').notEmpty().withMessage('Cancellation reason required'),
  body('remarks').optional().trim()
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

    const { paymentId } = req.params;
    const { reason, remarks } = req.body;

    const payment = await Payment.findOne({
      paymentId,
      organizationId: req.organizationId
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Cancel the payment
    await payment.cancelPayment(req.user._id, reason, remarks);

    // Send notification
    const student = await Student.findById(payment.studentId).populate('userId');

    if (student) {
      await notificationService.createNotification({
        organizationId: req.organizationId,
        branchId: payment.branchId,
        recipients: {
          userIds: [student.userId.userId],
          roles: [],
          all: false
        },
        type: 'payment_cancelled',
        priority: 'high',
        title: 'Payment Cancelled',
        message: `Your payment (Receipt: ${payment.receiptNumber}) has been cancelled. Reason: ${reason}`,
        data: {
          paymentId: payment.paymentId,
          receiptNumber: payment.receiptNumber,
          reason,
          remarks
        },
        channels: {
          inApp: true,
          email: true,
          sms: true,
          push: true
        },
        createdBy: req.user._id.toString()
      });
    }

    res.json({
      success: true,
      message: 'Payment cancelled successfully',
      data: {
        paymentId: payment.paymentId,
        status: payment.paymentStatus,
        cancellationDetails: payment.cancellationDetails
      }
    });

  } catch (error) {
    logger.error('Cancel payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel payment',
      error: error.message
    });
  }
});

// GET /api/payments/v2/receipt/:receiptNumber/download - Download receipt
router.get('/receipt/:receiptNumber/download', [
  authMiddleware,
  param('receiptNumber').notEmpty()
], async (req, res) => {
  try {
    const { receiptNumber } = req.params;

    const payment = await Payment.findOne({
      receiptNumber,
      organizationId: req.organizationId
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Receipt not found'
      });
    }

    const receiptPath = receiptService.getReceiptPath(receiptNumber);

    if (!fs.existsSync(receiptPath)) {
      // Regenerate receipt if file doesn't exist
      const student = await Student.findById(payment.studentId).populate('userId');
      const organization = await Organization.findOne({ organizationId: req.organizationId });
      const branch = organization.branches.find(b => b.branchId === payment.branchId);

      await receiptService.generateReceipt(
        {
          paymentId: payment.paymentId,
          receiptNumber: payment.receiptNumber,
          paymentDate: payment.paymentDate,
          academicYear: payment.academicYear,
          paymentMethod: payment.paymentMethod,
          paymentDetails: payment.paymentDetails,
          totalAmount: payment.totalAmount,
          totalDiscount: payment.totalDiscount,
          totalFine: payment.totalFine,
          netAmount: payment.netAmount,
          transactionDetails: payment.transactionDetails,
          studentId: student.studentId
        },
        {
          name: organization.name,
          branch: branch,
          logoPath: organization.logoPath
        },
        {
          name: student.userId.fullName,
          studentId: student.studentId,
          admissionNumber: student.admissionInfo.admissionNumber,
          gradeLevel: student.currentGrade.gradeLevel,
          section: student.currentGrade.section,
          rollNumber: student.rollNumber,
          phone: student.userId.personalInfo.phone,
          email: student.userId.personalInfo.email
        }
      );
    }

    // Update print count
    payment.receiptDetails.printCount = (payment.receiptDetails.printCount || 0) + 1;
    payment.receiptDetails.lastPrintedAt = new Date();
    await payment.save();

    // Send file
    res.download(receiptPath, `Receipt_${receiptNumber}.pdf`);

  } catch (error) {
    logger.error('Download receipt error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download receipt'
    });
  }
});

// ==================== BULK OPERATIONS ====================

// POST /api/payments/v2/bulk-import - Bulk import payments
router.post('/bulk-import', [
  authMiddleware,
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
    const results = {
      total: 0,
      processed: 0,
      failed: 0,
      errors: []
    };

    // Determine file type and process accordingly
    const ext = path.extname(req.file.originalname).toLowerCase();

    if (ext === '.csv') {
      // Process CSV file
      const payments = [];

      await new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
          .pipe(csv())
          .on('data', (row) => {
            payments.push(row);
          })
          .on('end', resolve)
          .on('error', reject);
      });

      results.total = payments.length;

      // Process each payment
      for (const [index, paymentData] of payments.entries()) {
        try {
          // Validate and process payment data
          const student = await Student.findOne({
            $or: [
              { studentId: paymentData.studentId },
              { 'admissionInfo.admissionNumber': paymentData.admissionNumber }
            ],
            organizationId: req.organizationId
          }).populate('userId');

          if (!student) {
            throw new Error(`Student not found: ${paymentData.studentId || paymentData.admissionNumber}`);
          }

          // Parse payment details
          const paymentDetails = JSON.parse(paymentData.paymentDetails || '[]');

          // Create payment
          const payment = new Payment({
            paymentId: `PAY-BULK-${Date.now()}-${index}`,
            organizationId: req.organizationId,
            branchId: student.branchId,
            receiptNumber: `RCP-BULK-${Date.now()}-${index}`,
            studentId: student._id,
            userId: student.userId._id,
            academicYear: paymentData.academicYear,
            paymentType: 'fee_payment',
            paymentStatus: 'completed',
            paymentMethod: paymentData.paymentMethod,
            paymentDetails: paymentDetails,
            totalAmount: parseFloat(paymentData.totalAmount),
            totalDiscount: parseFloat(paymentData.totalDiscount || 0),
            totalFine: parseFloat(paymentData.totalFine || 0),
            netAmount: parseFloat(paymentData.netAmount),
            paymentDate: new Date(paymentData.paymentDate),
            processedBy: req.user._id,
            remarks: paymentData.remarks || 'Bulk imported',
            metadata: {
              ipAddress: req.ip,
              userAgent: req.get('User-Agent'),
              importBatch: req.file.filename
            }
          });

          await payment.save();
          results.processed++;
        } catch (error) {
          results.failed++;
          results.errors.push({
            row: index + 2, // +2 for header and 0-index
            error: error.message
          });
        }
      }
    } else {
      // Process Excel file
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.readFile(filePath);
      const worksheet = workbook.getWorksheet(1);

      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) { // Skip header
          results.total++;
          // Process Excel row (similar to CSV processing)
        }
      });
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.json({
      success: true,
      message: 'Bulk import completed',
      data: results
    });

  } catch (error) {
    // Clean up file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    logger.error('Bulk import error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to import payments',
      error: error.message
    });
  }
});

// GET /api/payments/v2/bulk-template - Download bulk import template
router.get('/bulk-template', [
  authMiddleware,
  query('format').optional().isIn(['csv', 'excel'])
], async (req, res) => {
  try {
    const format = req.query.format || 'csv';

    if (format === 'csv') {
      // Generate CSV template
      const csvContent = `studentId,admissionNumber,academicYear,paymentMethod,paymentDate,totalAmount,totalDiscount,totalFine,netAmount,paymentDetails,remarks
STU001,ADM001,2024-2025,cash,2024-01-15,5000,500,0,4500,"[{""feeCategoryId"":""cat1"",""amount"":5000,""discount"":500}]",Sample payment
STU002,ADM002,2024-2025,online,2024-01-16,3000,0,100,3100,"[{""feeCategoryId"":""cat1"",""amount"":3000,""fine"":100}]",Late payment with fine`;

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="payment_import_template.csv"');
      res.send(csvContent);
    } else {
      // Generate Excel template
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Payments');

      // Add headers
      worksheet.columns = [
        { header: 'Student ID', key: 'studentId', width: 15 },
        { header: 'Admission No', key: 'admissionNumber', width: 15 },
        { header: 'Academic Year', key: 'academicYear', width: 15 },
        { header: 'Payment Method', key: 'paymentMethod', width: 15 },
        { header: 'Payment Date', key: 'paymentDate', width: 15 },
        { header: 'Total Amount', key: 'totalAmount', width: 15 },
        { header: 'Total Discount', key: 'totalDiscount', width: 15 },
        { header: 'Total Fine', key: 'totalFine', width: 15 },
        { header: 'Net Amount', key: 'netAmount', width: 15 },
        { header: 'Payment Details (JSON)', key: 'paymentDetails', width: 30 },
        { header: 'Remarks', key: 'remarks', width: 20 }
      ];

      // Add sample rows
      worksheet.addRow({
        studentId: 'STU001',
        admissionNumber: 'ADM001',
        academicYear: '2024-2025',
        paymentMethod: 'cash',
        paymentDate: '2024-01-15',
        totalAmount: 5000,
        totalDiscount: 500,
        totalFine: 0,
        netAmount: 4500,
        paymentDetails: '[{"feeCategoryId":"cat1","amount":5000,"discount":500}]',
        remarks: 'Sample payment'
      });

      // Style the header row
      worksheet.getRow(1).font = { bold: true };
      worksheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // Generate buffer
      const buffer = await workbook.xlsx.writeBuffer();

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="payment_import_template.xlsx"');
      res.send(buffer);
    }
  } catch (error) {
    logger.error('Generate template error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate template'
    });
  }
});

// ==================== REPORTS & ANALYTICS ====================

// GET /api/payments/v2/reports/daily-collection - Daily collection report
router.get('/reports/daily-collection', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('date').optional().isISO8601(),
  query('branchId').optional().trim()
], async (req, res) => {
  try {
    const date = req.query.date ? new Date(req.query.date) : new Date();
    const startOfDay = new Date(date.setHours(0, 0, 0, 0));
    const endOfDay = new Date(date.setHours(23, 59, 59, 999));

    const query = {
      organizationId: req.organizationId,
      paymentDate: {
        $gte: startOfDay,
        $lte: endOfDay
      },
      paymentStatus: 'completed',
      isDeleted: false
    };

    if (req.query.branchId) {
      query.branchId = req.query.branchId;
    }

    // Aggregate collection data
    const collections = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            paymentMethod: '$paymentMethod',
            hour: { $hour: '$paymentDate' }
          },
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
          totalDiscount: { $sum: '$totalDiscount' },
          totalFine: { $sum: '$totalFine' },
          netAmount: { $sum: '$netAmount' }
        }
      },
      { $sort: { '_id.hour': 1 } }
    ]);

    // Get payment method wise summary
    const methodSummary = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$paymentMethod',
          count: { $sum: 1 },
          amount: { $sum: '$netAmount' }
        }
      }
    ]);

    // Get hourly trend
    const hourlyTrend = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      amount: 0,
      count: 0
    }));

    collections.forEach(item => {
      hourlyTrend[item._id.hour].amount += item.netAmount;
      hourlyTrend[item._id.hour].count += item.count;
    });

    // Calculate totals
    const totals = {
      totalPayments: collections.reduce((sum, c) => sum + c.count, 0),
      totalCollection: collections.reduce((sum, c) => sum + c.netAmount, 0),
      totalDiscount: collections.reduce((sum, c) => sum + c.totalDiscount, 0),
      totalFine: collections.reduce((sum, c) => sum + c.totalFine, 0)
    };

    res.json({
      success: true,
      data: {
        date: startOfDay,
        totals,
        methodSummary,
        hourlyTrend,
        details: collections
      }
    });

  } catch (error) {
    logger.error('Daily collection report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate daily collection report'
    });
  }
});

// GET /api/payments/v2/reports/defaulters - Get fee defaulters
router.get('/reports/defaulters', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('branchId').optional().trim(),
  query('gradeLevel').optional().trim(),
  query('minAmount').optional().isFloat({ min: 0 }),
  query('academicYear').optional().trim()
], async (req, res) => {
  try {
    const { branchId, gradeLevel, minAmount = 0, academicYear } = req.query;

    const defaulters = await Payment.getDefaulters(
      req.organizationId,
      branchId,
      parseFloat(minAmount)
    );

    // Apply additional filters if needed
    let filteredDefaulters = defaulters;

    if (gradeLevel) {
      filteredDefaulters = defaulters.filter(d => d.gradeLevel === gradeLevel);
    }

    // Calculate summary
    const summary = {
      totalDefaulters: filteredDefaulters.length,
      totalPendingAmount: filteredDefaulters.reduce((sum, d) => sum + d.pendingAmount, 0),
      averagePendingAmount: filteredDefaulters.length > 0 ?
        filteredDefaulters.reduce((sum, d) => sum + d.pendingAmount, 0) / filteredDefaulters.length : 0
    };

    res.json({
      success: true,
      data: {
        defaulters: filteredDefaulters,
        summary
      }
    });

  } catch (error) {
    logger.error('Get defaulters error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch defaulters'
    });
  }
});

// GET /api/payments/v2/reports/class-wise - Class-wise collection report
router.get('/reports/class-wise', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'staff']),
  query('academicYear').notEmpty(),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('branchId').optional().trim()
], async (req, res) => {
  try {
    const { academicYear, startDate, endDate, branchId } = req.query;

    const matchQuery = {
      organizationId: req.organizationId,
      academicYear,
      paymentStatus: 'completed',
      isDeleted: false
    };

    if (branchId) {
      matchQuery.branchId = branchId;
    }

    if (startDate || endDate) {
      matchQuery.paymentDate = {};
      if (startDate) matchQuery.paymentDate.$gte = new Date(startDate);
      if (endDate) matchQuery.paymentDate.$lte = new Date(endDate);
    }

    // Aggregate by class
    const classWiseData = await Payment.aggregate([
      { $match: matchQuery },
      {
        $lookup: {
          from: 'students',
          localField: 'studentId',
          foreignField: '_id',
          as: 'student'
        }
      },
      { $unwind: '$student' },
      {
        $group: {
          _id: {
            gradeLevel: '$student.currentGrade.gradeLevel',
            section: '$student.currentGrade.section'
          },
          studentCount: { $addToSet: '$studentId' },
          totalPayments: { $sum: 1 },
          totalCollection: { $sum: '$netAmount' },
          totalDiscount: { $sum: '$totalDiscount' },
          totalFine: { $sum: '$totalFine' },
          avgPayment: { $avg: '$netAmount' }
        }
      },
      {
        $project: {
          _id: 0,
          gradeLevel: '$_id.gradeLevel',
          section: '$_id.section',
          studentCount: { $size: '$studentCount' },
          totalPayments: 1,
          totalCollection: 1,
          totalDiscount: 1,
          totalFine: 1,
          avgPayment: { $round: ['$avgPayment', 2] }
        }
      },
      { $sort: { gradeLevel: 1, section: 1 } }
    ]);

    // Calculate overall summary
    const summary = {
      totalClasses: classWiseData.length,
      totalStudents: classWiseData.reduce((sum, c) => sum + c.studentCount, 0),
      totalPayments: classWiseData.reduce((sum, c) => sum + c.totalPayments, 0),
      totalCollection: classWiseData.reduce((sum, c) => sum + c.totalCollection, 0)
    };

    res.json({
      success: true,
      data: {
        academicYear,
        dateRange: {
          from: startDate || 'All time',
          to: endDate || 'Current'
        },
        summary,
        classWiseData
      }
    });

  } catch (error) {
    logger.error('Class-wise report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate class-wise report'
    });
  }
});

// POST /api/payments/v2/reports/export - Export reports
router.post('/reports/export', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  body('reportType').isIn(['daily', 'monthly', 'defaulters', 'class_wise', 'custom']),
  body('format').isIn(['excel', 'pdf', 'csv']),
  body('filters').optional().isObject()
], async (req, res) => {
  try {
    const { reportType, format, filters = {} } = req.body;

    // Generate report data based on type
    let reportData;
    let reportTitle;

    switch (reportType) {
      case 'daily':
        reportData = await generateDailyReport(req.organizationId, filters);
        reportTitle = 'Daily Collection Report';
        break;
      case 'defaulters':
        reportData = await generateDefaultersReport(req.organizationId, filters);
        reportTitle = 'Fee Defaulters Report';
        break;
      // Add other report types...
    }

    // Export in requested format
    if (format === 'excel') {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(reportTitle);

      // Add data to worksheet
      // (Implementation depends on report structure)

      const buffer = await workbook.xlsx.writeBuffer();

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${reportTitle}_${Date.now()}.xlsx"`);
      res.send(buffer);
    } else if (format === 'csv') {
      // Generate CSV
      // (Implementation for CSV export)
    } else if (format === 'pdf') {
      // Generate PDF using PDFKit
      // (Implementation for PDF export)
    }

  } catch (error) {
    logger.error('Export report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export report'
    });
  }
});

// ==================== DASHBOARD DATA ====================

// GET /api/payments/v2/dashboard/stats - Payment statistics
router.get('/dashboard/stats', [
  authMiddleware,
  query('period').optional().isIn(['today', 'week', 'month', 'year', 'custom']),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('branchId').optional().trim()
], async (req, res) => {
  try {
    const { period = 'month', startDate, endDate, branchId } = req.query;

    // Calculate date range based on period
    let dateRange = {};
    const now = new Date();

    switch (period) {
      case 'today':
        dateRange.$gte = new Date(now.setHours(0, 0, 0, 0));
        dateRange.$lte = new Date(now.setHours(23, 59, 59, 999));
        break;
      case 'week':
        const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
        dateRange.$gte = new Date(weekStart.setHours(0, 0, 0, 0));
        dateRange.$lte = new Date();
        break;
      case 'month':
        dateRange.$gte = new Date(now.getFullYear(), now.getMonth(), 1);
        dateRange.$lte = new Date();
        break;
      case 'year':
        dateRange.$gte = new Date(now.getFullYear(), 0, 1);
        dateRange.$lte = new Date();
        break;
      case 'custom':
        if (startDate) dateRange.$gte = new Date(startDate);
        if (endDate) dateRange.$lte = new Date(endDate);
        break;
    }

    const stats = await Payment.getPaymentStats(
      req.organizationId,
      branchId,
      dateRange.$gte,
      dateRange.$lte
    );

    // Get trend data
    const trendData = await Payment.aggregate([
      {
        $match: {
          organizationId: req.organizationId,
          paymentDate: dateRange,
          paymentStatus: 'completed',
          isDeleted: false,
          ...(branchId && { branchId })
        }
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$paymentDate' } }
          },
          amount: { $sum: '$netAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        period,
        dateRange,
        stats,
        trend: trendData.map(t => ({
          date: t._id.date,
          amount: t.amount,
          count: t.count
        }))
      }
    });

  } catch (error) {
    logger.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    });
  }
});

// GET /api/payments/v2/dashboard/recent - Recent payments
router.get('/dashboard/recent', [
  authMiddleware,
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('branchId').optional().trim()
], async (req, res) => {
  try {
    const { limit = 10, branchId } = req.query;

    const query = {
      organizationId: req.organizationId,
      isDeleted: false
    };

    if (branchId) {
      query.branchId = branchId;
    }

    const recentPayments = await Payment.find(query)
      .populate('studentId', 'studentId')
      .populate('userId', 'personalInfo.firstName personalInfo.lastName')
      .populate('processedBy', 'personalInfo.firstName personalInfo.lastName')
      .sort({ paymentDate: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json({
      success: true,
      data: recentPayments.map(p => ({
        paymentId: p.paymentId,
        receiptNumber: p.receiptNumber,
        studentName: p.userId ? `${p.userId.personalInfo.firstName} ${p.userId.personalInfo.lastName}` : 'N/A',
        amount: p.netAmount,
        paymentMethod: p.paymentMethod,
        paymentDate: p.paymentDate,
        processedBy: p.processedBy ? `${p.processedBy.personalInfo.firstName} ${p.processedBy.personalInfo.lastName}` : 'N/A',
        status: p.paymentStatus
      }))
    });

  } catch (error) {
    logger.error('Recent payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent payments'
    });
  }
});

// ==================== FEE MANAGEMENT ====================

// GET /api/payments/v2/fees/categories - List fee categories
router.get('/fees/categories', [
  authMiddleware,
  query('branchId').optional().trim(),
  query('category').optional().trim(),
  query('isActive').optional().isBoolean()
], async (req, res) => {
  try {
    const { branchId, category, isActive = true } = req.query;

    const query = {
      organizationId: req.organizationId,
      isActive: isActive === 'true'
    };

    if (branchId) query.branchId = branchId;
    if (category) query.category = category;

    const feeCategories = await FeeCategory.find(query)
      .sort({ displayOrder: 1, name: 1 });

    res.json({
      success: true,
      data: feeCategories
    });

  } catch (error) {
    logger.error('Get fee categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch fee categories'
    });
  }
});

// POST /api/payments/v2/fees/categories - Create fee category
router.post('/fees/categories', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin']),
  body('name').notEmpty().trim(),
  body('category').isIn(['academic', 'transport', 'library', 'laboratory', 'sports', 'hostel', 'uniform', 'books', 'activities', 'examination', 'development', 'other']),
  body('branchId').notEmpty(),
  body('description').optional().trim(),
  body('taxApplicable').optional().isBoolean(),
  body('taxPercentage').optional().isFloat({ min: 0, max: 100 }),
  body('isRefundable').optional().isBoolean()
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

    const feeCategory = new FeeCategory({
      ...req.body,
      organizationId: req.organizationId,
      createdBy: req.user._id
    });

    await feeCategory.save();

    res.status(201).json({
      success: true,
      message: 'Fee category created successfully',
      data: feeCategory
    });

  } catch (error) {
    logger.error('Create fee category error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create fee category'
    });
  }
});

// Helper function to generate daily report data
async function generateDailyReport(organizationId, filters) {
  // Implementation for daily report generation
  return {};
}

// Helper function to generate defaulters report data
async function generateDefaultersReport(organizationId, filters) {
  // Implementation for defaulters report generation
  return {};
}

module.exports = router;