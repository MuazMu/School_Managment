const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validation');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Class = require('../models/Class');
const mongoose = require('mongoose');

// Get attendance records with filtering and pagination
router.get('/', auth, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      classId,
      studentId,
      date,
      status,
      startDate,
      endDate,
      search
    } = req.query;

    // Build filter object
    const filter = { organization: req.user.organization };

    if (classId) filter.class = classId;
    if (studentId) filter.student = studentId;
    if (status) filter.status = status;

    // Date filtering
    if (date) {
      const queryDate = new Date(date);
      filter.date = {
        $gte: new Date(queryDate.setHours(0, 0, 0, 0)),
        $lte: new Date(queryDate.setHours(23, 59, 59, 999))
      };
    } else if (startDate && endDate) {
      filter.date = {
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
            { 'classInfo.name': { $regex: search, $options: 'i' } }
          ]
        }
      });
    }

    // Add sorting and pagination
    pipeline.push(
      { $sort: { date: -1, createdAt: -1 } },
      { $skip: (parseInt(page) - 1) * parseInt(limit) },
      { $limit: parseInt(limit) }
    );

    // Execute aggregation
    const attendance = await Attendance.aggregate(pipeline);

    // Get total count for pagination
    const totalCountPipeline = [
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

    if (search) {
      totalCountPipeline.push({
        $match: {
          $or: [
            { 'studentInfo.firstName': { $regex: search, $options: 'i' } },
            { 'studentInfo.lastName': { $regex: search, $options: 'i' } },
            { 'studentInfo.rollNumber': { $regex: search, $options: 'i' } },
            { 'classInfo.name': { $regex: search, $options: 'i' } }
          ]
        }
      });
    }

    totalCountPipeline.push({ $count: 'total' });
    const totalCountResult = await Attendance.aggregate(totalCountPipeline);
    const total = totalCountResult.length > 0 ? totalCountResult[0].total : 0;

    res.json({
      success: true,
      data: attendance,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance records',
      error: error.message
    });
  }
});

// Mark attendance for a single student
router.post('/', auth, authorize(['admin', 'teacher']), async (req, res) => {
  try {
    const { student, class: classId, date, status, notes } = req.body;

    // Validate required fields
    if (!student || !classId || !date || !status) {
      return res.status(400).json({
        success: false,
        message: 'Student, class, date, and status are required'
      });
    }

    // Check if attendance already exists for this student, class, and date
    const attendanceDate = new Date(date);
    const existingAttendance = await Attendance.findOne({
      student,
      class: classId,
      date: {
        $gte: new Date(attendanceDate.setHours(0, 0, 0, 0)),
        $lte: new Date(attendanceDate.setHours(23, 59, 59, 999))
      },
      organization: req.user.organization
    });

    if (existingAttendance) {
      // Update existing attendance
      existingAttendance.status = status;
      existingAttendance.notes = notes;
      existingAttendance.markedBy = req.user._id;
      existingAttendance.updatedAt = new Date();

      await existingAttendance.save();

      await existingAttendance.populate([
        { path: 'student', select: 'firstName lastName rollNumber' },
        { path: 'class', select: 'name' },
        { path: 'markedBy', select: 'firstName lastName' }
      ]);

      return res.json({
        success: true,
        message: 'Attendance updated successfully',
        data: existingAttendance
      });
    }

    // Create new attendance record
    const attendance = new Attendance({
      student,
      class: classId,
      date: new Date(date),
      status,
      notes,
      markedBy: req.user._id,
      organization: req.user.organization
    });

    await attendance.save();

    await attendance.populate([
      { path: 'student', select: 'firstName lastName rollNumber' },
      { path: 'class', select: 'name' },
      { path: 'markedBy', select: 'firstName lastName' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Attendance marked successfully',
      data: attendance
    });
  } catch (error) {
    console.error('Error marking attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error marking attendance',
      error: error.message
    });
  }
});

// Bulk mark attendance
router.post('/bulk', auth, authorize(['admin', 'teacher']), async (req, res) => {
  try {
    const { attendanceRecords } = req.body;

    if (!Array.isArray(attendanceRecords) || attendanceRecords.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'attendanceRecords array is required'
      });
    }

    const results = [];
    const errors = [];

    for (const record of attendanceRecords) {
      try {
        const { student, class: classId, date, status, notes } = record;

        if (!student || !classId || !date || !status) {
          errors.push({
            record,
            error: 'Student, class, date, and status are required'
          });
          continue;
        }

        // Check if attendance already exists
        const attendanceDate = new Date(date);
        const existingAttendance = await Attendance.findOne({
          student,
          class: classId,
          date: {
            $gte: new Date(attendanceDate.setHours(0, 0, 0, 0)),
            $lte: new Date(attendanceDate.setHours(23, 59, 59, 999))
          },
          organization: req.user.organization
        });

        if (existingAttendance) {
          // Update existing
          existingAttendance.status = status;
          existingAttendance.notes = notes;
          existingAttendance.markedBy = req.user._id;
          existingAttendance.updatedAt = new Date();
          await existingAttendance.save();
          results.push(existingAttendance);
        } else {
          // Create new
          const attendance = new Attendance({
            student,
            class: classId,
            date: new Date(date),
            status,
            notes,
            markedBy: req.user._id,
            organization: req.user.organization
          });
          await attendance.save();
          results.push(attendance);
        }
      } catch (error) {
        errors.push({
          record,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      message: `Processed ${results.length} attendance records`,
      data: {
        successful: results.length,
        errors: errors.length,
        errorDetails: errors
      }
    });
  } catch (error) {
    console.error('Error in bulk attendance marking:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing bulk attendance',
      error: error.message
    });
  }
});

// Get attendance analytics
router.get('/analytics', auth, async (req, res) => {
  try {
    const { classId, startDate, endDate, period = 'month' } = req.query;

    const filter = { organization: req.user.organization };
    if (classId) filter.class = new mongoose.Types.ObjectId(classId);

    // Date range
    const now = new Date();
    let dateFilter = {};

    if (startDate && endDate) {
      dateFilter = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    } else {
      // Default to last 30 days
      const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
      dateFilter = {
        $gte: thirtyDaysAgo,
        $lte: now
      };
    }

    filter.date = dateFilter;

    // Overall statistics
    const overallStats = await Attendance.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Daily attendance rates
    const dailyStats = await Attendance.aggregate([
      { $match: filter },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }
          },
          total: { $sum: 1 },
          present: {
            $sum: {
              $cond: [{ $eq: ['$status', 'present'] }, 1, 0]
            }
          },
          absent: {
            $sum: {
              $cond: [{ $eq: ['$status', 'absent'] }, 1, 0]
            }
          },
          late: {
            $sum: {
              $cond: [{ $eq: ['$status', 'late'] }, 1, 0]
            }
          }
        }
      },
      {
        $addFields: {
          attendanceRate: {
            $multiply: [
              { $divide: ['$present', '$total'] },
              100
            ]
          }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    // Class-wise statistics
    const classStats = await Attendance.aggregate([
      { $match: filter },
      {
        $lookup: {
          from: 'classes',
          localField: 'class',
          foreignField: '_id',
          as: 'classInfo'
        }
      },
      { $unwind: '$classInfo' },
      {
        $group: {
          _id: '$class',
          className: { $first: '$classInfo.name' },
          total: { $sum: 1 },
          present: {
            $sum: {
              $cond: [{ $eq: ['$status', 'present'] }, 1, 0]
            }
          },
          absent: {
            $sum: {
              $cond: [{ $eq: ['$status', 'absent'] }, 1, 0]
            }
          }
        }
      },
      {
        $addFields: {
          attendanceRate: {
            $multiply: [
              { $divide: ['$present', '$total'] },
              100
            ]
          }
        }
      },
      { $sort: { attendanceRate: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        period: period,
        dateRange: {
          start: dateFilter.$gte,
          end: dateFilter.$lte
        },
        overallStats,
        dailyStats,
        classStats
      }
    });
  } catch (error) {
    console.error('Error fetching attendance analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching attendance analytics',
      error: error.message
    });
  }
});

// Get attendance by date (for calendar view)
router.get('/calendar', auth, async (req, res) => {
  try {
    const { month, year, classId } = req.query;

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: 'Month and year are required'
      });
    }

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    const filter = {
      organization: req.user.organization,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    };

    if (classId) filter.class = new mongoose.Types.ObjectId(classId);

    const attendanceData = await Attendance.aggregate([
      { $match: filter },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }
          },
          total: { $sum: 1 },
          present: {
            $sum: {
              $cond: [{ $eq: ['$status', 'present'] }, 1, 0]
            }
          },
          absent: {
            $sum: {
              $cond: [{ $eq: ['$status', 'absent'] }, 1, 0]
            }
          },
          late: {
            $sum: {
              $cond: [{ $eq: ['$status', 'late'] }, 1, 0]
            }
          }
        }
      },
      {
        $addFields: {
          attendanceRate: {
            $multiply: [
              { $divide: ['$present', '$total'] },
              100
            ]
          }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    res.json({
      success: true,
      data: attendanceData
    });
  } catch (error) {
    console.error('Error fetching calendar attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching calendar attendance',
      error: error.message
    });
  }
});

// Update attendance record
router.put('/:id', auth, authorize(['admin', 'teacher']), validateObjectId, async (req, res) => {
  try {
    const { status, notes } = req.body;

    const attendance = await Attendance.findOne({
      _id: req.params.id,
      organization: req.user.organization
    });

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found'
      });
    }

    attendance.status = status || attendance.status;
    attendance.notes = notes !== undefined ? notes : attendance.notes;
    attendance.markedBy = req.user._id;
    attendance.updatedAt = new Date();

    await attendance.save();

    await attendance.populate([
      { path: 'student', select: 'firstName lastName rollNumber' },
      { path: 'class', select: 'name' },
      { path: 'markedBy', select: 'firstName lastName' }
    ]);

    res.json({
      success: true,
      message: 'Attendance updated successfully',
      data: attendance
    });
  } catch (error) {
    console.error('Error updating attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating attendance',
      error: error.message
    });
  }
});

// Delete attendance record
router.delete('/:id', auth, authorize(['admin']), validateObjectId, async (req, res) => {
  try {
    const attendance = await Attendance.findOne({
      _id: req.params.id,
      organization: req.user.organization
    });

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found'
      });
    }

    await Attendance.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Attendance record deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting attendance',
      error: error.message
    });
  }
});

module.exports = router;