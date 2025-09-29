const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const User = require('../models/User');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validation');
const { body, param, query, validationResult } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Configure multer for profile image uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/student-photos');
    try {
      await fs.mkdir(uploadPath, { recursive: true });
      cb(null, uploadPath);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `student-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only JPEG, JPG and PNG images are allowed'));
    }
  }
});

// Get all student ID cards with filtering
router.get('/',
  authenticateToken,
  authorizeRoles(['admin', 'teacher', 'staff']),
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        sortBy = 'lastName',
        sortOrder = 'asc',
        gradeLevel,
        section,
        cardStatus,
        bloodGroup,
        search
      } = req.query;

      // Build filter query
      const filter = {
        organization: req.user.organizationId,
        isActive: true
      };

      if (gradeLevel) filter['academicInfo.currentGrade'] = gradeLevel;
      if (section) filter['academicInfo.section'] = section;
      if (cardStatus) filter.cardStatus = cardStatus;
      if (bloodGroup) filter['medicalInfo.bloodGroup'] = bloodGroup;

      // Search filter
      if (search) {
        filter.$or = [
          { firstName: new RegExp(search, 'i') },
          { lastName: new RegExp(search, 'i') },
          { studentId: new RegExp(search, 'i') },
          { 'contactInfo.email': new RegExp(search, 'i') }
        ];
      }

      // Pagination
      const skip = (page - 1) * limit;
      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

      // Execute query
      const [students, total] = await Promise.all([
        Student.find(filter)
          .populate('user', 'email isActive')
          .sort(sortOptions)
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        Student.countDocuments(filter)
      ]);

      // Transform data for ID card display
      const studentCards = students.map(student => ({
        id: student._id,
        studentId: student.studentId,
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.contactInfo?.email || student.user?.email,
        phone: student.contactInfo?.phone,
        gradeLevel: student.academicInfo?.currentGrade,
        section: student.academicInfo?.section,
        dateOfBirth: student.personalInfo?.dateOfBirth,
        address: student.contactInfo?.address,
        emergencyContact: student.emergencyContacts?.[0]?.phone,
        bloodGroup: student.medicalInfo?.bloodGroup,
        status: student.user?.isActive ? 'Active' : 'Inactive',
        enrollmentDate: student.academicInfo?.enrollmentDate,
        profileImage: student.profileImage || `/images/students/${student.studentId}.jpg`,
        qrCode: `QR_${student.studentId}`,
        cardStatus: student.cardStatus || 'Pending',
        lastPrinted: student.lastPrintedDate
      }));

      res.json({
        success: true,
        data: studentCards,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      });

    } catch (error) {
      console.error('Error fetching student ID cards:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching student ID cards',
        error: error.message
      });
    }
  }
);

// Get specific student ID card
router.get('/:id',
  authenticateToken,
  authorizeRoles(['admin', 'teacher', 'staff']),
  param('id').isMongoId().withMessage('Invalid student ID'),
  validateRequest,
  async (req, res) => {
    try {
      const student = await Student.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      })
        .populate('user', 'email isActive')
        .populate('academicInfo.currentClass', 'name section')
        .lean();

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      // Transform for ID card display
      const studentCard = {
        id: student._id,
        studentId: student.studentId,
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.contactInfo?.email || student.user?.email,
        phone: student.contactInfo?.phone,
        gradeLevel: student.academicInfo?.currentGrade,
        section: student.academicInfo?.section,
        className: student.academicInfo?.currentClass?.name,
        dateOfBirth: student.personalInfo?.dateOfBirth,
        address: student.contactInfo?.address,
        emergencyContacts: student.emergencyContacts,
        bloodGroup: student.medicalInfo?.bloodGroup,
        allergies: student.medicalInfo?.allergies,
        status: student.user?.isActive ? 'Active' : 'Inactive',
        enrollmentDate: student.academicInfo?.enrollmentDate,
        profileImage: student.profileImage || `/images/students/${student.studentId}.jpg`,
        qrCode: `QR_${student.studentId}`,
        cardStatus: student.cardStatus || 'Pending',
        lastPrinted: student.lastPrintedDate,
        cardValidUntil: student.cardValidUntil
      };

      res.json({
        success: true,
        data: studentCard
      });

    } catch (error) {
      console.error('Error fetching student ID card:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching student ID card',
        error: error.message
      });
    }
  }
);

// Generate/Print student ID cards
router.post('/generate',
  authenticateToken,
  authorizeRoles(['admin', 'staff']),
  body('studentIds').isArray().withMessage('Student IDs array is required'),
  body('studentIds.*').isMongoId().withMessage('Invalid student ID'),
  validateRequest,
  async (req, res) => {
    try {
      const { studentIds } = req.body;

      // Update card status and last printed date
      const updateResult = await Student.updateMany(
        {
          _id: { $in: studentIds },
          organization: req.user.organizationId,
          isActive: true
        },
        {
          $set: {
            cardStatus: 'Issued',
            lastPrintedDate: new Date(),
            cardValidUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // Valid for 1 year
          }
        }
      );

      if (updateResult.matchedCount === 0) {
        return res.status(404).json({
          success: false,
          message: 'No students found'
        });
      }

      // Get updated student data
      const students = await Student.find({
        _id: { $in: studentIds },
        organization: req.user.organizationId,
        isActive: true
      })
        .populate('user', 'email')
        .lean();

      // Transform for card generation
      const cardData = students.map(student => ({
        studentId: student.studentId,
        firstName: student.firstName,
        lastName: student.lastName,
        gradeLevel: student.academicInfo?.currentGrade,
        section: student.academicInfo?.section,
        profileImage: student.profileImage || `/images/students/${student.studentId}.jpg`,
        qrCode: `QR_${student.studentId}`,
        bloodGroup: student.medicalInfo?.bloodGroup,
        emergencyContact: student.emergencyContacts?.[0]?.phone,
        validUntil: student.cardValidUntil
      }));

      res.json({
        success: true,
        message: `${updateResult.modifiedCount} student ID cards generated successfully`,
        data: {
          cardsGenerated: updateResult.modifiedCount,
          cards: cardData
        }
      });

    } catch (error) {
      console.error('Error generating student ID cards:', error);
      res.status(500).json({
        success: false,
        message: 'Error generating student ID cards',
        error: error.message
      });
    }
  }
);

// Update card status
router.patch('/:id/status',
  authenticateToken,
  authorizeRoles(['admin', 'staff']),
  param('id').isMongoId().withMessage('Invalid student ID'),
  body('cardStatus').isIn(['Pending', 'Issued', 'Expired', 'Damaged', 'Lost']).withMessage('Invalid card status'),
  body('reason').optional().trim(),
  validateRequest,
  async (req, res) => {
    try {
      const { cardStatus, reason } = req.body;

      const student = await Student.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      // Update card status
      student.cardStatus = cardStatus;

      if (cardStatus === 'Lost' || cardStatus === 'Damaged') {
        student.cardReplacementRequests = student.cardReplacementRequests || [];
        student.cardReplacementRequests.push({
          requestDate: new Date(),
          reason: reason || cardStatus,
          requestedBy: req.user.userId,
          status: 'Pending'
        });
      }

      if (cardStatus === 'Expired') {
        student.cardValidUntil = new Date(); // Set as expired
      }

      await student.save();

      res.json({
        success: true,
        message: 'Card status updated successfully',
        data: {
          studentId: student.studentId,
          cardStatus: student.cardStatus,
          cardValidUntil: student.cardValidUntil
        }
      });

    } catch (error) {
      console.error('Error updating card status:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating card status',
        error: error.message
      });
    }
  }
);

// Upload student profile photo
router.post('/:id/photo',
  authenticateToken,
  authorizeRoles(['admin', 'staff']),
  upload.single('photo'),
  param('id').isMongoId().withMessage('Invalid student ID'),
  validateRequest,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Photo file is required'
        });
      }

      const student = await Student.findOne({
        _id: req.params.id,
        organization: req.user.organizationId,
        isActive: true
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      // Delete old photo if exists
      if (student.profileImage && student.profileImage.startsWith('/uploads/')) {
        const oldPhotoPath = path.join(__dirname, '../../', student.profileImage);
        try {
          await fs.unlink(oldPhotoPath);
        } catch (error) {
          console.log('Could not delete old photo:', error.message);
        }
      }

      // Update student with new photo
      student.profileImage = `/uploads/student-photos/${req.file.filename}`;
      await student.save();

      res.json({
        success: true,
        message: 'Profile photo uploaded successfully',
        data: {
          studentId: student.studentId,
          profileImage: student.profileImage
        }
      });

    } catch (error) {
      console.error('Error uploading profile photo:', error);
      res.status(500).json({
        success: false,
        message: 'Error uploading profile photo',
        error: error.message
      });
    }
  }
);

// Get card statistics
router.get('/stats/overview',
  authenticateToken,
  authorizeRoles(['admin', 'teacher', 'staff']),
  async (req, res) => {
    try {
      const stats = await Student.aggregate([
        {
          $match: {
            organization: req.user.organizationId,
            isActive: true
          }
        },
        {
          $group: {
            _id: '$cardStatus',
            count: { $sum: 1 }
          }
        }
      ]);

      // Get total count
      const totalStudents = await Student.countDocuments({
        organization: req.user.organizationId,
        isActive: true
      });

      // Get cards expiring soon (within 30 days)
      const expiringSoon = await Student.countDocuments({
        organization: req.user.organizationId,
        isActive: true,
        cardValidUntil: {
          $gte: new Date(),
          $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      });

      // Transform stats
      const statusBreakdown = {
        'Pending': 0,
        'Issued': 0,
        'Expired': 0,
        'Damaged': 0,
        'Lost': 0
      };

      stats.forEach(stat => {
        if (statusBreakdown.hasOwnProperty(stat._id)) {
          statusBreakdown[stat._id] = stat.count;
        }
      });

      res.json({
        success: true,
        data: {
          totalStudents,
          statusBreakdown,
          expiringSoon,
          issued: statusBreakdown.Issued,
          pending: statusBreakdown.Pending,
          needsReplacement: statusBreakdown.Expired + statusBreakdown.Damaged + statusBreakdown.Lost
        }
      });

    } catch (error) {
      console.error('Error fetching card statistics:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching card statistics',
        error: error.message
      });
    }
  }
);

// Bulk update card statuses
router.patch('/bulk/status',
  authenticateToken,
  authorizeRoles(['admin']),
  body('studentIds').isArray().withMessage('Student IDs array is required'),
  body('studentIds.*').isMongoId().withMessage('Invalid student ID'),
  body('cardStatus').isIn(['Pending', 'Issued', 'Expired', 'Damaged', 'Lost']).withMessage('Invalid card status'),
  body('reason').optional().trim(),
  validateRequest,
  async (req, res) => {
    try {
      const { studentIds, cardStatus, reason } = req.body;

      const updateData = { cardStatus };

      if (cardStatus === 'Expired') {
        updateData.cardValidUntil = new Date();
      }

      const updateResult = await Student.updateMany(
        {
          _id: { $in: studentIds },
          organization: req.user.organizationId,
          isActive: true
        },
        {
          $set: updateData
        }
      );

      res.json({
        success: true,
        message: `${updateResult.modifiedCount} student card statuses updated successfully`,
        data: {
          updated: updateResult.modifiedCount,
          cardStatus
        }
      });

    } catch (error) {
      console.error('Error updating card statuses:', error);
      res.status(500).json({
        success: false,
        message: 'Error updating card statuses',
        error: error.message
      });
    }
  }
);

module.exports = router;