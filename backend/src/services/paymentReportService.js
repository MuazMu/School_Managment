const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const moment = require('moment');
const Payment = require('../models/Payment');
const Student = require('../models/Student');
const FeeCategory = require('../models/FeeCategory');
const Organization = require('../models/Organization');
const logger = require('../utils/logger');

class PaymentReportService {
  /**
   * Generate payment report based on type and format
   */
  async generatePaymentReport(options) {
    const {
      reportType,
      format,
      filters
    } = options;

    try {
      // Get report data based on type
      let reportData;
      switch (reportType) {
        case 'summary':
          reportData = await this.generateSummaryReport(filters);
          break;
        case 'detailed':
          reportData = await this.generateDetailedReport(filters);
          break;
        case 'collection':
          reportData = await this.generateCollectionReport(filters);
          break;
        case 'defaulters':
          reportData = await this.generateDefaultersReport(filters);
          break;
        case 'category-wise':
          reportData = await this.generateCategoryWiseReport(filters);
          break;
        case 'student-ledger':
          reportData = await this.generateStudentLedgerReport(filters);
          break;
        case 'reconciliation':
          reportData = await this.generateReconciliationReport(filters);
          break;
        case 'tax':
          reportData = await this.generateTaxReport(filters);
          break;
        default:
          reportData = await this.generateSummaryReport(filters);
      }

      // Format report based on requested format
      if (format === 'pdf') {
        return await this.generatePDFReport(reportData, reportType);
      } else if (format === 'excel') {
        return await this.generateExcelReport(reportData, reportType);
      } else if (format === 'csv') {
        return await this.generateCSVReport(reportData, reportType);
      } else {
        return reportData; // Return JSON data
      }
    } catch (error) {
      logger.error('Error generating payment report:', error);
      throw error;
    }
  }

  /**
   * Generate summary report
   */
  async generateSummaryReport(filters) {
    const query = this.buildReportQuery(filters);

    const [payments, stats, monthlyTrend, categoryBreakdown] = await Promise.all([
      Payment.find(query)
        .populate('studentId', 'studentId')
        .populate({
          path: 'studentId',
          populate: {
            path: 'userId',
            select: 'personalInfo.firstName personalInfo.lastName'
          }
        })
        .sort({ paymentDate: -1 })
        .limit(100)
        .lean(),

      Payment.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$netAmount' },
            totalTransactions: { $sum: 1 },
            avgTransaction: { $avg: '$netAmount' },
            totalDiscount: { $sum: '$totalDiscount' },
            totalFine: { $sum: '$totalFine' }
          }
        }
      ]),

      Payment.aggregate([
        { $match: query },
        {
          $group: {
            _id: {
              year: { $year: '$paymentDate' },
              month: { $month: '$paymentDate' }
            },
            revenue: { $sum: '$netAmount' },
            transactions: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),

      this.getCategoryBreakdownForReport(query)
    ]);

    const organization = await Organization.findById(filters.organizationId);

    return {
      organization: {
        name: organization?.name || 'Organization',
        address: organization?.address || '',
        phone: organization?.phone || ''
      },
      reportDate: new Date(),
      dateRange: {
        from: filters.startDate || 'Beginning',
        to: filters.endDate || 'Current'
      },
      summary: stats[0] || {
        totalRevenue: 0,
        totalTransactions: 0,
        avgTransaction: 0,
        totalDiscount: 0,
        totalFine: 0
      },
      monthlyTrend,
      categoryBreakdown,
      recentPayments: payments.map(p => ({
        receiptNumber: p.receiptNumber,
        studentName: p.studentId?.userId?.personalInfo
          ? `${p.studentId.userId.personalInfo.firstName} ${p.studentId.userId.personalInfo.lastName}`
          : 'Unknown',
        amount: p.netAmount,
        date: p.paymentDate,
        method: p.paymentMethod,
        status: p.paymentStatus
      }))
    };
  }

  /**
   * Generate detailed report
   */
  async generateDetailedReport(filters) {
    const query = this.buildReportQuery(filters);

    const payments = await Payment.find(query)
      .populate('studentId')
      .populate({
        path: 'studentId',
        populate: {
          path: 'userId',
          select: 'personalInfo'
        }
      })
      .populate('paymentDetails.feeCategory')
      .populate('processedBy', 'personalInfo')
      .sort({ paymentDate: -1 })
      .lean();

    const detailedData = payments.map(payment => ({
      receiptNumber: payment.receiptNumber,
      paymentDate: payment.paymentDate,
      studentId: payment.studentId?.studentId,
      studentName: payment.studentId?.userId?.personalInfo
        ? `${payment.studentId.userId.personalInfo.firstName} ${payment.studentId.userId.personalInfo.lastName}`
        : 'Unknown',
      grade: payment.studentId?.currentGrade?.gradeLevel,
      section: payment.studentId?.currentGrade?.section,
      feeDetails: payment.paymentDetails.map(detail => ({
        category: detail.feeCategory?.name || detail.feeName,
        amount: detail.amount,
        discount: detail.discount,
        fine: detail.fine,
        net: detail.netAmount
      })),
      totalAmount: payment.totalAmount,
      totalDiscount: payment.totalDiscount,
      totalFine: payment.totalFine,
      netAmount: payment.netAmount,
      paymentMethod: payment.paymentMethod,
      transactionId: payment.transactionDetails?.referenceNumber,
      processedBy: payment.processedBy?.personalInfo
        ? `${payment.processedBy.personalInfo.firstName} ${payment.processedBy.personalInfo.lastName}`
        : 'System',
      status: payment.paymentStatus,
      remarks: payment.remarks
    }));

    return {
      reportTitle: 'Detailed Payment Report',
      generatedAt: new Date(),
      filters: this.formatFilters(filters),
      totalRecords: detailedData.length,
      data: detailedData
    };
  }

  /**
   * Generate collection report
   */
  async generateCollectionReport(filters) {
    const query = this.buildReportQuery(filters);

    // Group by collection date and user
    const collections = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$paymentDate' } },
            collectedBy: '$processedBy'
          },
          totalAmount: { $sum: '$netAmount' },
          transactions: { $sum: 1 },
          cash: {
            $sum: {
              $cond: [{ $eq: ['$paymentMethod', 'cash'] }, '$netAmount', 0]
            }
          },
          online: {
            $sum: {
              $cond: [{ $in: ['$paymentMethod', ['online', 'card', 'upi', 'wallet']] }, '$netAmount', 0]
            }
          },
          cheque: {
            $sum: {
              $cond: [{ $eq: ['$paymentMethod', 'cheque'] }, '$netAmount', 0]
            }
          },
          bankTransfer: {
            $sum: {
              $cond: [{ $eq: ['$paymentMethod', 'bank_transfer'] }, '$netAmount', 0]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id.collectedBy',
          foreignField: '_id',
          as: 'collectorInfo'
        }
      },
      { $unwind: { path: '$collectorInfo', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          date: '$_id.date',
          collector: {
            $concat: [
              '$collectorInfo.personalInfo.firstName',
              ' ',
              '$collectorInfo.personalInfo.lastName'
            ]
          },
          totalAmount: 1,
          transactions: 1,
          cash: 1,
          online: 1,
          cheque: 1,
          bankTransfer: 1
        }
      },
      { $sort: { date: -1 } }
    ]);

    const summary = collections.reduce((acc, col) => ({
      totalCollected: acc.totalCollected + col.totalAmount,
      totalTransactions: acc.totalTransactions + col.transactions,
      totalCash: acc.totalCash + col.cash,
      totalOnline: acc.totalOnline + col.online,
      totalCheque: acc.totalCheque + col.cheque,
      totalBankTransfer: acc.totalBankTransfer + col.bankTransfer
    }), {
      totalCollected: 0,
      totalTransactions: 0,
      totalCash: 0,
      totalOnline: 0,
      totalCheque: 0,
      totalBankTransfer: 0
    });

    return {
      reportTitle: 'Collection Report',
      generatedAt: new Date(),
      filters: this.formatFilters(filters),
      summary,
      collections
    };
  }

  /**
   * Generate defaulters report
   */
  async generateDefaultersReport(filters) {
    const defaulters = await Payment.getDefaulters(
      filters.organizationId,
      filters.branchId,
      filters.minAmount || 1000
    );

    const categorizedDefaulters = {
      critical: defaulters.filter(d => d.pendingAmount > 100000),
      high: defaulters.filter(d => d.pendingAmount > 50000 && d.pendingAmount <= 100000),
      medium: defaulters.filter(d => d.pendingAmount > 25000 && d.pendingAmount <= 50000),
      low: defaulters.filter(d => d.pendingAmount <= 25000)
    };

    return {
      reportTitle: 'Fee Defaulters Report',
      generatedAt: new Date(),
      filters: this.formatFilters(filters),
      summary: {
        totalDefaulters: defaulters.length,
        totalPendingAmount: defaulters.reduce((sum, d) => sum + d.pendingAmount, 0),
        criticalCount: categorizedDefaulters.critical.length,
        highCount: categorizedDefaulters.high.length,
        mediumCount: categorizedDefaulters.medium.length,
        lowCount: categorizedDefaulters.low.length
      },
      defaulters: categorizedDefaulters
    };
  }

  /**
   * Generate category-wise report
   */
  async generateCategoryWiseReport(filters) {
    const query = this.buildReportQuery(filters);

    const categoryData = await Payment.aggregate([
      { $match: query },
      { $unwind: '$paymentDetails' },
      {
        $lookup: {
          from: 'feecategories',
          localField: 'paymentDetails.feeCategory',
          foreignField: '_id',
          as: 'categoryInfo'
        }
      },
      { $unwind: '$categoryInfo' },
      {
        $group: {
          _id: {
            categoryId: '$categoryInfo._id',
            categoryName: '$categoryInfo.name',
            categoryType: '$categoryInfo.category'
          },
          totalCollected: { $sum: '$paymentDetails.netAmount' },
          totalDiscount: { $sum: '$paymentDetails.discount' },
          totalFine: { $sum: '$paymentDetails.fine' },
          transactions: { $sum: 1 },
          uniqueStudents: { $addToSet: '$studentId' }
        }
      },
      {
        $project: {
          category: '$_id.categoryName',
          type: '$_id.categoryType',
          collected: '$totalCollected',
          discount: '$totalDiscount',
          fine: '$totalFine',
          transactions: 1,
          studentCount: { $size: '$uniqueStudents' }
        }
      },
      { $sort: { collected: -1 } }
    ]);

    const totalCollected = categoryData.reduce((sum, cat) => sum + cat.collected, 0);

    return {
      reportTitle: 'Category-wise Payment Report',
      generatedAt: new Date(),
      filters: this.formatFilters(filters),
      summary: {
        totalCategories: categoryData.length,
        totalCollected,
        avgPerCategory: categoryData.length > 0 ? totalCollected / categoryData.length : 0
      },
      categories: categoryData.map(cat => ({
        ...cat,
        percentage: ((cat.collected / totalCollected) * 100).toFixed(2)
      }))
    };
  }

  /**
   * Generate student ledger report
   */
  async generateStudentLedgerReport(filters) {
    if (!filters.studentId) {
      throw new Error('Student ID is required for ledger report');
    }

    const student = await Student.findById(filters.studentId)
      .populate('userId', 'personalInfo');

    const payments = await Payment.find({
      studentId: filters.studentId,
      organizationId: filters.organizationId,
      isDeleted: false
    })
      .populate('paymentDetails.feeCategory')
      .sort({ paymentDate: 1 })
      .lean();

    let runningBalance = 0;
    const ledgerEntries = [];

    payments.forEach(payment => {
      runningBalance += payment.netAmount;

      ledgerEntries.push({
        date: payment.paymentDate,
        receiptNumber: payment.receiptNumber,
        description: payment.paymentDetails
          .map(d => d.feeCategory?.name || d.feeName)
          .join(', '),
        debit: 0,
        credit: payment.netAmount,
        balance: runningBalance,
        paymentMethod: payment.paymentMethod,
        status: payment.paymentStatus
      });
    });

    return {
      reportTitle: 'Student Payment Ledger',
      generatedAt: new Date(),
      student: {
        id: student.studentId,
        name: student.userId?.personalInfo
          ? `${student.userId.personalInfo.firstName} ${student.userId.personalInfo.lastName}`
          : 'Unknown',
        grade: student.currentGrade?.gradeLevel,
        section: student.currentGrade?.section
      },
      ledger: ledgerEntries,
      summary: {
        totalPayments: payments.length,
        totalAmount: runningBalance,
        lastPaymentDate: payments.length > 0
          ? payments[payments.length - 1].paymentDate
          : null
      }
    };
  }

  /**
   * Generate reconciliation report
   */
  async generateReconciliationReport(filters) {
    const query = this.buildReportQuery(filters);

    const reconciliationData = await Payment.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$paymentDate' } },
            method: '$paymentMethod'
          },
          systemAmount: { $sum: '$netAmount' },
          transactions: { $sum: 1 },
          receipts: { $push: '$receiptNumber' }
        }
      },
      {
        $project: {
          date: '$_id.date',
          paymentMethod: '$_id.method',
          systemAmount: 1,
          transactions: 1,
          receipts: { $slice: ['$receipts', 5] }, // Show first 5 receipts
          bankAmount: '$systemAmount', // This would come from bank statement integration
          difference: 0, // Calculate based on bank vs system
          status: 'Pending' // Would be updated based on reconciliation
        }
      },
      { $sort: { date: -1 } }
    ]);

    return {
      reportTitle: 'Payment Reconciliation Report',
      generatedAt: new Date(),
      filters: this.formatFilters(filters),
      reconciliations: reconciliationData,
      summary: {
        totalSystemAmount: reconciliationData.reduce((sum, r) => sum + r.systemAmount, 0),
        totalTransactions: reconciliationData.reduce((sum, r) => sum + r.transactions, 0),
        pendingReconciliation: reconciliationData.filter(r => r.status === 'Pending').length
      }
    };
  }

  /**
   * Generate tax report
   */
  async generateTaxReport(filters) {
    const query = this.buildReportQuery(filters);

    const taxData = await Payment.aggregate([
      { $match: query },
      { $unwind: '$paymentDetails' },
      {
        $lookup: {
          from: 'feecategories',
          localField: 'paymentDetails.feeCategory',
          foreignField: '_id',
          as: 'categoryInfo'
        }
      },
      { $unwind: '$categoryInfo' },
      {
        $match: {
          'categoryInfo.taxApplicable': true
        }
      },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: '%Y-%m', date: '$paymentDate' } },
            taxRate: '$categoryInfo.taxPercentage'
          },
          taxableAmount: { $sum: '$paymentDetails.amount' },
          taxAmount: {
            $sum: {
              $multiply: [
                '$paymentDetails.amount',
                { $divide: ['$categoryInfo.taxPercentage', 100] }
              ]
            }
          },
          transactions: { $sum: 1 }
        }
      },
      {
        $project: {
          month: '$_id.month',
          taxRate: '$_id.taxRate',
          taxableAmount: 1,
          taxAmount: { $round: ['$taxAmount', 2] },
          transactions: 1
        }
      },
      { $sort: { month: -1 } }
    ]);

    return {
      reportTitle: 'Tax Report',
      generatedAt: new Date(),
      filters: this.formatFilters(filters),
      taxData,
      summary: {
        totalTaxableAmount: taxData.reduce((sum, t) => sum + t.taxableAmount, 0),
        totalTaxCollected: taxData.reduce((sum, t) => sum + t.taxAmount, 0),
        totalTransactions: taxData.reduce((sum, t) => sum + t.transactions, 0)
      }
    };
  }

  /**
   * Build report query from filters
   */
  buildReportQuery(filters) {
    const query = {
      organizationId: filters.organizationId,
      paymentStatus: 'completed',
      isDeleted: false
    };

    if (filters.branchId) query.branchId = filters.branchId;
    if (filters.academicYear) query.academicYear = filters.academicYear;
    if (filters.studentId) query.studentId = filters.studentId;
    if (filters.feeCategory) query['paymentDetails.feeCategory'] = filters.feeCategory;

    if (filters.startDate || filters.endDate) {
      query.paymentDate = {};
      if (filters.startDate) query.paymentDate.$gte = new Date(filters.startDate);
      if (filters.endDate) query.paymentDate.$lte = new Date(filters.endDate);
    }

    return query;
  }

  /**
   * Format filters for display
   */
  formatFilters(filters) {
    const formatted = {};

    if (filters.startDate) formatted.fromDate = moment(filters.startDate).format('YYYY-MM-DD');
    if (filters.endDate) formatted.toDate = moment(filters.endDate).format('YYYY-MM-DD');
    if (filters.academicYear) formatted.academicYear = filters.academicYear;
    if (filters.branchId) formatted.branch = filters.branchId;

    return formatted;
  }

  /**
   * Get category breakdown for report
   */
  async getCategoryBreakdownForReport(query) {
    return Payment.aggregate([
      { $match: query },
      { $unwind: '$paymentDetails' },
      {
        $group: {
          _id: '$paymentDetails.feeName',
          amount: { $sum: '$paymentDetails.netAmount' }
        }
      },
      {
        $project: {
          category: '$_id',
          amount: 1,
          _id: 0
        }
      },
      { $sort: { amount: -1 } },
      { $limit: 10 }
    ]);
  }

  /**
   * Generate PDF report
   */
  async generatePDFReport(data, reportType) {
    const doc = new PDFDocument({ margin: 50 });
    const buffers = [];

    doc.on('data', buffers.push.bind(buffers));

    // Add header
    doc.fontSize(20).text(data.reportTitle || 'Payment Report', { align: 'center' });
    doc.fontSize(10).text(`Generated: ${moment().format('YYYY-MM-DD HH:mm:ss')}`, { align: 'center' });
    doc.moveDown();

    // Add filters if present
    if (data.filters) {
      doc.fontSize(12).text('Report Filters:', { underline: true });
      Object.entries(data.filters).forEach(([key, value]) => {
        doc.fontSize(10).text(`${key}: ${value}`);
      });
      doc.moveDown();
    }

    // Add content based on report type
    switch (reportType) {
      case 'summary':
        this.addSummaryToPDF(doc, data);
        break;
      case 'detailed':
        this.addDetailedToPDF(doc, data);
        break;
      case 'defaulters':
        this.addDefaultersToPDF(doc, data);
        break;
      default:
        this.addGenericDataToPDF(doc, data);
    }

    doc.end();

    return new Promise((resolve) => {
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });
    });
  }

  /**
   * Add summary data to PDF
   */
  addSummaryToPDF(doc, data) {
    // Summary section
    doc.fontSize(14).text('Summary', { underline: true });
    doc.fontSize(10);
    doc.text(`Total Revenue: ${this.formatCurrency(data.summary.totalRevenue)}`);
    doc.text(`Total Transactions: ${data.summary.totalTransactions}`);
    doc.text(`Average Transaction: ${this.formatCurrency(data.summary.avgTransaction)}`);
    doc.text(`Total Discount: ${this.formatCurrency(data.summary.totalDiscount)}`);
    doc.text(`Total Fine: ${this.formatCurrency(data.summary.totalFine)}`);
    doc.moveDown();

    // Recent payments
    if (data.recentPayments && data.recentPayments.length > 0) {
      doc.fontSize(14).text('Recent Payments', { underline: true });
      doc.fontSize(9);

      data.recentPayments.forEach(payment => {
        doc.text(`${payment.receiptNumber} - ${payment.studentName} - ${this.formatCurrency(payment.amount)} - ${moment(payment.date).format('YYYY-MM-DD')}`);
      });
    }
  }

  /**
   * Add detailed data to PDF
   */
  addDetailedToPDF(doc, data) {
    doc.fontSize(10);
    data.data.forEach((payment, index) => {
      if (index > 0) doc.moveDown(0.5);

      doc.text(`Receipt: ${payment.receiptNumber} | Date: ${moment(payment.paymentDate).format('YYYY-MM-DD')}`);
      doc.text(`Student: ${payment.studentName} (${payment.studentId})`);
      doc.text(`Amount: ${this.formatCurrency(payment.netAmount)} | Method: ${payment.paymentMethod}`);

      if (payment.feeDetails.length > 0) {
        payment.feeDetails.forEach(fee => {
          doc.text(`  - ${fee.category}: ${this.formatCurrency(fee.net)}`, { indent: 20 });
        });
      }
    });
  }

  /**
   * Add defaulters data to PDF
   */
  addDefaultersToPDF(doc, data) {
    doc.fontSize(14).text('Summary', { underline: true });
    doc.fontSize(10);
    doc.text(`Total Defaulters: ${data.summary.totalDefaulters}`);
    doc.text(`Total Pending: ${this.formatCurrency(data.summary.totalPendingAmount)}`);
    doc.moveDown();

    ['critical', 'high', 'medium', 'low'].forEach(category => {
      if (data.defaulters[category].length > 0) {
        doc.fontSize(12).text(`${category.toUpperCase()} Priority (${data.defaulters[category].length})`, { underline: true });
        doc.fontSize(9);

        data.defaulters[category].forEach(defaulter => {
          doc.text(`${defaulter.studentName} - ${defaulter.studentId} - Pending: ${this.formatCurrency(defaulter.pendingAmount)}`);
        });
        doc.moveDown();
      }
    });
  }

  /**
   * Add generic data to PDF
   */
  addGenericDataToPDF(doc, data) {
    doc.fontSize(10);
    doc.text(JSON.stringify(data, null, 2));
  }

  /**
   * Generate Excel report
   */
  async generateExcelReport(data, reportType) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Payment Report');

    // Add title
    worksheet.mergeCells('A1:H1');
    worksheet.getCell('A1').value = data.reportTitle || 'Payment Report';
    worksheet.getCell('A1').font = { size: 16, bold: true };
    worksheet.getCell('A1').alignment = { horizontal: 'center' };

    // Add generation date
    worksheet.mergeCells('A2:H2');
    worksheet.getCell('A2').value = `Generated: ${moment().format('YYYY-MM-DD HH:mm:ss')}`;
    worksheet.getCell('A2').alignment = { horizontal: 'center' };

    // Add data based on report type
    let startRow = 4;

    switch (reportType) {
      case 'detailed':
        startRow = this.addDetailedDataToExcel(worksheet, data, startRow);
        break;
      case 'defaulters':
        startRow = this.addDefaultersDataToExcel(worksheet, data, startRow);
        break;
      case 'category-wise':
        startRow = this.addCategoryDataToExcel(worksheet, data, startRow);
        break;
      default:
        startRow = this.addGenericDataToExcel(worksheet, data, startRow);
    }

    // Auto-fit columns
    worksheet.columns.forEach(column => {
      let maxLength = 0;
      column.eachCell({ includeEmpty: false }, cell => {
        const cellLength = cell.value ? cell.value.toString().length : 0;
        if (cellLength > maxLength) {
          maxLength = cellLength;
        }
      });
      column.width = Math.min(maxLength + 2, 50);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
  }

  /**
   * Add detailed data to Excel
   */
  addDetailedDataToExcel(worksheet, data, startRow) {
    // Add headers
    const headers = [
      'Receipt No',
      'Date',
      'Student ID',
      'Student Name',
      'Grade',
      'Amount',
      'Payment Method',
      'Status'
    ];

    worksheet.getRow(startRow).values = headers;
    worksheet.getRow(startRow).font = { bold: true };
    worksheet.getRow(startRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Add data
    data.data.forEach((payment, index) => {
      worksheet.getRow(startRow + index + 1).values = [
        payment.receiptNumber,
        moment(payment.paymentDate).format('YYYY-MM-DD'),
        payment.studentId,
        payment.studentName,
        payment.grade,
        payment.netAmount,
        payment.paymentMethod,
        payment.status
      ];
    });

    return startRow + data.data.length + 2;
  }

  /**
   * Add defaulters data to Excel
   */
  addDefaultersDataToExcel(worksheet, data, startRow) {
    // Summary
    worksheet.getCell(`A${startRow}`).value = 'Summary';
    worksheet.getCell(`A${startRow}`).font = { bold: true };
    startRow++;

    worksheet.getCell(`A${startRow}`).value = 'Total Defaulters:';
    worksheet.getCell(`B${startRow}`).value = data.summary.totalDefaulters;
    startRow++;

    worksheet.getCell(`A${startRow}`).value = 'Total Pending:';
    worksheet.getCell(`B${startRow}`).value = data.summary.totalPendingAmount;
    startRow += 2;

    // Defaulters list
    ['critical', 'high', 'medium', 'low'].forEach(category => {
      if (data.defaulters[category].length > 0) {
        worksheet.getCell(`A${startRow}`).value = `${category.toUpperCase()} Priority`;
        worksheet.getCell(`A${startRow}`).font = { bold: true };
        startRow++;

        const headers = ['Student ID', 'Name', 'Email', 'Phone', 'Grade', 'Pending Amount'];
        worksheet.getRow(startRow).values = headers;
        worksheet.getRow(startRow).font = { bold: true };
        startRow++;

        data.defaulters[category].forEach(defaulter => {
          worksheet.getRow(startRow).values = [
            defaulter.studentId,
            defaulter.studentName,
            defaulter.email,
            defaulter.phone,
            defaulter.gradeLevel,
            defaulter.pendingAmount
          ];
          startRow++;
        });

        startRow++; // Add empty row between categories
      }
    });

    return startRow;
  }

  /**
   * Add category data to Excel
   */
  addCategoryDataToExcel(worksheet, data, startRow) {
    // Headers
    const headers = ['Category', 'Type', 'Amount', 'Percentage', 'Transactions', 'Students'];
    worksheet.getRow(startRow).values = headers;
    worksheet.getRow(startRow).font = { bold: true };
    worksheet.getRow(startRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Data
    data.categories.forEach((category, index) => {
      worksheet.getRow(startRow + index + 1).values = [
        category.category,
        category.type,
        category.collected,
        `${category.percentage}%`,
        category.transactions,
        category.studentCount
      ];
    });

    return startRow + data.categories.length + 2;
  }

  /**
   * Add generic data to Excel
   */
  addGenericDataToExcel(worksheet, data, startRow) {
    // Convert data to rows
    const rows = this.flattenObjectToRows(data);

    rows.forEach((row, index) => {
      worksheet.getRow(startRow + index).values = row;
    });

    return startRow + rows.length;
  }

  /**
   * Generate CSV report
   */
  async generateCSVReport(data, reportType) {
    let csvContent = '';

    // Add headers based on report type
    switch (reportType) {
      case 'detailed':
        csvContent = this.generateDetailedCSV(data);
        break;
      case 'defaulters':
        csvContent = this.generateDefaultersCSV(data);
        break;
      default:
        csvContent = this.generateGenericCSV(data);
    }

    return Buffer.from(csvContent, 'utf-8');
  }

  /**
   * Generate detailed CSV
   */
  generateDetailedCSV(data) {
    const headers = ['Receipt No', 'Date', 'Student ID', 'Student Name', 'Grade', 'Amount', 'Payment Method', 'Status'];
    let csv = headers.join(',') + '\n';

    data.data.forEach(payment => {
      csv += [
        payment.receiptNumber,
        moment(payment.paymentDate).format('YYYY-MM-DD'),
        payment.studentId,
        `"${payment.studentName}"`,
        payment.grade,
        payment.netAmount,
        payment.paymentMethod,
        payment.status
      ].join(',') + '\n';
    });

    return csv;
  }

  /**
   * Generate defaulters CSV
   */
  generateDefaultersCSV(data) {
    let csv = 'Category,Student ID,Name,Email,Phone,Grade,Pending Amount\n';

    ['critical', 'high', 'medium', 'low'].forEach(category => {
      data.defaulters[category].forEach(defaulter => {
        csv += [
          category.toUpperCase(),
          defaulter.studentId,
          `"${defaulter.studentName}"`,
          defaulter.email,
          defaulter.phone,
          defaulter.gradeLevel,
          defaulter.pendingAmount
        ].join(',') + '\n';
      });
    });

    return csv;
  }

  /**
   * Generate generic CSV
   */
  generateGenericCSV(data) {
    return JSON.stringify(data, null, 2);
  }

  /**
   * Format currency
   */
  formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount || 0);
  }

  /**
   * Flatten object to rows for Excel
   */
  flattenObjectToRows(obj, prefix = '') {
    const rows = [];

    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        rows.push(...this.flattenObjectToRows(value, `${prefix}${key}.`));
      } else if (Array.isArray(value)) {
        rows.push([`${prefix}${key}`, JSON.stringify(value)]);
      } else {
        rows.push([`${prefix}${key}`, value]);
      }
    });

    return rows;
  }
}

module.exports = new PaymentReportService();