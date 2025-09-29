const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const Payment = require('../models/Payment');
const PaymentTransaction = require('../models/PaymentTransaction');
const Student = require('../models/Student');
const FeeCategory = require('../models/FeeCategory');
const logger = require('../utils/logger');

class BulkImportService {
  /**
   * Process bulk payment import from CSV or Excel file
   */
  async processPaymentImport(importData) {
    const {
      file,
      organizationId,
      branchId,
      userId,
      academicYear
    } = importData;

    const results = {
      totalRecords: 0,
      successful: [],
      failed: [],
      warnings: [],
      summary: {}
    };

    try {
      // Determine file type and parse accordingly
      const fileExt = path.extname(file.originalname).toLowerCase();
      let records = [];

      if (fileExt === '.csv') {
        records = await this.parseCSV(file.path);
      } else if (['.xlsx', '.xls'].includes(fileExt)) {
        records = await this.parseExcel(file.path);
      } else {
        throw new Error('Unsupported file format');
      }

      results.totalRecords = records.length;

      // Validate and process each record
      for (let i = 0; i < records.length; i++) {
        const record = records[i];
        const rowNumber = i + 2; // Account for header row

        try {
          // Validate record
          const validation = await this.validateImportRecord(record, rowNumber);

          if (!validation.isValid) {
            results.failed.push({
              row: rowNumber,
              data: record,
              errors: validation.errors
            });
            continue;
          }

          // Process payment
          const paymentResult = await this.processImportRecord({
            record: validation.processedData,
            organizationId,
            branchId,
            userId,
            academicYear
          });

          results.successful.push({
            row: rowNumber,
            paymentId: paymentResult.paymentId,
            receiptNumber: paymentResult.receiptNumber,
            amount: paymentResult.amount
          });

          if (validation.warnings.length > 0) {
            results.warnings.push({
              row: rowNumber,
              warnings: validation.warnings
            });
          }
        } catch (error) {
          results.failed.push({
            row: rowNumber,
            data: record,
            error: error.message
          });
        }
      }

      // Generate summary
      results.summary = this.generateImportSummary(results);

      // Clean up temporary file
      fs.unlinkSync(file.path);

      return results;
    } catch (error) {
      logger.error('Error processing bulk import:', error);

      // Clean up temporary file on error
      if (file && file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }

      throw error;
    }
  }

  /**
   * Parse CSV file
   */
  parseCSV(filePath) {
    return new Promise((resolve, reject) => {
      const records = [];

      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => records.push(data))
        .on('end', () => resolve(records))
        .on('error', (error) => reject(error));
    });
  }

  /**
   * Parse Excel file
   */
  async parseExcel(filePath) {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = workbook.getWorksheet(1);
    const records = [];
    const headers = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) {
        // Extract headers
        row.values.forEach((value, index) => {
          if (value) headers[index] = value.toString().trim();
        });
      } else {
        // Extract data
        const record = {};
        row.values.forEach((value, index) => {
          if (headers[index]) {
            record[headers[index]] = value;
          }
        });

        if (Object.keys(record).length > 0) {
          records.push(record);
        }
      }
    });

    return records;
  }

  /**
   * Validate import record
   */
  async validateImportRecord(record, rowNumber) {
    const errors = [];
    const warnings = [];
    const processedData = {};

    // Required fields validation
    const requiredFields = [
      'studentId',
      'amount',
      'paymentMethod',
      'paymentDate',
      'feeCategory'
    ];

    for (const field of requiredFields) {
      if (!record[field]) {
        errors.push(`Missing required field: ${field}`);
      }
    }

    if (errors.length > 0) {
      return { isValid: false, errors };
    }

    // Validate student ID
    const student = await Student.findOne({
      studentId: record.studentId.toString().trim()
    });

    if (!student) {
      errors.push(`Student not found: ${record.studentId}`);
    } else {
      processedData.studentId = student._id;
    }

    // Validate amount
    const amount = parseFloat(record.amount);
    if (isNaN(amount) || amount <= 0) {
      errors.push(`Invalid amount: ${record.amount}`);
    } else {
      processedData.amount = amount;
    }

    // Validate payment method
    const validPaymentMethods = ['cash', 'cheque', 'bank_transfer', 'online', 'card', 'upi', 'wallet'];
    const paymentMethod = record.paymentMethod.toString().toLowerCase().replace(/\s+/g, '_');

    if (!validPaymentMethods.includes(paymentMethod)) {
      errors.push(`Invalid payment method: ${record.paymentMethod}`);
    } else {
      processedData.paymentMethod = paymentMethod;
    }

    // Validate payment date
    const paymentDate = new Date(record.paymentDate);
    if (isNaN(paymentDate.getTime())) {
      errors.push(`Invalid payment date: ${record.paymentDate}`);
    } else {
      processedData.paymentDate = paymentDate;

      // Warning for future dates
      if (paymentDate > new Date()) {
        warnings.push('Payment date is in the future');
      }
    }

    // Validate fee category
    const feeCategory = await FeeCategory.findOne({
      $or: [
        { code: record.feeCategory },
        { name: record.feeCategory }
      ]
    });

    if (!feeCategory) {
      errors.push(`Fee category not found: ${record.feeCategory}`);
    } else {
      processedData.feeCategoryId = feeCategory._id;
      processedData.feeCategoryName = feeCategory.name;
    }

    // Optional fields
    if (record.discount) {
      const discount = parseFloat(record.discount);
      if (!isNaN(discount) && discount >= 0) {
        processedData.discount = discount;
      }
    }

    if (record.fine) {
      const fine = parseFloat(record.fine);
      if (!isNaN(fine) && fine >= 0) {
        processedData.fine = fine;
      }
    }

    if (record.receiptNumber) {
      // Check for duplicate receipt number
      const existingPayment = await Payment.findOne({
        receiptNumber: record.receiptNumber
      });

      if (existingPayment) {
        warnings.push(`Duplicate receipt number: ${record.receiptNumber}`);
      } else {
        processedData.receiptNumber = record.receiptNumber;
      }
    }

    if (record.transactionId) {
      processedData.transactionId = record.transactionId;
    }

    if (record.remarks) {
      processedData.remarks = record.remarks;
    }

    // Check for duplicate payment
    const duplicateCheck = await this.checkDuplicateImport(processedData);
    if (duplicateCheck) {
      warnings.push('Possible duplicate payment detected');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      processedData
    };
  }

  /**
   * Check for duplicate imports
   */
  async checkDuplicateImport(data) {
    const cutoffTime = new Date(data.paymentDate);
    cutoffTime.setHours(0, 0, 0, 0);
    const nextDay = new Date(cutoffTime);
    nextDay.setDate(nextDay.getDate() + 1);

    const duplicate = await Payment.findOne({
      studentId: data.studentId,
      netAmount: data.amount,
      paymentMethod: data.paymentMethod,
      paymentDate: {
        $gte: cutoffTime,
        $lt: nextDay
      },
      paymentStatus: 'completed'
    });

    return duplicate;
  }

  /**
   * Process individual import record
   */
  async processImportRecord(importInfo) {
    const {
      record,
      organizationId,
      branchId,
      userId,
      academicYear
    } = importInfo;

    const session = await Payment.startSession();
    session.startTransaction();

    try {
      // Create payment details
      const paymentDetails = [{
        feeCategory: record.feeCategoryId,
        feeName: record.feeCategoryName,
        amount: record.amount,
        discount: record.discount || 0,
        fine: record.fine || 0,
        netAmount: record.amount - (record.discount || 0) + (record.fine || 0),
        description: record.remarks || 'Bulk import'
      }];

      // Create payment record
      const payment = new Payment({
        paymentId: `PAY-${organizationId}-${branchId}-${Date.now()}`,
        organizationId,
        branchId,
        receiptNumber: record.receiptNumber || this.generateReceiptNumber(branchId),
        studentId: record.studentId,
        userId,
        academicYear,
        paymentType: 'fee_payment',
        paymentStatus: 'completed',
        paymentMethod: record.paymentMethod,
        paymentDetails,
        totalAmount: record.amount,
        totalDiscount: record.discount || 0,
        totalFine: record.fine || 0,
        netAmount: record.amount - (record.discount || 0) + (record.fine || 0),
        paymentDate: record.paymentDate,
        transactionDetails: {
          referenceNumber: record.transactionId,
          importedFrom: 'bulk_import',
          importedBy: userId,
          importedAt: new Date()
        },
        processedBy: userId,
        remarks: record.remarks || 'Imported via bulk upload',
        metadata: {
          source: 'bulk_import',
          importBatch: `BATCH-${Date.now()}`
        }
      });

      await payment.save({ session });

      // Create transaction record
      const transaction = new PaymentTransaction({
        organizationId,
        branchId,
        paymentId: payment._id,
        studentId: record.studentId,
        transactionType: 'payment',
        transactionStatus: 'completed',
        amount: payment.totalAmount,
        netAmount: payment.netAmount,
        paymentMethod: payment.paymentMethod,
        transactionDate: payment.paymentDate,
        feeBreakdown: paymentDetails,
        remarks: 'Bulk import transaction'
      });

      await transaction.save({ session });

      await session.commitTransaction();

      return {
        paymentId: payment._id,
        receiptNumber: payment.receiptNumber,
        amount: payment.netAmount
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Generate receipt number
   */
  generateReceiptNumber(branchId) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `RCP-${branchId}-${year}${month}${day}-${random}`;
  }

  /**
   * Generate import summary
   */
  generateImportSummary(results) {
    const totalAmount = results.successful.reduce((sum, record) => sum + record.amount, 0);

    return {
      totalRecords: results.totalRecords,
      successfulImports: results.successful.length,
      failedImports: results.failed.length,
      warningsCount: results.warnings.length,
      totalAmountImported: totalAmount,
      successRate: results.totalRecords > 0
        ? Math.round((results.successful.length / results.totalRecords) * 100)
        : 0,
      timestamp: new Date(),
      errors: this.summarizeErrors(results.failed),
      warnings: this.summarizeWarnings(results.warnings)
    };
  }

  /**
   * Summarize errors from failed imports
   */
  summarizeErrors(failedRecords) {
    const errorSummary = {};

    failedRecords.forEach(record => {
      const errors = record.errors || [record.error];
      errors.forEach(error => {
        if (!errorSummary[error]) {
          errorSummary[error] = {
            count: 0,
            rows: []
          };
        }
        errorSummary[error].count++;
        if (errorSummary[error].rows.length < 5) {
          errorSummary[error].rows.push(record.row);
        }
      });
    });

    return errorSummary;
  }

  /**
   * Summarize warnings
   */
  summarizeWarnings(warningRecords) {
    const warningSummary = {};

    warningRecords.forEach(record => {
      record.warnings.forEach(warning => {
        if (!warningSummary[warning]) {
          warningSummary[warning] = {
            count: 0,
            rows: []
          };
        }
        warningSummary[warning].count++;
        if (warningSummary[warning].rows.length < 5) {
          warningSummary[warning].rows.push(record.row);
        }
      });
    });

    return warningSummary;
  }

  /**
   * Generate import template
   */
  async generateImportTemplate(format = 'excel') {
    if (format === 'csv') {
      return this.generateCSVTemplate();
    } else {
      return this.generateExcelTemplate();
    }
  }

  /**
   * Generate CSV template
   */
  generateCSVTemplate() {
    const headers = [
      'studentId',
      'amount',
      'paymentMethod',
      'paymentDate',
      'feeCategory',
      'discount',
      'fine',
      'receiptNumber',
      'transactionId',
      'remarks'
    ];

    const sampleData = [
      'STU001',
      '50000',
      'cash',
      '2024-01-15',
      'TUITION',
      '0',
      '0',
      'RCP-001',
      'TXN-001',
      'Sample payment'
    ];

    const csvContent = headers.join(',') + '\n' + sampleData.join(',');
    return Buffer.from(csvContent, 'utf-8');
  }

  /**
   * Generate Excel template
   */
  async generateExcelTemplate() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Payment Import');

    // Add headers
    const headers = [
      { header: 'studentId', key: 'studentId', width: 15 },
      { header: 'amount', key: 'amount', width: 12 },
      { header: 'paymentMethod', key: 'paymentMethod', width: 15 },
      { header: 'paymentDate', key: 'paymentDate', width: 15 },
      { header: 'feeCategory', key: 'feeCategory', width: 20 },
      { header: 'discount', key: 'discount', width: 10 },
      { header: 'fine', key: 'fine', width: 10 },
      { header: 'receiptNumber', key: 'receiptNumber', width: 20 },
      { header: 'transactionId', key: 'transactionId', width: 20 },
      { header: 'remarks', key: 'remarks', width: 30 }
    ];

    worksheet.columns = headers;

    // Style headers
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Add sample data
    worksheet.addRow({
      studentId: 'STU001',
      amount: 50000,
      paymentMethod: 'cash',
      paymentDate: '2024-01-15',
      feeCategory: 'TUITION',
      discount: 0,
      fine: 0,
      receiptNumber: 'RCP-001',
      transactionId: 'TXN-001',
      remarks: 'Sample payment'
    });

    // Add data validation and comments
    worksheet.getCell('A1').note = 'Enter the student ID as it appears in the system';
    worksheet.getCell('B1').note = 'Enter the payment amount (numbers only)';
    worksheet.getCell('C1').note = 'Valid methods: cash, cheque, bank_transfer, online, card, upi, wallet';
    worksheet.getCell('D1').note = 'Date format: YYYY-MM-DD';
    worksheet.getCell('E1').note = 'Enter fee category code or name';

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
  }
}

module.exports = new BulkImportService();