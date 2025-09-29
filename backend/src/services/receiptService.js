const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

class ReceiptService {
  constructor() {
    this.receiptsDir = path.join(__dirname, '../../uploads/receipts');
    this.ensureDirectoryExists();
  }

  ensureDirectoryExists() {
    if (!fs.existsSync(this.receiptsDir)) {
      fs.mkdirSync(this.receiptsDir, { recursive: true });
    }
  }

  async generateReceipt(paymentData, organizationData, studentData) {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 50,
          info: {
            Title: `Payment Receipt - ${paymentData.receiptNumber}`,
            Author: organizationData.name,
            Subject: 'Payment Receipt',
            CreationDate: new Date()
          }
        });

        const fileName = `receipt_${paymentData.receiptNumber}.pdf`;
        const filePath = path.join(this.receiptsDir, fileName);
        const stream = fs.createWriteStream(filePath);

        doc.pipe(stream);

        // Header with organization logo and details
        await this.addHeader(doc, organizationData);

        // Receipt title
        doc.fontSize(16)
           .font('Helvetica-Bold')
           .text('PAYMENT RECEIPT', { align: 'center' })
           .moveDown(0.5);

        // Receipt details box
        this.addReceiptDetails(doc, paymentData);

        // Student information
        this.addStudentInfo(doc, studentData);

        // Payment details table
        await this.addPaymentTable(doc, paymentData);

        // Payment summary
        this.addPaymentSummary(doc, paymentData);

        // Payment method details
        this.addPaymentMethodDetails(doc, paymentData);

        // QR Code for verification
        await this.addQRCode(doc, paymentData);

        // Footer with terms and signature
        this.addFooter(doc, organizationData);

        // Finalize the PDF
        doc.end();

        stream.on('finish', () => {
          resolve({
            fileName,
            filePath,
            url: `/api/payments/receipt/${paymentData.receiptNumber}/download`
          });
        });

        stream.on('error', reject);
      } catch (error) {
        reject(error);
      }
    });
  }

  async addHeader(doc, organizationData) {
    const logoPath = organizationData.logoPath;
    const headerY = 50;

    // Add logo if exists
    if (logoPath && fs.existsSync(logoPath)) {
      doc.image(logoPath, 50, headerY, { width: 80 });
    }

    // Organization details
    doc.fontSize(18)
       .font('Helvetica-Bold')
       .text(organizationData.name, 150, headerY, { align: 'left' });

    doc.fontSize(10)
       .font('Helvetica')
       .text(organizationData.branch.name, 150, headerY + 25)
       .text(organizationData.branch.address.street, 150, headerY + 40)
       .text(`${organizationData.branch.address.city}, ${organizationData.branch.address.state} ${organizationData.branch.address.zipCode}`, 150, headerY + 55)
       .text(`Phone: ${organizationData.branch.contact.phone}`, 150, headerY + 70)
       .text(`Email: ${organizationData.branch.contact.email}`, 150, headerY + 85);

    // Add a line separator
    doc.moveTo(50, headerY + 110)
       .lineTo(545, headerY + 110)
       .stroke();

    doc.moveDown(3);
  }

  addReceiptDetails(doc, paymentData) {
    const startY = doc.y + 10;
    const boxHeight = 60;

    // Draw receipt details box
    doc.rect(50, startY, 495, boxHeight)
       .stroke();

    // Receipt Number
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .text('Receipt No:', 60, startY + 10, { continued: true })
       .font('Helvetica')
       .text(` ${paymentData.receiptNumber}`);

    // Payment Date
    doc.font('Helvetica-Bold')
       .text('Date:', 300, startY + 10, { continued: true })
       .font('Helvetica')
       .text(` ${new Date(paymentData.paymentDate).toLocaleDateString()}`);

    // Payment ID
    doc.font('Helvetica-Bold')
       .text('Payment ID:', 60, startY + 30, { continued: true })
       .font('Helvetica')
       .text(` ${paymentData.paymentId}`);

    // Academic Year
    doc.font('Helvetica-Bold')
       .text('Academic Year:', 300, startY + 30, { continued: true })
       .font('Helvetica')
       .text(` ${paymentData.academicYear}`);

    doc.y = startY + boxHeight + 20;
  }

  addStudentInfo(doc, studentData) {
    doc.fontSize(12)
       .font('Helvetica-Bold')
       .text('Student Information', 50, doc.y)
       .moveDown(0.5);

    const infoY = doc.y;

    doc.fontSize(10)
       .font('Helvetica');

    // Left column
    doc.text(`Name: ${studentData.name}`, 50, infoY);
    doc.text(`Student ID: ${studentData.studentId}`, 50, infoY + 15);
    doc.text(`Admission No: ${studentData.admissionNumber}`, 50, infoY + 30);

    // Right column
    doc.text(`Class: ${studentData.gradeLevel} - ${studentData.section}`, 300, infoY);
    doc.text(`Roll No: ${studentData.rollNumber || 'N/A'}`, 300, infoY + 15);
    doc.text(`Contact: ${studentData.phone || studentData.email}`, 300, infoY + 30);

    doc.y = infoY + 50;
    doc.moveDown();
  }

  async addPaymentTable(doc, paymentData) {
    const tableTop = doc.y;
    const tableHeaders = ['S.No', 'Fee Category', 'Amount', 'Discount', 'Fine', 'Net Amount'];
    const columnWidths = [40, 200, 70, 70, 60, 85];
    const rowHeight = 25;

    // Draw table header
    doc.fillColor('#f0f0f0')
       .rect(50, tableTop, 495, rowHeight)
       .fill();

    doc.fillColor('#000000')
       .fontSize(10)
       .font('Helvetica-Bold');

    let xPos = 50;
    tableHeaders.forEach((header, i) => {
      doc.text(header, xPos + 5, tableTop + 8, {
        width: columnWidths[i] - 10,
        align: i > 1 ? 'right' : 'left'
      });
      xPos += columnWidths[i];
    });

    // Draw table rows
    doc.font('Helvetica');
    let yPos = tableTop + rowHeight;

    paymentData.paymentDetails.forEach((detail, index) => {
      // Alternate row background
      if (index % 2 === 0) {
        doc.fillColor('#fafafa')
           .rect(50, yPos, 495, rowHeight)
           .fill();
      }

      doc.fillColor('#000000');
      xPos = 50;

      // S.No
      doc.text(index + 1, xPos + 5, yPos + 8, {
        width: columnWidths[0] - 10,
        align: 'left'
      });
      xPos += columnWidths[0];

      // Fee Category
      doc.text(detail.feeName, xPos + 5, yPos + 8, {
        width: columnWidths[1] - 10,
        align: 'left'
      });
      xPos += columnWidths[1];

      // Amount
      doc.text(this.formatCurrency(detail.amount), xPos + 5, yPos + 8, {
        width: columnWidths[2] - 10,
        align: 'right'
      });
      xPos += columnWidths[2];

      // Discount
      doc.text(this.formatCurrency(detail.discount || 0), xPos + 5, yPos + 8, {
        width: columnWidths[3] - 10,
        align: 'right'
      });
      xPos += columnWidths[3];

      // Fine
      doc.text(this.formatCurrency(detail.fine || 0), xPos + 5, yPos + 8, {
        width: columnWidths[4] - 10,
        align: 'right'
      });
      xPos += columnWidths[4];

      // Net Amount
      doc.text(this.formatCurrency(detail.netAmount), xPos + 5, yPos + 8, {
        width: columnWidths[5] - 10,
        align: 'right'
      });

      yPos += rowHeight;
    });

    // Draw table border
    doc.rect(50, tableTop, 495, yPos - tableTop)
       .stroke();

    // Draw vertical lines
    xPos = 50;
    columnWidths.forEach(width => {
      doc.moveTo(xPos, tableTop)
         .lineTo(xPos, yPos)
         .stroke();
      xPos += width;
    });

    doc.y = yPos + 20;
  }

  addPaymentSummary(doc, paymentData) {
    const summaryX = 350;
    const summaryY = doc.y;

    doc.fontSize(10);

    // Total Amount
    doc.font('Helvetica-Bold')
       .text('Total Amount:', summaryX, summaryY, { continued: true, width: 120 })
       .font('Helvetica')
       .text(this.formatCurrency(paymentData.totalAmount), summaryX + 120, summaryY, { align: 'right', width: 75 });

    // Total Discount
    if (paymentData.totalDiscount > 0) {
      doc.font('Helvetica-Bold')
         .text('Total Discount:', summaryX, summaryY + 15, { continued: true, width: 120 })
         .font('Helvetica')
         .text(this.formatCurrency(paymentData.totalDiscount), summaryX + 120, summaryY + 15, { align: 'right', width: 75 });
    }

    // Total Fine
    if (paymentData.totalFine > 0) {
      doc.font('Helvetica-Bold')
         .text('Total Fine:', summaryX, summaryY + 30, { continued: true, width: 120 })
         .font('Helvetica')
         .text(this.formatCurrency(paymentData.totalFine), summaryX + 120, summaryY + 30, { align: 'right', width: 75 });
    }

    // Net Amount (Grand Total)
    doc.rect(summaryX - 10, summaryY + 45, 205, 25)
       .fillAndStroke('#f0f0f0', '#000000');

    doc.fillColor('#000000')
       .fontSize(11)
       .font('Helvetica-Bold')
       .text('Net Amount Paid:', summaryX, summaryY + 52, { continued: true, width: 120 })
       .text(this.formatCurrency(paymentData.netAmount), summaryX + 120, summaryY + 52, { align: 'right', width: 75 });

    doc.y = summaryY + 80;
  }

  addPaymentMethodDetails(doc, paymentData) {
    doc.fontSize(11)
       .font('Helvetica-Bold')
       .text('Payment Method Details', 50, doc.y)
       .moveDown(0.3);

    doc.fontSize(10)
       .font('Helvetica');

    const methodY = doc.y;

    doc.text(`Payment Method: ${this.formatPaymentMethod(paymentData.paymentMethod)}`, 50, methodY);

    if (paymentData.transactionDetails) {
      const details = paymentData.transactionDetails;

      if (details.chequeNumber) {
        doc.text(`Cheque Number: ${details.chequeNumber}`, 50, methodY + 15);
        doc.text(`Bank Name: ${details.bankName || 'N/A'}`, 300, methodY + 15);
        if (details.chequeDate) {
          doc.text(`Cheque Date: ${new Date(details.chequeDate).toLocaleDateString()}`, 50, methodY + 30);
        }
      }

      if (details.onlineTransactionId) {
        doc.text(`Transaction ID: ${details.onlineTransactionId}`, 50, methodY + 15);
        if (details.paymentGateway) {
          doc.text(`Payment Gateway: ${details.paymentGateway}`, 300, methodY + 15);
        }
      }

      if (details.referenceNumber) {
        doc.text(`Reference Number: ${details.referenceNumber}`, 50, methodY + 15);
      }
    }

    doc.y = methodY + 50;
  }

  async addQRCode(doc, paymentData) {
    try {
      // Generate QR code data
      const qrData = JSON.stringify({
        receiptNumber: paymentData.receiptNumber,
        paymentId: paymentData.paymentId,
        amount: paymentData.netAmount,
        date: paymentData.paymentDate,
        studentId: paymentData.studentId
      });

      // Generate QR code as data URL
      const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
        width: 100,
        margin: 1
      });

      // Convert data URL to buffer
      const qrCodeBuffer = Buffer.from(qrCodeDataUrl.split(',')[1], 'base64');

      // Add QR code to PDF
      doc.image(qrCodeBuffer, 450, doc.y - 100, { width: 80 });

      doc.fontSize(8)
         .font('Helvetica')
         .text('Scan for verification', 450, doc.y - 15, { width: 80, align: 'center' });
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
  }

  addFooter(doc, organizationData) {
    const footerY = doc.page.height - 150;

    // Terms and conditions
    doc.fontSize(8)
       .font('Helvetica')
       .fillColor('#666666')
       .text('Terms & Conditions:', 50, footerY)
       .text('1. This is a computer-generated receipt and does not require a physical signature.', 50, footerY + 12)
       .text('2. Please retain this receipt for future reference.', 50, footerY + 24)
       .text('3. For any queries, please contact the accounts department.', 50, footerY + 36);

    // Signature area
    doc.fillColor('#000000');

    // Received By
    doc.moveTo(50, footerY + 70)
       .lineTo(200, footerY + 70)
       .stroke();
    doc.fontSize(9)
       .text('Received By', 50, footerY + 75, { width: 150, align: 'center' });

    // Authorized Signatory
    doc.moveTo(395, footerY + 70)
       .lineTo(545, footerY + 70)
       .stroke();
    doc.text('Authorized Signatory', 395, footerY + 75, { width: 150, align: 'center' });

    // Footer note
    doc.fontSize(8)
       .fillColor('#999999')
       .text(
         `Generated on ${new Date().toLocaleString()} | ${organizationData.name}`,
         50,
         doc.page.height - 40,
         { align: 'center', width: 495 }
       );
  }

  formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount || 0);
  }

  formatPaymentMethod(method) {
    const methods = {
      cash: 'Cash',
      cheque: 'Cheque',
      bank_transfer: 'Bank Transfer',
      online: 'Online Payment',
      card: 'Credit/Debit Card',
      upi: 'UPI',
      wallet: 'Digital Wallet'
    };
    return methods[method] || method;
  }

  async generateBulkReceipts(payments, organizationData) {
    const receipts = [];

    for (const payment of payments) {
      try {
        const receipt = await this.generateReceipt(
          payment.paymentData,
          organizationData,
          payment.studentData
        );
        receipts.push({
          success: true,
          receiptNumber: payment.paymentData.receiptNumber,
          ...receipt
        });
      } catch (error) {
        receipts.push({
          success: false,
          receiptNumber: payment.paymentData.receiptNumber,
          error: error.message
        });
      }
    }

    return receipts;
  }

  async emailReceipt(receiptPath, recipientEmail, paymentData) {
    // This would integrate with your email service
    // For now, returning a mock response
    return {
      success: true,
      message: `Receipt would be emailed to ${recipientEmail}`
    };
  }

  getReceiptPath(receiptNumber) {
    return path.join(this.receiptsDir, `receipt_${receiptNumber}.pdf`);
  }

  async deleteReceipt(receiptNumber) {
    const filePath = this.getReceiptPath(receiptNumber);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }

    return false;
  }
}

module.exports = new ReceiptService();