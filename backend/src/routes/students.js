const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');

const Student = require('../models/Student');
const User = require('../models/User');
const { roleMiddleware, permissionMiddleware, branchAccessMiddleware } = require('../middleware/auth');
const { validateTenantLimits } = require('../middleware/tenant');
const SecurityUtils = require('../utils/security');
const dbOptimizer = require('../utils/dbOptimizer');
const logger = require('../utils/logger');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['csv', 'xlsx', 'xls'];
    const isValidType = SecurityUtils.validateFileType(file.originalname, allowedTypes);

    if (isValidType) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV and Excel files are allowed'), false);
    }
  }
});

// GET /api/students - List students with filters and pagination
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('search').optional().trim(),
  query('gradeLevel').optional().trim(),
  query('section').optional().trim(),
  query('branchId').optional().trim(),
  query('status').optional().isIn(['active', 'inactive', 'graduated', 'transferred', 'suspended'])
], async (req, res) => {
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
      page = 1,
      limit = 20,
      search,
      gradeLevel,
      section,
      branchId,
      status = 'active'
    } = req.query;

    // Build query
    let query = {
      organizationId: req.organizationId,
      status
    };

    // Add branch filter
    if (branchId) {
      query.branchId = branchId;
    } else if (req.branchId) {
      query.branchId = req.branchId;
    }

    // Add grade level filter
    if (gradeLevel) {
      query['currentGrade.gradeLevel'] = gradeLevel;
    }

    // Add section filter
    if (section) {
      query['currentGrade.section'] = section;
    }

    // Add search functionality
    if (search) {
      const searchQuery = SecurityUtils.optimizeTextSearch(search, [
        'personalInfo.firstName',
        'personalInfo.lastName',
        'personalInfo.email',
        'admissionInfo.admissionNumber',
        'studentId'
      ]);

      // We need to search in the User model for personal info
      const userIds = await User.find({
        organizationId: req.organizationId,
        role: 'student',
        $or: [
          { 'personalInfo.firstName': new RegExp(search, 'i') },
          { 'personalInfo.lastName': new RegExp(search, 'i') },
          { 'personalInfo.email': new RegExp(search, 'i') }
        ]
      }).distinct('_id');

      query.$or = [
        { userId: { $in: userIds } },
        { 'admissionInfo.admissionNumber': new RegExp(search, 'i') },
        { studentId: new RegExp(search, 'i') }
      ];
    }

    // Sanitize query
    query = SecurityUtils.sanitizeMongoQuery(query);

    // Check cache first
    const cacheKey = dbOptimizer.generateCacheKey(
      'students',
      req.organizationId,
      JSON.stringify({ query, page, limit })
    );

    const cachedResult = await dbOptimizer.get(cacheKey);
    if (cachedResult) {
      return res.json({
        success: true,
        data: cachedResult
      });
    }

    // Execute query with optimization and timeout
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { 'currentGrade.gradeLevel': 1, 'currentGrade.section': 1, createdAt: -1 },
      populate: [
        {
          path: 'userId',
          select: 'personalInfo.firstName personalInfo.lastName personalInfo.email personalInfo.phone personalInfo.profilePicture'
        },
        {
          path: 'currentGrade.classTeacher',
          select: 'personalInfo.firstName personalInfo.lastName'
        }
      ]
    };

    // Add timeout wrapper to prevent hanging queries
    const queryTimeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Query timeout after 5 seconds')), 5000)
    );

    const studentsQuery = dbOptimizer.buildOptimizedQuery(Student, query, options);
    const totalQuery = Student.countDocuments(query);

    const [students, total] = await Promise.race([
      Promise.all([studentsQuery, totalQuery]),
      queryTimeout
    ]);

    const result = {
      students,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    };

    // Cache the result
    await dbOptimizer.set(cacheKey, result, 300); // 5 minutes cache

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('Get students error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/students/:id - Get single student
router.get('/:id', [
  param('id').isMongoId().withMessage('Invalid student ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const studentId = req.params.id;

    // Check cache first
    const cacheKey = dbOptimizer.generateStudentCacheKey(req.organizationId, studentId);
    const cachedStudent = await dbOptimizer.get(cacheKey);

    if (cachedStudent) {
      return res.json({
        success: true,
        data: cachedStudent
      });
    }

    const student = await Student.findOne({
      _id: studentId,
      organizationId: req.organizationId
    }).populate([
      {
        path: 'userId',
        select: 'personalInfo preferences status lastLogin'
      },
      {
        path: 'currentGrade.classTeacher',
        select: 'personalInfo.firstName personalInfo.lastName personalInfo.email'
      }
    ]).lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Cache the result
    await dbOptimizer.set(cacheKey, student, 600); // 10 minutes cache

    res.json({
      success: true,
      data: student
    });

  } catch (error) {
    logger.error('Get student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/students - Create new student
router.post('/', [
  roleMiddleware(['super_admin', 'admin']),
  validateTenantLimits('students'),
  body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters'),
  body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters'),
  body('email').optional().isEmail().normalizeEmail().withMessage('Valid email required'),
  body('dateOfBirth').isISO8601().withMessage('Valid date of birth required'),
  body('gender').isIn(['male', 'female', 'other']).withMessage('Valid gender required'),
  body('gradeLevel').trim().notEmpty().withMessage('Grade level is required'),
  body('section').trim().notEmpty().withMessage('Section is required'),
  body('branchId').trim().notEmpty().withMessage('Branch ID is required'),
  body('guardianInfo').isArray({ min: 1 }).withMessage('At least one guardian is required'),
  body('guardianInfo.*.name').trim().isLength({ min: 2, max: 100 }).withMessage('Guardian name required'),
  body('guardianInfo.*.relationship').isIn(['father', 'mother', 'guardian', 'grandparent', 'uncle', 'aunt', 'other']),
  body('guardianInfo.*.contact.phone').isMobilePhone().withMessage('Valid phone number required')
], branchAccessMiddleware, async (req, res) => {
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
      firstName,
      lastName,
      email,
      dateOfBirth,
      gender,
      gradeLevel,
      section,
      branchId,
      guardianInfo,
      medicalInfo,
      address
    } = req.body;

    // Sanitize all inputs
    const sanitizedData = {
      firstName: SecurityUtils.sanitizeInput(firstName),
      lastName: SecurityUtils.sanitizeInput(lastName),
      email: email ? SecurityUtils.sanitizeInput(email) : null,
      dateOfBirth: new Date(dateOfBirth),
      gender: SecurityUtils.sanitizeInput(gender),
      gradeLevel: SecurityUtils.sanitizeInput(gradeLevel),
      section: SecurityUtils.sanitizeInput(section),
      branchId: SecurityUtils.sanitizeInput(branchId),
      guardianInfo: guardianInfo.map(guardian => ({
        name: SecurityUtils.sanitizeInput(guardian.name),
        relationship: SecurityUtils.sanitizeInput(guardian.relationship),
        contact: {
          phone: SecurityUtils.sanitizeInput(guardian.contact.phone),
          email: guardian.contact.email ? SecurityUtils.sanitizeInput(guardian.contact.email) : null,
          address: guardian.contact.address ? {
            street: SecurityUtils.sanitizeInput(guardian.contact.address.street || ''),
            city: SecurityUtils.sanitizeInput(guardian.contact.address.city || ''),
            state: SecurityUtils.sanitizeInput(guardian.contact.address.state || ''),
            zipCode: SecurityUtils.sanitizeInput(guardian.contact.address.zipCode || ''),
            country: SecurityUtils.sanitizeInput(guardian.contact.address.country || '')
          } : null
        },
        occupation: guardian.occupation ? SecurityUtils.sanitizeInput(guardian.occupation) : null,
        isPrimary: guardian.isPrimary || false,
        emergencyContact: guardian.emergencyContact || false
      }))
    };

    // Check if email is already used by another student
    if (sanitizedData.email) {
      const existingUser = await User.findOne({
        'personalInfo.email': sanitizedData.email,
        organizationId: req.organizationId
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email address is already in use'
        });
      }
    }

    // Generate unique IDs
    const currentYear = new Date().getFullYear();
    const studentCount = await Student.countDocuments({
      organizationId: req.organizationId,
      branchId: sanitizedData.branchId
    });

    const studentId = `${req.organizationId}-${sanitizedData.branchId}-${currentYear}-${String(studentCount + 1).padStart(4, '0')}`;
    const admissionNumber = `${sanitizedData.branchId}-${currentYear}-${String(studentCount + 1).padStart(4, '0')}`;
    const userId = `${req.organizationId}_STU_${String(studentCount + 1).padStart(4, '0')}`;

    // Create user account
    const defaultPassword = 'Student@123'; // This should be generated securely and sent via email
    const user = new User({
      userId,
      organizationId: req.organizationId,
      branchIds: [sanitizedData.branchId],
      role: 'student',
      personalInfo: {
        firstName: sanitizedData.firstName,
        lastName: sanitizedData.lastName,
        email: sanitizedData.email,
        dateOfBirth: sanitizedData.dateOfBirth,
        gender: sanitizedData.gender,
        address: address ? {
          street: SecurityUtils.sanitizeInput(address.street || ''),
          city: SecurityUtils.sanitizeInput(address.city || ''),
          state: SecurityUtils.sanitizeInput(address.state || ''),
          zipCode: SecurityUtils.sanitizeInput(address.zipCode || ''),
          country: SecurityUtils.sanitizeInput(address.country || '')
        } : null
      },
      uniqueId: `${req.organizationId.substring(0, 3)}-S-${currentYear}-${String(studentCount + 1).padStart(4, '0')}`,
      credentials: {
        password: defaultPassword
      },
      status: 'active',
      permissions: ['view_grades', 'view_attendance', 'view_schedule', 'submit_assignments']
    });

    await user.save();

    // Create student record
    const student = new Student({
      studentId,
      userId: user._id,
      organizationId: req.organizationId,
      branchId: sanitizedData.branchId,
      admissionInfo: {
        admissionNumber,
        admissionDate: new Date(),
        academicYear: `${currentYear}-${currentYear + 1}`
      },
      currentGrade: {
        gradeLevel: sanitizedData.gradeLevel,
        section: sanitizedData.section,
        rollNumber: String(studentCount + 1).padStart(2, '0')
      },
      guardianInfo: sanitizedData.guardianInfo,
      medicalInfo: medicalInfo ? {
        bloodGroup: medicalInfo.bloodGroup ? SecurityUtils.sanitizeInput(medicalInfo.bloodGroup) : null,
        allergies: medicalInfo.allergies ? medicalInfo.allergies.map(a => SecurityUtils.sanitizeInput(a)) : [],
        medications: medicalInfo.medications ? medicalInfo.medications.map(m => SecurityUtils.sanitizeInput(m)) : [],
        emergencyContact: medicalInfo.emergencyContact ? {
          name: SecurityUtils.sanitizeInput(medicalInfo.emergencyContact.name || ''),
          phone: SecurityUtils.sanitizeInput(medicalInfo.emergencyContact.phone || ''),
          relationship: SecurityUtils.sanitizeInput(medicalInfo.emergencyContact.relationship || '')
        } : null
      } : null,
      feeRecords: [{
        academicYear: `${currentYear}-${currentYear + 1}`,
        feeStructure: {
          tuition: 0,
          transportation: 0,
          meals: 0,
          activities: 0,
          library: 0,
          laboratory: 0,
          other: 0,
          total: 0
        },
        payments: [],
        balance: 0
      }]
    });

    await student.save();

    // Invalidate cache
    await dbOptimizer.invalidateStudentCache(
      req.organizationId,
      student._id,
      sanitizedData.gradeLevel,
      sanitizedData.section
    );

    // TODO: Send welcome email with login credentials

    logger.info(`Student created: ${studentId} by ${req.user.personalInfo.email}`);

    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: {
        studentId: student.studentId,
        admissionNumber: student.admissionInfo.admissionNumber,
        userId: user.userId,
        defaultPassword // In production, this should not be returned
      }
    });

  } catch (error) {
    logger.error('Create student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// PUT /api/students/:id - Update student
router.put('/:id', [
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId().withMessage('Invalid student ID'),
  body('firstName').optional().trim().isLength({ min: 2, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 2, max: 50 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('gradeLevel').optional().trim().notEmpty(),
  body('section').optional().trim().notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const studentId = req.params.id;
    const updateData = SecurityUtils.sanitizeMongoQuery(req.body);

    const student = await Student.findOne({
      _id: studentId,
      organizationId: req.organizationId
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Update student record
    Object.assign(student, updateData);
    await student.save();

    // Update user record if personal info changed
    if (updateData.firstName || updateData.lastName || updateData.email) {
      const userUpdate = {};
      if (updateData.firstName) userUpdate['personalInfo.firstName'] = updateData.firstName;
      if (updateData.lastName) userUpdate['personalInfo.lastName'] = updateData.lastName;
      if (updateData.email) userUpdate['personalInfo.email'] = updateData.email;

      await User.findByIdAndUpdate(student.userId, userUpdate);
    }

    // Invalidate cache
    await dbOptimizer.invalidateStudentCache(
      req.organizationId,
      studentId,
      student.currentGrade.gradeLevel,
      student.currentGrade.section
    );

    logger.info(`Student updated: ${student.studentId} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'Student updated successfully'
    });

  } catch (error) {
    logger.error('Update student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/students/bulk-import - Bulk import students
router.post('/bulk-import', [
  roleMiddleware(['super_admin', 'admin']),
  upload.single('file')
], async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File is required'
      });
    }

    const filePath = req.file.path;
    const students = [];
    const errors = [];

    // Parse CSV file
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => {
        try {
          // Validate and sanitize each row
          const student = {
            firstName: SecurityUtils.sanitizeInput(row.firstName),
            lastName: SecurityUtils.sanitizeInput(row.lastName),
            email: row.email ? SecurityUtils.sanitizeInput(row.email) : null,
            dateOfBirth: new Date(row.dateOfBirth),
            gender: SecurityUtils.sanitizeInput(row.gender),
            gradeLevel: SecurityUtils.sanitizeInput(row.gradeLevel),
            section: SecurityUtils.sanitizeInput(row.section),
            branchId: SecurityUtils.sanitizeInput(row.branchId),
            guardianName: SecurityUtils.sanitizeInput(row.guardianName),
            guardianPhone: SecurityUtils.sanitizeInput(row.guardianPhone),
            guardianRelationship: SecurityUtils.sanitizeInput(row.guardianRelationship)
          };

          // Basic validation
          if (!student.firstName || !student.lastName || !student.gradeLevel || !student.section) {
            errors.push(`Row ${students.length + 1}: Missing required fields`);
            return;
          }

          students.push(student);
        } catch (error) {
          errors.push(`Row ${students.length + 1}: ${error.message}`);
        }
      })
      .on('end', async () => {
        try {
          // Clean up uploaded file
          fs.unlinkSync(filePath);

          if (errors.length > 0) {
            return res.status(400).json({
              success: false,
              message: 'Validation errors found',
              errors
            });
          }

          // Process students in batches
          const batchSize = 50;
          const results = {
            created: 0,
            failed: 0,
            errors: []
          };

          for (let i = 0; i < students.length; i += batchSize) {
            const batch = students.slice(i, i + batchSize);

            for (const studentData of batch) {
              try {
                // Check if email is already used by another student
                if (studentData.email) {
                  const existingUser = await User.findOne({
                    'personalInfo.email': studentData.email,
                    organizationId: req.organizationId
                  });

                  if (existingUser) {
                    results.failed++;
                    results.errors.push(`Student ${studentData.firstName} ${studentData.lastName}: Email address is already in use`);
                    continue;
                  }
                }

                // Generate unique IDs
                const currentYear = new Date().getFullYear();
                const studentCount = await Student.countDocuments({
                  organizationId: req.organizationId,
                  branchId: studentData.branchId
                });

                const studentId = `${req.organizationId}-${studentData.branchId}-${currentYear}-${String(studentCount + 1).padStart(4, '0')}`;
                const admissionNumber = `${studentData.branchId}-${currentYear}-${String(studentCount + 1).padStart(4, '0')}`;
                const userId = `${req.organizationId}_STU_${String(studentCount + 1).padStart(4, '0')}`;

                // Create user account
                const defaultPassword = 'Student@123';
                const user = new User({
                  userId,
                  organizationId: req.organizationId,
                  branchIds: [studentData.branchId],
                  role: 'student',
                  personalInfo: {
                    firstName: studentData.firstName,
                    lastName: studentData.lastName,
                    email: studentData.email,
                    dateOfBirth: studentData.dateOfBirth,
                    gender: studentData.gender
                  },
                  uniqueId: `${req.organizationId.substring(0, 3)}-S-${currentYear}-${String(studentCount + 1).padStart(4, '0')}`,
                  credentials: {
                    password: defaultPassword
                  },
                  status: 'active',
                  permissions: ['view_grades', 'view_attendance', 'view_schedule', 'submit_assignments']
                });

                await user.save();

                // Create student record
                const student = new Student({
                  studentId,
                  userId: user._id,
                  organizationId: req.organizationId,
                  branchId: studentData.branchId,
                  admissionInfo: {
                    admissionNumber,
                    admissionDate: new Date(),
                    academicYear: `${currentYear}-${currentYear + 1}`
                  },
                  currentGrade: {
                    gradeLevel: studentData.gradeLevel,
                    section: studentData.section,
                    rollNumber: String(studentCount + 1).padStart(2, '0')
                  },
                  guardianInfo: [{
                    name: studentData.guardianName,
                    relationship: studentData.guardianRelationship || 'guardian',
                    contact: {
                      phone: studentData.guardianPhone
                    },
                    isPrimary: true,
                    emergencyContact: true
                  }],
                  feeRecords: [{
                    academicYear: `${currentYear}-${currentYear + 1}`,
                    feeStructure: {
                      tuition: 0,
                      transportation: 0,
                      meals: 0,
                      activities: 0,
                      library: 0,
                      laboratory: 0,
                      other: 0,
                      total: 0
                    },
                    payments: [],
                    balance: 0
                  }]
                });

                await student.save();
                results.created++;
              } catch (error) {
                results.failed++;
                results.errors.push(`Student ${studentData.firstName} ${studentData.lastName}: ${error.message}`);
              }
            }
          }

          // Invalidate relevant caches
          await dbOptimizer.invalidateOrganizationCache(req.organizationId);

          res.json({
            success: true,
            message: 'Bulk import completed',
            data: results
          });

        } catch (error) {
          logger.error('Bulk import processing error:', error);
          res.status(500).json({
            success: false,
            message: 'Failed to process bulk import'
          });
        }
      })
      .on('error', (error) => {
        fs.unlinkSync(filePath);
        logger.error('File parsing error:', error);
        res.status(400).json({
          success: false,
          message: 'Failed to parse file'
        });
      });

  } catch (error) {
    logger.error('Bulk import error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// POST /api/students/:id/attendance - Mark attendance
router.post('/:id/attendance', [
  roleMiddleware(['super_admin', 'admin', 'teacher']),
  param('id').isMongoId().withMessage('Invalid student ID'),
  body('status').isIn(['present', 'absent', 'late', 'excused']).withMessage('Valid status required'),
  body('date').optional().isISO8601().withMessage('Valid date required'),
  body('remarks').optional().trim().isLength({ max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const studentId = req.params.id;
    const { status, date, remarks } = req.body;

    const student = await Student.findOne({
      _id: studentId,
      organizationId: req.organizationId
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    const attendanceDate = date ? new Date(date) : new Date();
    attendanceDate.setHours(0, 0, 0, 0);

    // Check if attendance already marked for this date
    const existingAttendance = student.attendanceRecords.find(
      record => record.date.getTime() === attendanceDate.getTime()
    );

    if (existingAttendance) {
      existingAttendance.status = status;
      existingAttendance.remarks = remarks || '';
      existingAttendance.markedBy = req.user._id;
    } else {
      student.attendanceRecords.push({
        date: attendanceDate,
        status,
        remarks: remarks || '',
        markedBy: req.user._id,
        timeIn: status === 'present' || status === 'late' ? new Date() : null
      });
    }

    await student.save();

    // Invalidate cache
    await dbOptimizer.invalidateStudentCache(
      req.organizationId,
      studentId,
      student.currentGrade.gradeLevel,
      student.currentGrade.section
    );

    // Send real-time update via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to(req.organizationId).emit('attendance_updated', {
        studentId: student.studentId,
        status,
        date: attendanceDate,
        markedBy: req.user.personalInfo.firstName + ' ' + req.user.personalInfo.lastName
      });
    }

    logger.info(`Attendance marked for student ${student.studentId}: ${status} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'Attendance marked successfully'
    });

  } catch (error) {
    logger.error('Mark attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/students/:id/attendance - Get student attendance
router.get('/:id/attendance', [
  param('id').isMongoId().withMessage('Invalid student ID'),
  query('month').optional().isInt({ min: 1, max: 12 }),
  query('year').optional().isInt({ min: 2020, max: 2030 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const studentId = req.params.id;
    const { month, year } = req.query;

    const student = await Student.findOne({
      _id: studentId,
      organizationId: req.organizationId
    }).select('attendanceRecords currentGrade').lean();

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Filter attendance records by month/year if provided
    let attendanceRecords = student.attendanceRecords;

    if (month && year) {
      attendanceRecords = attendanceRecords.filter(record => {
        const recordDate = new Date(record.date);
        return recordDate.getMonth() + 1 === parseInt(month) &&
               recordDate.getFullYear() === parseInt(year);
      });
    }

    // Calculate statistics
    const totalDays = attendanceRecords.length;
    const presentDays = attendanceRecords.filter(record =>
      record.status === 'present' || record.status === 'late'
    ).length;
    const absentDays = attendanceRecords.filter(record =>
      record.status === 'absent'
    ).length;
    const percentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

    res.json({
      success: true,
      data: {
        attendanceRecords,
        statistics: {
          totalDays,
          presentDays,
          absentDays,
          percentage
        }
      }
    });

  } catch (error) {
    logger.error('Get attendance error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// DELETE /api/students/:id - Delete/deactivate student
router.delete('/:id', [
  roleMiddleware(['super_admin', 'admin']),
  param('id').isMongoId().withMessage('Invalid student ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const studentId = req.params.id;

    const student = await Student.findOne({
      _id: studentId,
      organizationId: req.organizationId
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Soft delete - change status instead of actually deleting
    student.status = 'inactive';
    student.isActive = false;
    await student.save();

    // Also deactivate the user account
    await User.findByIdAndUpdate(student.userId, {
      status: 'inactive',
      isActive: false
    });

    // Invalidate cache
    await dbOptimizer.invalidateStudentCache(
      req.organizationId,
      studentId,
      student.currentGrade.gradeLevel,
      student.currentGrade.section
    );

    logger.info(`Student deactivated: ${student.studentId} by ${req.user.personalInfo.email}`);

    res.json({
      success: true,
      message: 'Student deactivated successfully'
    });

  } catch (error) {
    logger.error('Delete student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// GET /api/students/stats/overview - Get student statistics overview
router.get('/stats/overview', async (req, res) => {
  try {
    const organizationId = req.organizationId;

    // Get basic student statistics
    const totalStudents = await Student.countDocuments({
      organizationId,
      status: { $ne: 'inactive' }
    });

    const activeStudents = await Student.countDocuments({
      organizationId,
      status: 'active'
    });

    const newStudentsThisMonth = await Student.countDocuments({
      organizationId,
      'admissionInfo.admissionDate': {
        $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      }
    });

    // Get grade level distribution
    const gradeDistribution = await Student.aggregate([
      {
        $match: {
          organizationId,
          status: { $ne: 'inactive' }
        }
      },
      {
        $group: {
          _id: '$currentGrade.gradeLevel',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Get gender distribution
    const genderDistribution = await Student.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $match: {
          organizationId,
          status: { $ne: 'inactive' }
        }
      },
      {
        $group: {
          _id: '$user.personalInfo.gender',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        totalStudents,
        activeStudents,
        newStudentsThisMonth,
        gradeDistribution,
        genderDistribution
      }
    });

  } catch (error) {
    logger.error('Get student stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;