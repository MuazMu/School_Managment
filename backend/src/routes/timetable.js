const express = require('express');
const router = express.Router();
const Timetable = require('../models/Timetable');
const Class = require('../models/Class');
const Teacher = require('../models/Teacher');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { body, query, param, validationResult } = require('express-validator');

// Validation middleware
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({ field: err.param, message: err.msg }))
    });
  }
  next();
};

// Get all timetables with filters
router.get('/',
  authenticateToken,
  authorizeRoles(['school_admin', 'teacher', 'student', 'parent']),
  [
    query('classId').optional().isMongoId(),
    query('teacherId').optional().isMongoId(),
    query('dayOfWeek').optional().isIn(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
    query('academicYear').optional().isString(),
    query('term').optional().isString(),
    query('approvalStatus').optional().isIn(['Draft', 'Pending Approval', 'Approved', 'Rejected']),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const {
        classId,
        teacherId,
        dayOfWeek,
        academicYear,
        term,
        approvalStatus,
        page = 1,
        limit = 20
      } = req.query;

      const filter = {
        organizationId: req.user.organizationId,
        isActive: true
      };

      // Add filters
      if (classId) filter.classId = classId;
      if (teacherId) filter['slots.teacherId'] = teacherId;
      if (dayOfWeek) filter.dayOfWeek = dayOfWeek;
      if (academicYear) filter.academicYear = academicYear;
      if (term) filter.term = term;
      if (approvalStatus) filter.approvalStatus = approvalStatus;

      const skip = (page - 1) * limit;

      const [timetables, total] = await Promise.all([
        Timetable.find(filter)
          .populate('classId', 'name grade section')
          .populate('slots.teacherId', 'firstName lastName employeeId')
          .populate('createdBy', 'firstName lastName')
          .populate('approvedBy', 'firstName lastName')
          .sort({ dayOfWeek: 1, 'slots.0.startTime': 1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Timetable.countDocuments(filter)
      ]);

      res.json({
        success: true,
        data: timetables,
        pagination: {
          total,
          page,
          pages: Math.ceil(total / limit),
          limit
        }
      });
    } catch (error) {
      console.error('Error fetching timetables:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching timetables',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Get weekly schedule for a class
router.get('/weekly/:classId',
  authenticateToken,
  [
    param('classId').isMongoId(),
    query('academicYear').notEmpty().isString(),
    query('term').notEmpty().isString()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { classId } = req.params;
      const { academicYear, term } = req.query;

      const weeklySchedule = await Timetable.getWeeklySchedule(
        req.user.organizationId,
        classId,
        academicYear,
        term
      );

      res.json({
        success: true,
        data: weeklySchedule
      });
    } catch (error) {
      console.error('Error fetching weekly schedule:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching weekly schedule',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Get teacher's schedule
router.get('/teacher/:teacherId',
  authenticateToken,
  authorizeRoles(['school_admin', 'teacher']),
  [
    param('teacherId').isMongoId(),
    query('academicYear').notEmpty().isString(),
    query('term').notEmpty().isString()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { teacherId } = req.params;
      const { academicYear, term } = req.query;

      const schedule = await Timetable.getTeacherSchedule(
        req.user.organizationId,
        teacherId,
        academicYear,
        term
      );

      res.json({
        success: true,
        data: schedule
      });
    } catch (error) {
      console.error('Error fetching teacher schedule:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching teacher schedule',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Get single timetable
router.get('/:id',
  authenticateToken,
  [param('id').isMongoId()],
  validateRequest,
  async (req, res) => {
    try {
      const timetable = await Timetable.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      })
      .populate('classId', 'name grade section')
      .populate('slots.teacherId', 'firstName lastName employeeId')
      .populate('createdBy', 'firstName lastName')
      .populate('approvedBy', 'firstName lastName')
      .lean();

      if (!timetable) {
        return res.status(404).json({
          success: false,
          message: 'Timetable not found'
        });
      }

      res.json({
        success: true,
        data: timetable
      });
    } catch (error) {
      console.error('Error fetching timetable:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching timetable',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Create new timetable
router.post('/',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [
    body('classId').notEmpty().isMongoId(),
    body('academicYear').notEmpty().isString(),
    body('term').notEmpty().isIn(['Term 1', 'Term 2', 'Term 3', 'Semester 1', 'Semester 2']),
    body('dayOfWeek').notEmpty().isIn(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
    body('slots').isArray({ min: 1 }),
    body('slots.*.startTime').notEmpty().matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
    body('slots.*.endTime').notEmpty().matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
    body('slots.*.subject').notEmpty().isString(),
    body('slots.*.teacherId').custom((value, { req, location, path }) => {
      const index = path.match(/\d+/)[0];
      if (!req.body.slots[index].isBreak) {
        return value && /^[0-9a-fA-F]{24}$/.test(value);
      }
      return true;
    }),
    body('slots.*.roomNumber').notEmpty().isString(),
    body('effectiveFrom').notEmpty().isISO8601()
  ],
  validateRequest,
  async (req, res) => {
    try {
      // Check for existing active timetable
      const existing = await Timetable.findOne({
        organizationId: req.user.organizationId,
        classId: req.body.classId,
        dayOfWeek: req.body.dayOfWeek,
        academicYear: req.body.academicYear,
        term: req.body.term,
        isActive: true
      });

      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'Active timetable already exists for this class and day'
        });
      }

      const timetable = new Timetable({
        ...req.body,
        organizationId: req.user.organizationId,
        createdBy: req.user.userId,
        isActive: true
      });

      // Check for conflicts
      const conflicts = await timetable.checkConflicts();
      if (conflicts.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Timetable has conflicts',
          conflicts
        });
      }

      await timetable.save();

      const populated = await Timetable.findById(timetable._id)
        .populate('classId', 'name grade section')
        .populate('slots.teacherId', 'firstName lastName employeeId')
        .populate('createdBy', 'firstName lastName');

      res.status(201).json({
        success: true,
        message: 'Timetable created successfully',
        data: populated
      });
    } catch (error) {
      console.error('Error creating timetable:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating timetable',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Update timetable
router.put('/:id',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [
    param('id').isMongoId(),
    body('slots').optional().isArray(),
    body('effectiveFrom').optional().isISO8601(),
    body('effectiveTo').optional().isISO8601(),
    body('approvalStatus').optional().isIn(['Draft', 'Pending Approval', 'Approved', 'Rejected'])
  ],
  validateRequest,
  async (req, res) => {
    try {
      const timetable = await Timetable.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      });

      if (!timetable) {
        return res.status(404).json({
          success: false,
          message: 'Timetable not found'
        });
      }

      // Update fields
      Object.keys(req.body).forEach(key => {
        if (req.body[key] !== undefined && key !== '_id' && key !== 'organizationId') {
          timetable[key] = req.body[key];
        }
      });

      timetable.updatedBy = req.user.userId;
      timetable.version += 1;

      // Check for conflicts if slots were updated
      if (req.body.slots) {
        const conflicts = await timetable.checkConflicts();
        if (conflicts.length > 0) {
          return res.status(400).json({
            success: false,
            message: 'Updated timetable has conflicts',
            conflicts
          });
        }
      }

      await timetable.save();

      const populated = await Timetable.findById(timetable._id)
        .populate('classId', 'name grade section')
        .populate('slots.teacherId', 'firstName lastName employeeId')
        .populate('updatedBy', 'firstName lastName');

      res.json({
        success: true,
        message: 'Timetable updated successfully',
        data: populated
      });
    } catch (error) {
      console.error('Error updating timetable:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating timetable',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Approve/Reject timetable
router.patch('/:id/approval',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [
    param('id').isMongoId(),
    body('status').notEmpty().isIn(['Approved', 'Rejected']),
    body('reason').if(body('status').equals('Rejected')).notEmpty().isString()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { status, reason } = req.body;

      const timetable = await Timetable.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      });

      if (!timetable) {
        return res.status(404).json({
          success: false,
          message: 'Timetable not found'
        });
      }

      timetable.approvalStatus = status;
      timetable.approvedBy = req.user.userId;
      timetable.approvalDate = new Date();

      if (status === 'Rejected') {
        timetable.rejectionReason = reason;
      }

      await timetable.save();

      res.json({
        success: true,
        message: `Timetable ${status.toLowerCase()} successfully`,
        data: timetable
      });
    } catch (error) {
      console.error('Error updating approval status:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating approval status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Add substitute teacher
router.post('/:id/substitute',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [
    param('id').isMongoId(),
    body('slotIndex').notEmpty().isInt({ min: 0 }),
    body('substituteTeacherId').notEmpty().isMongoId(),
    body('reason').notEmpty().isString()
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { slotIndex, substituteTeacherId, reason } = req.body;

      const timetable = await Timetable.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      });

      if (!timetable) {
        return res.status(404).json({
          success: false,
          message: 'Timetable not found'
        });
      }

      if (!timetable.slots[slotIndex]) {
        return res.status(400).json({
          success: false,
          message: 'Invalid slot index'
        });
      }

      const slot = timetable.slots[slotIndex];
      slot.originalTeacherId = slot.teacherId;
      slot.teacherId = substituteTeacherId;
      slot.isSubstitute = true;
      slot.substituteReason = reason;

      await timetable.save();

      res.json({
        success: true,
        message: 'Substitute teacher assigned successfully',
        data: timetable
      });
    } catch (error) {
      console.error('Error assigning substitute:', error);
      res.status(500).json({
        success: false,
        message: 'Error assigning substitute',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Delete timetable (soft delete)
router.delete('/:id',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [param('id').isMongoId()],
  validateRequest,
  async (req, res) => {
    try {
      const timetable = await Timetable.findOne({
        _id: req.params.id,
        organizationId: req.user.organizationId
      });

      if (!timetable) {
        return res.status(404).json({
          success: false,
          message: 'Timetable not found'
        });
      }

      timetable.isActive = false;
      timetable.updatedBy = req.user.userId;
      await timetable.save();

      res.json({
        success: true,
        message: 'Timetable deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting timetable:', error);
      res.status(500).json({
        success: false,
        message: 'Error deleting timetable',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Bulk create timetables
router.post('/bulk',
  authenticateToken,
  authorizeRoles(['school_admin']),
  [
    body('timetables').isArray({ min: 1 }),
    body('timetables.*.classId').notEmpty().isMongoId(),
    body('timetables.*.dayOfWeek').notEmpty().isString(),
    body('timetables.*.slots').isArray({ min: 1 })
  ],
  validateRequest,
  async (req, res) => {
    try {
      const { timetables } = req.body;
      const created = [];
      const errors = [];

      for (let i = 0; i < timetables.length; i++) {
        try {
          const timetable = new Timetable({
            ...timetables[i],
            organizationId: req.user.organizationId,
            createdBy: req.user.userId
          });

          const conflicts = await timetable.checkConflicts();
          if (conflicts.length > 0) {
            errors.push({
              index: i,
              classId: timetables[i].classId,
              dayOfWeek: timetables[i].dayOfWeek,
              conflicts
            });
          } else {
            await timetable.save();
            created.push(timetable);
          }
        } catch (error) {
          errors.push({
            index: i,
            error: error.message
          });
        }
      }

      res.json({
        success: true,
        message: `Created ${created.length} timetables`,
        data: {
          created: created.length,
          failed: errors.length,
          errors: errors.length > 0 ? errors : undefined
        }
      });
    } catch (error) {
      console.error('Error in bulk creation:', error);
      res.status(500).json({
        success: false,
        message: 'Error in bulk creation',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

module.exports = router;