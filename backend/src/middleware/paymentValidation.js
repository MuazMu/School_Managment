const { validationResult } = require('express-validator');
const Payment = require('../models/Payment');
const Student = require('../models/Student');
const FeeCategory = require('../models/FeeCategory');
const logger = require('../utils/logger');

/**
 * Payment validation middleware
 */
class PaymentValidationMiddleware {
  /**
   * Validate payment request
   */
  validatePaymentRequest(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array().map(err => ({
          field: err.param,
          message: err.msg
        }))
      });
    }

    next();
  }

  /**
   * Check for duplicate payments
   */
  async checkDuplicatePayment(req, res, next) {
    try {
      const { studentId, feeCategories, paymentMethod } = req.body;

      // Calculate total amount
      const totalAmount = feeCategories.reduce((sum, cat) => sum + cat.amount, 0);

      // Check for recent similar payment (within 5 minutes)
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

      const duplicatePayment = await Payment.findOne({
        studentId,
        netAmount: totalAmount,
        paymentMethod,
        paymentStatus: { $in: ['completed', 'pending'] },
        paymentDate: { $gte: fiveMinutesAgo },
        isDeleted: false
      });

      if (duplicatePayment) {
        logger.warn('Duplicate payment attempt detected', {
          studentId,
          amount: totalAmount,
          existingPaymentId: duplicatePayment._id
        });

        return res.status(409).json({
          success: false,
          message: 'Duplicate payment detected',
          data: {
            existingPayment: {
              receiptNumber: duplicatePayment.receiptNumber,
              amount: duplicatePayment.netAmount,
              date: duplicatePayment.paymentDate
            }
          }
        });
      }

      next();
    } catch (error) {
      logger.error('Error checking for duplicate payment:', error);
      next(error);
    }
  }

  /**
   * Validate student eligibility
   */
  async validateStudentEligibility(req, res, next) {
    try {
      const { studentId } = req.body;

      const student = await Student.findById(studentId);

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      // Check if student belongs to the user's organization
      if (student.organizationId !== req.user.organizationId) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized access to student data'
        });
      }

      // Check if student is active
      if (student.status !== 'active') {
        return res.status(400).json({
          success: false,
          message: 'Payment cannot be processed for inactive students'
        });
      }

      // Add student to request for use in next middleware/controller
      req.student = student;
      next();
    } catch (error) {
      logger.error('Error validating student eligibility:', error);
      next(error);
    }
  }

  /**
   * Validate fee categories
   */
  async validateFeeCategories(req, res, next) {
    try {
      const { feeCategories } = req.body;
      const validationErrors = [];

      for (const categoryData of feeCategories) {
        const feeCategory = await FeeCategory.findById(categoryData.feeCategoryId);

        if (!feeCategory) {
          validationErrors.push({
            feeCategoryId: categoryData.feeCategoryId,
            error: 'Fee category not found'
          });
          continue;
        }

        // Check if category belongs to organization
        if (feeCategory.organizationId !== req.user.organizationId) {
          validationErrors.push({
            feeCategoryId: categoryData.feeCategoryId,
            error: 'Unauthorized access to fee category'
          });
          continue;
        }

        // Check if category is active
        if (!feeCategory.isActive) {
          validationErrors.push({
            feeCategoryId: categoryData.feeCategoryId,
            error: 'Fee category is inactive'
          });
          continue;
        }

        // Validate amount
        if (categoryData.amount < feeCategory.amount) {
          validationErrors.push({
            feeCategoryId: categoryData.feeCategoryId,
            error: `Amount cannot be less than ${feeCategory.amount}`
          });
        }

        // Validate discount if applicable
        if (categoryData.discount) {
          if (!feeCategory.discountSettings.allowDiscount) {
            validationErrors.push({
              feeCategoryId: categoryData.feeCategoryId,
              error: 'Discount not allowed for this category'
            });
          } else if (categoryData.discount.type === 'percentage' &&
                    categoryData.discount.value > feeCategory.discountSettings.maxDiscountPercentage) {
            validationErrors.push({
              feeCategoryId: categoryData.feeCategoryId,
              error: `Discount exceeds maximum allowed (${feeCategory.discountSettings.maxDiscountPercentage}%)`
            });
          }
        }
      }

      if (validationErrors.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Fee category validation failed',
          errors: validationErrors
        });
      }

      next();
    } catch (error) {
      logger.error('Error validating fee categories:', error);
      next(error);
    }
  }

  /**
   * Validate payment amount
   */
  validatePaymentAmount(req, res, next) {
    const { feeCategories } = req.body;

    // Calculate total amount
    let totalAmount = 0;
    let totalDiscount = 0;
    let totalFine = 0;

    feeCategories.forEach(category => {
      totalAmount += category.amount || 0;
      totalDiscount += category.discount?.value || 0;
      totalFine += category.fine || 0;
    });

    const netAmount = totalAmount - totalDiscount + totalFine;

    if (netAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment amount',
        data: {
          totalAmount,
          totalDiscount,
          totalFine,
          netAmount
        }
      });
    }

    // Add calculated amounts to request
    req.paymentAmounts = {
      totalAmount,
      totalDiscount,
      totalFine,
      netAmount
    };

    next();
  }

  /**
   * Validate transaction details
   */
  validateTransactionDetails(req, res, next) {
    const { paymentMethod, transactionDetails } = req.body;

    const validationErrors = [];

    switch (paymentMethod) {
      case 'cheque':
        if (!transactionDetails?.chequeNumber) {
          validationErrors.push('Cheque number is required');
        }
        if (!transactionDetails?.chequeDate) {
          validationErrors.push('Cheque date is required');
        }
        if (!transactionDetails?.bankName) {
          validationErrors.push('Bank name is required');
        }
        break;

      case 'bank_transfer':
        if (!transactionDetails?.referenceNumber) {
          validationErrors.push('Transaction reference number is required');
        }
        break;

      case 'online':
      case 'card':
      case 'upi':
        if (!transactionDetails?.onlineTransactionId) {
          validationErrors.push('Online transaction ID is required');
        }
        break;
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Transaction details validation failed',
        errors: validationErrors
      });
    }

    next();
  }

  /**
   * Validate refund request
   */
  async validateRefundRequest(req, res, next) {
    try {
      const { id } = req.params;
      const { amount } = req.body;

      const payment = await Payment.findById(id);

      if (!payment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found'
        });
      }

      // Check if payment can be refunded
      if (payment.paymentStatus === 'refunded') {
        return res.status(400).json({
          success: false,
          message: 'Payment has already been refunded'
        });
      }

      if (payment.paymentStatus !== 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Only completed payments can be refunded'
        });
      }

      // Check refund amount
      if (amount > payment.netAmount) {
        return res.status(400).json({
          success: false,
          message: 'Refund amount cannot exceed payment amount',
          data: {
            paymentAmount: payment.netAmount,
            requestedRefund: amount
          }
        });
      }

      // Check if partial refund already exists
      if (payment.refundDetails?.refundAmount) {
        const totalRefund = payment.refundDetails.refundAmount + amount;
        if (totalRefund > payment.netAmount) {
          return res.status(400).json({
            success: false,
            message: 'Total refund amount exceeds payment amount',
            data: {
              paymentAmount: payment.netAmount,
              existingRefund: payment.refundDetails.refundAmount,
              requestedRefund: amount,
              totalRefund
            }
          });
        }
      }

      // Add payment to request
      req.payment = payment;
      next();
    } catch (error) {
      logger.error('Error validating refund request:', error);
      next(error);
    }
  }

  /**
   * Validate bulk import file
   */
  validateBulkImportFile(req, res, next) {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const allowedTypes = ['csv', 'xlsx', 'xls'];
    const fileExt = req.file.originalname.split('.').pop().toLowerCase();

    if (!allowedTypes.includes(fileExt)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file type. Only CSV and Excel files are allowed'
      });
    }

    // Check file size (10MB max)
    if (req.file.size > 10 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'File size exceeds 10MB limit'
      });
    }

    next();
  }

  /**
   * Sanitize payment data
   */
  sanitizePaymentData(req, res, next) {
    // Sanitize string fields
    if (req.body.remarks) {
      req.body.remarks = req.body.remarks.trim().substring(0, 500);
    }

    if (req.body.tags && Array.isArray(req.body.tags)) {
      req.body.tags = req.body.tags.map(tag =>
        tag.toString().trim().toLowerCase().substring(0, 50)
      );
    }

    // Remove any unexpected fields
    const allowedFields = [
      'studentId',
      'feeCategories',
      'paymentMethod',
      'academicYear',
      'transactionDetails',
      'remarks',
      'tags'
    ];

    Object.keys(req.body).forEach(key => {
      if (!allowedFields.includes(key)) {
        delete req.body[key];
      }
    });

    next();
  }

  /**
   * Rate limiting check for payment creation
   */
  async checkPaymentRateLimit(req, res, next) {
    try {
      const userId = req.user.id;
      const windowMs = 60 * 1000; // 1 minute
      const maxPayments = 5;

      // Count recent payments by this user
      const recentPayments = await Payment.countDocuments({
        processedBy: userId,
        createdAt: { $gte: new Date(Date.now() - windowMs) }
      });

      if (recentPayments >= maxPayments) {
        logger.warn('Payment rate limit exceeded', {
          userId,
          recentPayments,
          maxPayments
        });

        return res.status(429).json({
          success: false,
          message: 'Too many payment requests. Please try again later.',
          retryAfter: windowMs / 1000
        });
      }

      next();
    } catch (error) {
      logger.error('Error checking payment rate limit:', error);
      next(error);
    }
  }

  /**
   * Log payment activity
   */
  logPaymentActivity(action) {
    return (req, res, next) => {
      logger.info(`Payment ${action}`, {
        userId: req.user.id,
        userRole: req.user.role,
        organizationId: req.user.organizationId,
        action,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        timestamp: new Date()
      });
      next();
    };
  }
}

module.exports = new PaymentValidationMiddleware();