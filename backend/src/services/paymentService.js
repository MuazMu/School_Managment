const Payment = require('../models/Payment');
const PaymentTransaction = require('../models/PaymentTransaction');
const FeeCategory = require('../models/FeeCategory');
const Student = require('../models/Student');
const logger = require('../utils/logger');

class PaymentService {
  /**
   * Process payment data and calculate amounts
   */
  async processPaymentData(paymentInfo) {
    try {
      const {
        studentId,
        feeCategories,
        paymentMethod,
        academicYear,
        transactionDetails,
        remarks,
        organizationId,
        branchId,
        userId,
        processedBy
      } = paymentInfo;

      // Process fee categories and calculate amounts
      const paymentDetails = [];
      let totalAmount = 0;
      let totalDiscount = 0;
      let totalFine = 0;

      for (const categoryData of feeCategories) {
        const feeCategory = await FeeCategory.findById(categoryData.feeCategoryId);

        if (!feeCategory) {
          throw new Error(`Fee category not found: ${categoryData.feeCategoryId}`);
        }

        // Calculate fine if applicable
        let fineAmount = 0;
        if (feeCategory.fineSettings.applicable && categoryData.isLate) {
          fineAmount = this.calculateFine(
            feeCategory.fineSettings,
            categoryData.dueDate,
            categoryData.amount
          );
        }

        // Calculate discount if applicable
        let discountAmount = 0;
        if (categoryData.discount) {
          discountAmount = this.calculateDiscount(
            categoryData.discount,
            categoryData.amount,
            feeCategory.discountSettings
          );
        }

        // Check for early payment discount
        if (feeCategory.discountSettings.earlyPaymentDiscount > 0) {
          const earlyDiscountEligible = this.checkEarlyPaymentEligibility(
            feeCategory.dueDate,
            feeCategory.discountSettings.earlyPaymentDays
          );

          if (earlyDiscountEligible) {
            discountAmount += (categoryData.amount * feeCategory.discountSettings.earlyPaymentDiscount) / 100;
          }
        }

        const netAmount = categoryData.amount - discountAmount + fineAmount;

        paymentDetails.push({
          feeCategory: feeCategory._id,
          feeName: feeCategory.name,
          amount: categoryData.amount,
          discount: discountAmount,
          fine: fineAmount,
          netAmount: netAmount,
          description: categoryData.description || feeCategory.description
        });

        totalAmount += categoryData.amount;
        totalDiscount += discountAmount;
        totalFine += fineAmount;
      }

      const netAmount = totalAmount - totalDiscount + totalFine;

      // Generate payment ID
      const paymentId = this.generatePaymentId(organizationId, branchId);

      return {
        paymentId,
        organizationId,
        branchId,
        studentId,
        userId,
        academicYear,
        paymentType: 'fee_payment',
        paymentStatus: 'completed',
        paymentMethod,
        paymentDetails,
        totalAmount,
        totalDiscount,
        totalFine,
        netAmount,
        paymentDate: new Date(),
        transactionDetails,
        processedBy,
        remarks,
        metadata: {
          ipAddress: transactionDetails?.ipAddress,
          sessionId: transactionDetails?.sessionId
        }
      };
    } catch (error) {
      logger.error('Error processing payment data:', error);
      throw error;
    }
  }

  /**
   * Calculate fine amount based on settings
   */
  calculateFine(fineSettings, dueDate, amount) {
    if (!fineSettings.applicable) return 0;

    const currentDate = new Date();
    const dueDateObj = new Date(dueDate);
    const daysLate = Math.floor((currentDate - dueDateObj) / (1000 * 60 * 60 * 24));

    if (daysLate <= fineSettings.gracePeriod) return 0;

    let fineAmount = 0;
    const daysAfterGrace = daysLate - fineSettings.gracePeriod;

    switch (fineSettings.type) {
      case 'fixed':
        fineAmount = fineSettings.amount;
        break;
      case 'percentage':
        fineAmount = (amount * fineSettings.amount) / 100;
        break;
      case 'daily':
        fineAmount = fineSettings.amount * daysAfterGrace;
        break;
      default:
        fineAmount = 0;
    }

    // Apply max fine limit if set
    if (fineSettings.maxAmount && fineAmount > fineSettings.maxAmount) {
      fineAmount = fineSettings.maxAmount;
    }

    return fineAmount;
  }

  /**
   * Calculate discount amount based on settings
   */
  calculateDiscount(discountInfo, amount, discountSettings) {
    if (!discountSettings.allowDiscount) return 0;

    let discountAmount = 0;

    if (discountInfo.type === 'percentage') {
      const discountPercentage = Math.min(
        discountInfo.value,
        discountSettings.maxDiscountPercentage
      );
      discountAmount = (amount * discountPercentage) / 100;
    } else if (discountInfo.type === 'fixed') {
      discountAmount = Math.min(discountInfo.value, amount);
    }

    return discountAmount;
  }

  /**
   * Check if payment is eligible for early payment discount
   */
  checkEarlyPaymentEligibility(dueDate, earlyPaymentDays) {
    if (!dueDate || !earlyPaymentDays) return false;

    const currentDate = new Date();
    const dueDateObj = new Date(dueDate);
    const earlyPaymentCutoff = new Date(dueDateObj);
    earlyPaymentCutoff.setDate(earlyPaymentCutoff.getDate() - earlyPaymentDays);

    return currentDate <= earlyPaymentCutoff;
  }

  /**
   * Generate unique payment ID
   */
  generatePaymentId(organizationId, branchId) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `PAY-${organizationId}-${branchId}-${timestamp}-${random}`;
  }

  /**
   * Validate payment before processing
   */
  async validatePayment(paymentData) {
    const errors = [];

    // Check student exists
    const student = await Student.findById(paymentData.studentId);
    if (!student) {
      errors.push('Student not found');
    }

    // Validate fee categories
    for (const categoryData of paymentData.feeCategories) {
      const feeCategory = await FeeCategory.findById(categoryData.feeCategoryId);
      if (!feeCategory) {
        errors.push(`Invalid fee category: ${categoryData.feeCategoryId}`);
      }
      if (feeCategory && !feeCategory.isActive) {
        errors.push(`Fee category is inactive: ${feeCategory.name}`);
      }
    }

    // Check for duplicate payment
    const duplicateCheck = await this.checkDuplicatePayment(
      paymentData.studentId,
      paymentData.totalAmount,
      paymentData.paymentMethod
    );

    if (duplicateCheck) {
      errors.push('Possible duplicate payment detected');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Check for duplicate payments
   */
  async checkDuplicatePayment(studentId, amount, paymentMethod, timeWindow = 300) {
    const cutoffTime = new Date(Date.now() - timeWindow * 1000);

    const duplicate = await Payment.findOne({
      studentId,
      netAmount: amount,
      paymentMethod,
      paymentStatus: { $in: ['completed', 'pending'] },
      paymentDate: { $gte: cutoffTime }
    });

    return duplicate;
  }

  /**
   * Get payment summary for a student
   */
  async getStudentPaymentSummary(studentId, academicYear) {
    try {
      const payments = await Payment.find({
        studentId,
        academicYear,
        paymentStatus: 'completed',
        isDeleted: false
      }).populate('paymentDetails.feeCategory');

      const summary = {
        totalPaid: 0,
        totalDiscount: 0,
        totalFine: 0,
        paymentsByCategory: {},
        recentPayments: [],
        paymentMethods: {}
      };

      payments.forEach(payment => {
        summary.totalPaid += payment.netAmount;
        summary.totalDiscount += payment.totalDiscount;
        summary.totalFine += payment.totalFine;

        // Group by category
        payment.paymentDetails.forEach(detail => {
          const categoryName = detail.feeName;
          if (!summary.paymentsByCategory[categoryName]) {
            summary.paymentsByCategory[categoryName] = {
              amount: 0,
              count: 0
            };
          }
          summary.paymentsByCategory[categoryName].amount += detail.netAmount;
          summary.paymentsByCategory[categoryName].count += 1;
        });

        // Count payment methods
        if (!summary.paymentMethods[payment.paymentMethod]) {
          summary.paymentMethods[payment.paymentMethod] = 0;
        }
        summary.paymentMethods[payment.paymentMethod] += 1;
      });

      // Get recent payments
      summary.recentPayments = payments
        .sort((a, b) => b.paymentDate - a.paymentDate)
        .slice(0, 5)
        .map(payment => ({
          receiptNumber: payment.receiptNumber,
          amount: payment.netAmount,
          date: payment.paymentDate,
          method: payment.paymentMethod
        }));

      return summary;
    } catch (error) {
      logger.error('Error getting student payment summary:', error);
      throw error;
    }
  }

  /**
   * Calculate pending fees for a student
   */
  async calculatePendingFees(studentId, academicYear) {
    try {
      // Get student's applicable fee structure
      const student = await Student.findById(studentId);
      if (!student) {
        throw new Error('Student not found');
      }

      // Get all applicable fee categories for the student's grade
      const feeCategories = await FeeCategory.find({
        organizationId: student.organizationId,
        branchId: student.branchId,
        applicableGrades: student.currentGrade.gradeLevel,
        applicableAcademicYears: academicYear,
        isActive: true
      });

      // Get all completed payments for the academic year
      const payments = await Payment.find({
        studentId,
        academicYear,
        paymentStatus: 'completed',
        isDeleted: false
      });

      // Calculate total fees and paid amounts
      const feeStructure = {};
      let totalFees = 0;
      let totalPaid = 0;

      feeCategories.forEach(category => {
        feeStructure[category._id.toString()] = {
          categoryId: category._id,
          name: category.name,
          amount: category.amount,
          paid: 0,
          pending: category.amount
        };
        totalFees += category.amount;
      });

      // Update paid amounts
      payments.forEach(payment => {
        totalPaid += payment.netAmount;
        payment.paymentDetails.forEach(detail => {
          const categoryId = detail.feeCategory.toString();
          if (feeStructure[categoryId]) {
            feeStructure[categoryId].paid += detail.netAmount;
            feeStructure[categoryId].pending = Math.max(
              0,
              feeStructure[categoryId].amount - feeStructure[categoryId].paid
            );
          }
        });
      });

      return {
        totalFees,
        totalPaid,
        totalPending: totalFees - totalPaid,
        feeStructure: Object.values(feeStructure),
        lastPaymentDate: payments.length > 0
          ? Math.max(...payments.map(p => p.paymentDate))
          : null
      };
    } catch (error) {
      logger.error('Error calculating pending fees:', error);
      throw error;
    }
  }

  /**
   * Apply bulk discount to multiple students
   */
  async applyBulkDiscount(studentIds, discountInfo, userId) {
    const results = {
      successful: [],
      failed: []
    };

    for (const studentId of studentIds) {
      try {
        // Get pending fees for student
        const pendingFees = await this.calculatePendingFees(
          studentId,
          discountInfo.academicYear
        );

        if (pendingFees.totalPending <= 0) {
          results.failed.push({
            studentId,
            reason: 'No pending fees'
          });
          continue;
        }

        // Create discount record
        const discountData = {
          studentId,
          discountType: discountInfo.type,
          discountValue: discountInfo.value,
          reason: discountInfo.reason,
          appliedBy: userId,
          appliedDate: new Date(),
          academicYear: discountInfo.academicYear
        };

        // Store discount information (you might want to create a separate Discount model)
        results.successful.push({
          studentId,
          discountApplied: discountData
        });
      } catch (error) {
        results.failed.push({
          studentId,
          reason: error.message
        });
      }
    }

    return results;
  }

  /**
   * Generate payment reminder for pending fees
   */
  async generatePaymentReminders(filters = {}) {
    try {
      const { organizationId, branchId, minPendingAmount = 0 } = filters;

      // Get all students with pending fees
      const students = await Student.find({
        organizationId,
        branchId,
        status: 'active'
      });

      const reminders = [];

      for (const student of students) {
        const pendingFees = await this.calculatePendingFees(
          student._id,
          filters.academicYear
        );

        if (pendingFees.totalPending >= minPendingAmount) {
          // Check for upcoming due dates
          const upcomingDues = await this.getUpcomingDueDates(
            student._id,
            filters.academicYear
          );

          reminders.push({
            studentId: student._id,
            studentName: student.name,
            totalPending: pendingFees.totalPending,
            upcomingDues,
            lastPaymentDate: pendingFees.lastPaymentDate,
            reminderType: this.determineReminderType(pendingFees, upcomingDues)
          });
        }
      }

      return reminders;
    } catch (error) {
      logger.error('Error generating payment reminders:', error);
      throw error;
    }
  }

  /**
   * Get upcoming due dates for a student
   */
  async getUpcomingDueDates(studentId, academicYear) {
    const student = await Student.findById(studentId);
    const feeCategories = await FeeCategory.find({
      organizationId: student.organizationId,
      branchId: student.branchId,
      applicableGrades: student.currentGrade.gradeLevel,
      applicableAcademicYears: academicYear,
      isActive: true,
      dueDate: { $gte: new Date() }
    }).sort({ dueDate: 1 });

    return feeCategories.map(category => ({
      categoryName: category.name,
      amount: category.amount,
      dueDate: category.dueDate
    }));
  }

  /**
   * Determine reminder type based on payment status
   */
  determineReminderType(pendingFees, upcomingDues) {
    const daysSinceLastPayment = pendingFees.lastPaymentDate
      ? Math.floor((new Date() - pendingFees.lastPaymentDate) / (1000 * 60 * 60 * 24))
      : null;

    if (daysSinceLastPayment && daysSinceLastPayment > 90) {
      return 'overdue_critical';
    } else if (daysSinceLastPayment && daysSinceLastPayment > 60) {
      return 'overdue_high';
    } else if (daysSinceLastPayment && daysSinceLastPayment > 30) {
      return 'overdue_medium';
    } else if (upcomingDues.length > 0) {
      const nextDue = new Date(upcomingDues[0].dueDate);
      const daysUntilDue = Math.floor((nextDue - new Date()) / (1000 * 60 * 60 * 24));

      if (daysUntilDue <= 7) {
        return 'upcoming_urgent';
      } else if (daysUntilDue <= 15) {
        return 'upcoming_soon';
      }
    }

    return 'normal';
  }

  /**
   * Process online payment callback
   */
  async processOnlinePaymentCallback(callbackData) {
    try {
      const { transactionId, status, gatewayResponse } = callbackData;

      // Find the transaction
      const transaction = await PaymentTransaction.findOne({
        'gatewayDetails.gatewayOrderId': transactionId
      });

      if (!transaction) {
        throw new Error('Transaction not found');
      }

      // Update transaction status
      transaction.transactionStatus = status === 'success' ? 'completed' : 'failed';
      transaction.gatewayDetails.gatewayResponse = gatewayResponse;
      transaction.gatewayDetails.gatewayStatus = status;

      if (status === 'success') {
        // Update payment status
        const payment = await Payment.findById(transaction.paymentId);
        payment.paymentStatus = 'completed';
        await payment.save();
      }

      await transaction.save();

      return {
        success: status === 'success',
        transaction,
        message: status === 'success'
          ? 'Payment processed successfully'
          : 'Payment failed'
      };
    } catch (error) {
      logger.error('Error processing online payment callback:', error);
      throw error;
    }
  }
}

module.exports = new PaymentService();