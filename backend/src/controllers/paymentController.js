const Payment = require('../models/Payment');
const PaymentTransaction = require('../models/PaymentTransaction');
const FeeCategory = require('../models/FeeCategory');
const Student = require('../models/Student');
const User = require('../models/User');
const paymentService = require('../services/paymentService');
const paymentAnalyticsService = require('../services/paymentAnalyticsService');
const bulkImportService = require('../services/bulkImportService');
const reportService = require('../services/paymentReportService');
const { notificationService } = require('../services/notificationService');
const receiptService = require('../services/receiptService');
const logger = require('../utils/logger');
const { validationResult } = require('express-validator');

class PaymentController {
  // Create new payment
  async createPayment(req, res) {
    const session = await Payment.startSession();
    session.startTransaction();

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
        feeCategories,
        paymentMethod,
        academicYear,
        transactionDetails,
        remarks
      } = req.body;

      // Verify student exists and belongs to organization
      const student = await Student.findById(studentId)
        .populate('userId')
        .session(session);

      if (!student) {
        await session.abortTransaction();
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      if (student.organizationId !== req.user.organizationId) {
        await session.abortTransaction();
        return res.status(403).json({
          success: false,
          message: 'Unauthorized access'
        });
      }

      // Process payment details
      const paymentData = await paymentService.processPaymentData({
        studentId,
        feeCategories,
        paymentMethod,
        academicYear,
        transactionDetails,
        remarks,
        organizationId: req.user.organizationId,
        branchId: req.user.branchId,
        userId: req.user.id,
        processedBy: req.user.id
      });

      // Create payment record
      const payment = new Payment(paymentData);
      payment.receiptNumber = payment.generateReceiptNumber();
      await payment.save({ session });

      // Create transaction record
      const transaction = new PaymentTransaction({
        organizationId: req.user.organizationId,
        branchId: req.user.branchId,
        paymentId: payment._id,
        studentId: payment.studentId,
        transactionType: 'payment',
        transactionStatus: 'completed',
        amount: payment.totalAmount,
        netAmount: payment.netAmount,
        paymentMethod: payment.paymentMethod,
        transactionDate: new Date(),
        feeBreakdown: paymentData.paymentDetails,
        deviceInfo: {
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
          platform: req.get('platform') || 'web'
        }
      });
      await transaction.save({ session });

      // Generate receipt
      const receiptUrl = await receiptService.generateReceipt(payment._id);
      payment.receiptDetails.receiptUrl = receiptUrl;
      payment.receiptDetails.receiptGeneratedAt = new Date();
      await payment.save({ session });

      // Send notifications
      await notificationService.sendPaymentNotification({
        paymentId: payment._id,
        studentId: student._id,
        email: student.userId.personalInfo.email,
        phone: student.userId.personalInfo.phone,
        receiptUrl
      });

      await session.commitTransaction();

      // Log activity
      logger.info('Payment created successfully', {
        paymentId: payment._id,
        studentId,
        amount: payment.netAmount,
        userId: req.user.id
      });

      res.status(201).json({
        success: true,
        message: 'Payment created successfully',
        data: {
          payment,
          transaction,
          receiptUrl
        }
      });
    } catch (error) {
      await session.abortTransaction();
      logger.error('Error creating payment:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create payment',
        error: error.message
      });
    } finally {
      session.endSession();
    }
  }

  // Get payments list with filters
  async getPayments(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        search,
        studentId,
        status,
        paymentMethod,
        startDate,
        endDate,
        feeCategory,
        academicYear,
        branchId,
        sortBy = 'paymentDate',
        sortOrder = 'desc'
      } = req.query;

      // Build filter query
      const filter = {
        organizationId: req.user.organizationId,
        isDeleted: false
      };

      if (branchId && req.user.role === 'super_admin') {
        filter.branchId = branchId;
      } else if (req.user.branchId) {
        filter.branchId = req.user.branchId;
      }

      if (studentId) filter.studentId = studentId;
      if (status) filter.paymentStatus = status;
      if (paymentMethod) filter.paymentMethod = paymentMethod;
      if (academicYear) filter.academicYear = academicYear;
      if (feeCategory) filter['paymentDetails.feeCategory'] = feeCategory;

      if (startDate || endDate) {
        filter.paymentDate = {};
        if (startDate) filter.paymentDate.$gte = new Date(startDate);
        if (endDate) filter.paymentDate.$lte = new Date(endDate);
      }

      if (search) {
        filter.$or = [
          { receiptNumber: { $regex: search, $options: 'i' } },
          { paymentId: { $regex: search, $options: 'i' } },
          { remarks: { $regex: search, $options: 'i' } }
        ];
      }

      // Calculate pagination
      const skip = (page - 1) * limit;
      const sortOptions = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

      // Fetch payments with population
      const [payments, totalCount] = await Promise.all([
        Payment.find(filter)
          .populate('studentId', 'studentId')
          .populate({
            path: 'studentId',
            populate: {
              path: 'userId',
              select: 'personalInfo.firstName personalInfo.lastName personalInfo.email'
            }
          })
          .populate('processedBy', 'personalInfo.firstName personalInfo.lastName')
          .populate('paymentDetails.feeCategory', 'name code category')
          .sort(sortOptions)
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        Payment.countDocuments(filter)
      ]);

      // Calculate statistics
      const stats = await Payment.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$netAmount' },
            totalPayments: { $sum: 1 },
            avgPayment: { $avg: '$netAmount' }
          }
        }
      ]);

      res.json({
        success: true,
        data: {
          payments,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(totalCount / limit),
            totalRecords: totalCount,
            recordsPerPage: parseInt(limit)
          },
          statistics: stats[0] || {
            totalAmount: 0,
            totalPayments: 0,
            avgPayment: 0
          }
        }
      });
    } catch (error) {
      logger.error('Error fetching payments:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch payments',
        error: error.message
      });
    }
  }

  // Get payment by ID
  async getPaymentById(req, res) {
    try {
      const { id } = req.params;

      const payment = await Payment.findOne({
        _id: id,
        organizationId: req.user.organizationId,
        isDeleted: false
      })
        .populate('studentId')
        .populate({
          path: 'studentId',
          populate: {
            path: 'userId',
            select: 'personalInfo'
          }
        })
        .populate('processedBy', 'personalInfo')
        .populate('paymentDetails.feeCategory')
        .populate('auditLog.performedBy', 'personalInfo.firstName personalInfo.lastName');

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }

      // Get related transactions
      const transactions = await PaymentTransaction.find({
        paymentId: payment._id
      }).sort({ transactionDate: -1 });

      res.json({
        success: true,
        data: {
          payment,
          transactions
        }
      });
    } catch (error) {
      logger.error('Error fetching payment details:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch payment details',
        error: error.message
      });
    }
  }

  // Update payment
  async updatePayment(req, res) {
    const session = await Payment.startSession();
    session.startTransaction();

    try {
      const { id } = req.params;
      const updates = req.body;

      const payment = await Payment.findOne({
        _id: id,
        organizationId: req.user.organizationId,
        isDeleted: false
      }).session(session);

      if (!payment) {
        await session.abortTransaction();
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }

      // Check if payment can be updated
      if (payment.paymentStatus === 'cancelled' || payment.paymentStatus === 'refunded') {
        await session.abortTransaction();
        return res.status(400).json({
          success: false,
          message: `Cannot update ${payment.paymentStatus} payment`
        });
      }

      // Update allowed fields
      const allowedUpdates = ['remarks', 'tags', 'transactionDetails'];
      allowedUpdates.forEach(field => {
        if (updates[field] !== undefined) {
          payment[field] = updates[field];
        }
      });

      // Add audit log
      await payment.addAuditLog(
        'payment_updated',
        req.user.id,
        `Payment updated by ${req.user.name}`,
        req.ip
      );

      await payment.save({ session });
      await session.commitTransaction();

      logger.info('Payment updated', {
        paymentId: id,
        updatedBy: req.user.id
      });

      res.json({
        success: true,
        message: 'Payment updated successfully',
        data: payment
      });
    } catch (error) {
      await session.abortTransaction();
      logger.error('Error updating payment:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update payment',
        error: error.message
      });
    } finally {
      session.endSession();
    }
  }

  // Cancel payment
  async cancelPayment(req, res) {
    const session = await Payment.startSession();
    session.startTransaction();

    try {
      const { id } = req.params;
      const { reason, remarks } = req.body;

      const payment = await Payment.findOne({
        _id: id,
        organizationId: req.user.organizationId,
        isDeleted: false
      }).session(session);

      if (!payment) {
        await session.abortTransaction();
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }

      // Cancel payment
      await payment.cancelPayment(req.user.id, reason, remarks);

      // Update transaction status
      await PaymentTransaction.updateOne(
        { paymentId: payment._id },
        {
          transactionStatus: 'cancelled',
          'reversalDetails.isReversed': true,
          'reversalDetails.reversalDate': new Date(),
          'reversalDetails.reversalReason': reason,
          'reversalDetails.reversedBy': req.user.id
        }
      ).session(session);

      await session.commitTransaction();

      // Send cancellation notification
      await notificationService.sendCancellationNotification({
        paymentId: payment._id,
        studentId: payment.studentId,
        reason
      });

      logger.info('Payment cancelled', {
        paymentId: id,
        cancelledBy: req.user.id,
        reason
      });

      res.json({
        success: true,
        message: 'Payment cancelled successfully',
        data: payment
      });
    } catch (error) {
      await session.abortTransaction();
      logger.error('Error cancelling payment:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to cancel payment',
        error: error.message
      });
    } finally {
      session.endSession();
    }
  }

  // Process refund
  async processRefund(req, res) {
    const session = await Payment.startSession();
    session.startTransaction();

    try {
      const { id } = req.params;
      const { amount, method, reason, transactionId } = req.body;

      const payment = await Payment.findOne({
        _id: id,
        organizationId: req.user.organizationId,
        isDeleted: false
      }).session(session);

      if (!payment) {
        await session.abortTransaction();
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }

      // Process refund
      await payment.processRefund(req.user.id, amount, method, reason, transactionId);

      // Create refund transaction
      const refundTransaction = new PaymentTransaction({
        organizationId: req.user.organizationId,
        branchId: payment.branchId,
        paymentId: payment._id,
        studentId: payment.studentId,
        transactionType: 'refund',
        transactionStatus: 'completed',
        amount: amount,
        netAmount: amount,
        paymentMethod: method,
        transactionDate: new Date(),
        remarks: reason
      });
      await refundTransaction.save({ session });

      await session.commitTransaction();

      // Send refund notification
      await notificationService.sendRefundNotification({
        paymentId: payment._id,
        studentId: payment.studentId,
        amount,
        reason
      });

      logger.info('Refund processed', {
        paymentId: id,
        refundAmount: amount,
        processedBy: req.user.id
      });

      res.json({
        success: true,
        message: 'Refund processed successfully',
        data: {
          payment,
          refundTransaction
        }
      });
    } catch (error) {
      await session.abortTransaction();
      logger.error('Error processing refund:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process refund',
        error: error.message
      });
    } finally {
      session.endSession();
    }
  }

  // Get payment analytics
  async getPaymentAnalytics(req, res) {
    try {
      const {
        startDate,
        endDate,
        branchId,
        academicYear,
        groupBy = 'day'
      } = req.query;

      const filters = {
        organizationId: req.user.organizationId,
        startDate,
        endDate,
        branchId: branchId || req.user.branchId,
        academicYear,
        groupBy
      };

      const analytics = await paymentAnalyticsService.getAnalytics(filters);

      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      logger.error('Error fetching payment analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch payment analytics',
        error: error.message
      });
    }
  }

  // Bulk import payments
  async bulkImportPayments(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const importResult = await bulkImportService.processPaymentImport({
        file: req.file,
        organizationId: req.user.organizationId,
        branchId: req.user.branchId,
        userId: req.user.id,
        academicYear: req.body.academicYear
      });

      res.json({
        success: true,
        message: 'Bulk import processed',
        data: importResult
      });
    } catch (error) {
      logger.error('Error processing bulk import:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process bulk import',
        error: error.message
      });
    }
  }

  // Generate payment report
  async generateReport(req, res) {
    try {
      const {
        reportType = 'summary',
        format = 'pdf',
        startDate,
        endDate,
        branchId,
        academicYear,
        studentId,
        feeCategory
      } = req.query;

      const reportData = await reportService.generatePaymentReport({
        reportType,
        format,
        filters: {
          organizationId: req.user.organizationId,
          branchId: branchId || req.user.branchId,
          startDate,
          endDate,
          academicYear,
          studentId,
          feeCategory
        }
      });

      // Set appropriate headers based on format
      if (format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=payment-report-${Date.now()}.pdf`);
      } else if (format === 'excel') {
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename=payment-report-${Date.now()}.xlsx`);
      }

      res.send(reportData);
    } catch (error) {
      logger.error('Error generating report:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate report',
        error: error.message
      });
    }
  }

  // Get defaulters list
  async getDefaulters(req, res) {
    try {
      const { minAmount = 0, branchId } = req.query;

      const defaulters = await Payment.getDefaulters(
        req.user.organizationId,
        branchId || req.user.branchId,
        parseFloat(minAmount)
      );

      res.json({
        success: true,
        data: defaulters
      });
    } catch (error) {
      logger.error('Error fetching defaulters:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch defaulters',
        error: error.message
      });
    }
  }

  // Download receipt
  async downloadReceipt(req, res) {
    try {
      const { id } = req.params;

      const payment = await Payment.findOne({
        _id: id,
        organizationId: req.user.organizationId
      });

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }

      const receiptBuffer = await receiptService.generateReceiptPDF(payment._id);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=receipt-${payment.receiptNumber}.pdf`);
      res.send(receiptBuffer);
    } catch (error) {
      logger.error('Error downloading receipt:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to download receipt',
        error: error.message
      });
    }
  }

  // Verify payment
  async verifyPayment(req, res) {
    try {
      const { transactionId, amount } = req.body;

      const transaction = await PaymentTransaction.findOne({
        $or: [
          { transactionId },
          { 'gatewayDetails.gatewayTransactionId': transactionId }
        ],
        organizationId: req.user.organizationId
      });

      if (!transaction) {
        return res.status(404).json({
          success: false,
          message: 'Transaction not found',
          verified: false
        });
      }

      const isVerified = transaction.amount === parseFloat(amount) &&
                        transaction.transactionStatus === 'completed';

      res.json({
        success: true,
        verified: isVerified,
        data: {
          transactionId: transaction.transactionId,
          amount: transaction.amount,
          status: transaction.transactionStatus,
          paymentDate: transaction.transactionDate
        }
      });
    } catch (error) {
      logger.error('Error verifying payment:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to verify payment',
        error: error.message
      });
    }
  }
}

module.exports = new PaymentController();