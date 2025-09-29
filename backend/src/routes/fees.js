const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validation');
const mongoose = require('mongoose');

// Temporary Fee model until proper payment system is implemented
const FeeSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  class: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true
  },
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true
  },
  feeType: {
    type: String,
    required: true,
    enum: ['tuition', 'admission', 'examination', 'transport', 'library', 'laboratory', 'sports', 'other']
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  dueDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'overdue', 'partial'],
    default: 'pending'
  },
  paidAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  paymentDate: Date,
  paymentMethod: {
    type: String,
    enum: ['cash', 'card', 'bank_transfer', 'cheque', 'online']
  },
  receiptNumber: String,
  description: String,
  remarks: String,
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Ensure this model doesn't conflict with existing payment models
const Fee = mongoose.models.Fee || mongoose.model('Fee', FeeSchema);

// Get fees with filtering and pagination
router.get('/', auth, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      studentId,
      classId,
      status,
      feeType,
      startDate,
      endDate,
      search
    } = req.query;

    // Build filter object
    const filter = { organization: req.user.organization };

    if (studentId) filter.student = studentId;
    if (classId) filter.class = classId;
    if (status) filter.status = status;
    if (feeType) filter.feeType = feeType;

    // Date filtering
    if (startDate && endDate) {
      filter.dueDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    // Build aggregation pipeline
    const pipeline = [
      { $match: filter },
      {
        $lookup: {
          from: 'students',
          localField: 'student',
          foreignField: '_id',
          as: 'studentInfo'
        }
      },
      {
        $lookup: {
          from: 'classes',
          localField: 'class',
          foreignField: '_id',
          as: 'classInfo'
        }
      },
      { $unwind: '$studentInfo' },
      { $unwind: '$classInfo' }
    ];

    // Add search filter if provided
    if (search) {
      pipeline.push({
        $match: {
          $or: [
            { 'studentInfo.firstName': { $regex: search, $options: 'i' } },
            { 'studentInfo.lastName': { $regex: search, $options: 'i' } },
            { 'studentInfo.rollNumber': { $regex: search, $options: 'i' } },
            { 'classInfo.name': { $regex: search, $options: 'i' } },
            { receiptNumber: { $regex: search, $options: 'i' } }
          ]
        }
      });
    }

    // Add sorting and pagination
    pipeline.push(
      { $sort: { dueDate: -1, createdAt: -1 } },
      { $skip: (parseInt(page) - 1) * parseInt(limit) },
      { $limit: parseInt(limit) }
    );

    // Execute aggregation
    const fees = await Fee.aggregate(pipeline);

    // Get total count for pagination
    const totalCountPipeline = [...pipeline.slice(0, -2)];
    totalCountPipeline.push({ $count: 'total' });
    const totalCountResult = await Fee.aggregate(totalCountPipeline);
    const total = totalCountResult.length > 0 ? totalCountResult[0].total : 0;

    res.json({
      success: true,
      data: fees,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching fees:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching fees',
      error: error.message
    });
  }
});

// Create new fee record
router.post('/', auth, authorize(['admin', 'accountant']), async (req, res) => {
  try {
    const {
      student,
      class: classId,
      feeType,
      amount,
      dueDate,
      description
    } = req.body;

    // Validate required fields
    if (!student || !classId || !feeType || !amount || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Student, class, fee type, amount, and due date are required'
      });
    }

    // Generate receipt number
    const receiptNumber = `FEE-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const fee = new Fee({
      student,
      class: classId,
      feeType,
      amount,
      dueDate: new Date(dueDate),
      description,
      receiptNumber,
      createdBy: req.user._id,
      organization: req.user.organization
    });

    await fee.save();

    await fee.populate([
      { path: 'student', select: 'firstName lastName rollNumber' },
      { path: 'class', select: 'name' },
      { path: 'createdBy', select: 'firstName lastName' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Fee record created successfully',
      data: fee
    });
  } catch (error) {
    console.error('Error creating fee:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating fee record',
      error: error.message
    });
  }
});

// Update fee record
router.put('/:id', auth, authorize(['admin', 'accountant']), validateObjectId, async (req, res) => {
  try {
    const {
      feeType,
      amount,
      dueDate,
      description,
      status
    } = req.body;

    const fee = await Fee.findOne({
      _id: req.params.id,
      organization: req.user.organization
    });

    if (!fee) {
      return res.status(404).json({
        success: false,
        message: 'Fee record not found'
      });
    }

    // Update fields
    if (feeType !== undefined) fee.feeType = feeType;
    if (amount !== undefined) fee.amount = amount;
    if (dueDate !== undefined) fee.dueDate = new Date(dueDate);
    if (description !== undefined) fee.description = description;
    if (status !== undefined) fee.status = status;

    fee.updatedBy = req.user._id;

    await fee.save();

    await fee.populate([
      { path: 'student', select: 'firstName lastName rollNumber' },
      { path: 'class', select: 'name' },
      { path: 'updatedBy', select: 'firstName lastName' }
    ]);

    res.json({
      success: true,
      message: 'Fee record updated successfully',
      data: fee
    });
  } catch (error) {
    console.error('Error updating fee:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating fee record',
      error: error.message
    });
  }
});

// Pay fee
router.post('/:id/pay', auth, authorize(['admin', 'accountant', 'cashier']), validateObjectId, async (req, res) => {
  try {
    const {
      amount,
      paymentMethod,
      remarks
    } = req.body;

    if (!amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: 'Payment amount and method are required'
      });
    }

    const fee = await Fee.findOne({
      _id: req.params.id,
      organization: req.user.organization
    });

    if (!fee) {
      return res.status(404).json({
        success: false,
        message: 'Fee record not found'
      });
    }

    const totalPaid = fee.paidAmount + parseFloat(amount);

    if (totalPaid > fee.amount) {
      return res.status(400).json({
        success: false,
        message: 'Payment amount exceeds fee amount'
      });
    }

    // Update payment details
    fee.paidAmount = totalPaid;
    fee.paymentMethod = paymentMethod;
    fee.paymentDate = new Date();
    fee.remarks = remarks;
    fee.updatedBy = req.user._id;

    // Update status based on payment
    if (totalPaid >= fee.amount) {
      fee.status = 'paid';
    } else if (totalPaid > 0) {
      fee.status = 'partial';
    }

    await fee.save();

    await fee.populate([
      { path: 'student', select: 'firstName lastName rollNumber' },
      { path: 'class', select: 'name' },
      { path: 'updatedBy', select: 'firstName lastName' }
    ]);

    res.json({
      success: true,
      message: 'Payment recorded successfully',
      data: fee
    });
  } catch (error) {
    console.error('Error recording payment:', error);
    res.status(500).json({
      success: false,
      message: 'Error recording payment',
      error: error.message
    });
  }
});

// Get fee statistics
router.get('/stats', auth, async (req, res) => {
  try {
    const { classId, period = 'month' } = req.query;

    const filter = { organization: req.user.organization };
    if (classId) filter.class = new mongoose.Types.ObjectId(classId);

    // Calculate date range based on period
    const now = new Date();
    let startDate;

    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000));
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'quarter':
        const quarterStartMonth = Math.floor(now.getMonth() / 3) * 3;
        startDate = new Date(now.getFullYear(), quarterStartMonth, 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    filter.dueDate = { $gte: startDate, $lte: now };

    // Overall statistics
    const stats = await Fee.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalFees: { $sum: '$amount' },
          totalPaid: { $sum: '$paidAmount' },
          totalRecords: { $sum: 1 },
          paidRecords: {
            $sum: { $cond: [{ $eq: ['$status', 'paid'] }, 1, 0] }
          },
          pendingRecords: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          overdueRecords: {
            $sum: { $cond: [{ $eq: ['$status', 'overdue'] }, 1, 0] }
          }
        }
      }
    ]);

    // Fee type breakdown
    const feeTypeStats = await Fee.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$feeType',
          totalAmount: { $sum: '$amount' },
          paidAmount: { $sum: '$paidAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } }
    ]);

    const overallStats = stats[0] || {
      totalFees: 0,
      totalPaid: 0,
      totalRecords: 0,
      paidRecords: 0,
      pendingRecords: 0,
      overdueRecords: 0
    };

    overallStats.collectionRate = overallStats.totalFees > 0
      ? (overallStats.totalPaid / overallStats.totalFees) * 100
      : 0;

    res.json({
      success: true,
      data: {
        period,
        overall: overallStats,
        byFeeType: feeTypeStats
      }
    });
  } catch (error) {
    console.error('Error fetching fee statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching fee statistics',
      error: error.message
    });
  }
});

module.exports = router;