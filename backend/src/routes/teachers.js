const express = require('express');
const router = express.Router();
const Teacher = require('../models/Teacher');
const TeacherSchedule = require('../models/TeacherSchedule');
const TeacherEvaluation = require('../models/TeacherEvaluation');
const CalendarEvent = require('../models/CalendarEvent');

// Middleware for authentication (to be implemented)
const authenticate = (req, res, next) => {
  // TODO: Implement authentication
  next();
};

// Middleware for authorization
const authorize = (roles) => {
  return (req, res, next) => {
    // TODO: Implement role-based authorization
    next();
  };
};

// GET /api/teachers - Get all teachers with filters
router.get('/', authenticate, async (req, res) => {
  try {
    const {
      organizationId,
      branchId,
      department,
      status,
      designation,
      subject,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    const query = { 'metadata.isDeleted': false };

    if (organizationId) query.organizationId = organizationId;
    if (branchId) query.branchId = branchId;
    if (department) query['professionalInfo.department'] = department;
    if (status) query['professionalInfo.status'] = status;
    if (designation) query['professionalInfo.designation'] = designation;

    // Search by name, email, or employee ID
    if (search) {
      query.$or = [
        { 'personalInfo.firstName': new RegExp(search, 'i') },
        { 'personalInfo.lastName': new RegExp(search, 'i') },
        { 'personalInfo.email': new RegExp(search, 'i') },
        { employeeId: new RegExp(search, 'i') }
      ];
    }

    // Subject filter
    if (subject) {
      query.$or = [
        { 'expertise.primarySubjects.subjectId': subject },
        { 'expertise.secondarySubjects.subjectId': subject }
      ];
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Execute query with pagination
    const [teachers, total] = await Promise.all([
      Teacher.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit))
        .select('-payroll.bankDetails -payroll.taxDetails')
        .lean(),
      Teacher.countDocuments(query)
    ]);

    // Add virtual fields
    const teachersWithStats = await Promise.all(teachers.map(async (teacher) => {
      // Get current schedule stats
      const currentSchedule = await TeacherSchedule.findOne({
        teacherId: teacher.teacherId,
        isActive: true
      }).select('statistics').lean();

      return {
        ...teacher,
        fullName: `${teacher.personalInfo.firstName} ${teacher.personalInfo.lastName}`,
        workloadPercentage: teacher.workload ?
          (teacher.workload.currentPeriodsPerWeek / teacher.workload.maxPeriodsPerWeek) * 100 : 0,
        scheduleStats: currentSchedule?.statistics || null
      };
    }));

    res.json({
      success: true,
      data: teachersWithStats,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: total,
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Error fetching teachers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch teachers',
      error: error.message
    });
  }
});

// POST /api/teachers - Create new teacher
router.post('/', authenticate, authorize(['admin', 'super_admin']), async (req, res) => {
  try {
    const teacherData = req.body;

    // Generate teacher ID
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5);
    teacherData.teacherId = `TCH${timestamp}${random}`.toUpperCase();

    // Validate required fields
    const requiredFields = [
      'userId',
      'organizationId',
      'branchId',
      'employeeId',
      'personalInfo.firstName',
      'personalInfo.lastName',
      'personalInfo.email',
      'personalInfo.phone',
      'personalInfo.dateOfBirth',
      'personalInfo.gender',
      'professionalInfo.designation',
      'professionalInfo.department',
      'professionalInfo.joiningDate'
    ];

    const missingFields = [];
    for (let field of requiredFields) {
      const fieldParts = field.split('.');
      let value = teacherData;
      for (let part of fieldParts) {
        value = value?.[part];
      }
      if (!value) {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
        missingFields
      });
    }

    // Check for duplicate employee ID
    const existingTeacher = await Teacher.findOne({
      $or: [
        { employeeId: teacherData.employeeId },
        { 'personalInfo.email': teacherData.personalInfo.email }
      ]
    });

    if (existingTeacher) {
      return res.status(409).json({
        success: false,
        message: 'Teacher with this employee ID or email already exists'
      });
    }

    // Set default values
    teacherData.metadata = {
      createdBy: req.user?.userId || 'system',
      isDeleted: false
    };

    // Create teacher
    const teacher = new Teacher(teacherData);
    await teacher.save();

    // Create initial schedule
    const currentYear = new Date().getFullYear();
    const schedule = new TeacherSchedule({
      scheduleId: `SCH${teacher.teacherId}${Date.now()}`,
      teacherId: teacher.teacherId,
      organizationId: teacher.organizationId,
      branchId: teacher.branchId,
      academicYear: `${currentYear}-${currentYear + 1}`,
      term: 'full-year',
      classes: [],
      isActive: true
    });
    await schedule.save();

    res.status(201).json({
      success: true,
      message: 'Teacher created successfully',
      data: {
        teacher,
        scheduleId: schedule.scheduleId
      }
    });

  } catch (error) {
    console.error('Error creating teacher:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create teacher',
      error: error.message
    });
  }
});

// GET /api/teachers/:id - Get specific teacher details
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { includeSchedule, includeEvaluations, includeEvents } = req.query;

    // Find teacher by teacherId or _id
    const teacher = await Teacher.findOne({
      $or: [
        { teacherId: id },
        { _id: id }
      ],
      'metadata.isDeleted': false
    }).lean();

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Build response data
    const responseData = {
      ...teacher,
      fullName: `${teacher.personalInfo.firstName} ${teacher.personalInfo.lastName}`,
      workloadPercentage: teacher.workload ?
        (teacher.workload.currentPeriodsPerWeek / teacher.workload.maxPeriodsPerWeek) * 100 : 0
    };

    // Include additional data if requested
    if (includeSchedule === 'true') {
      const schedule = await TeacherSchedule.findOne({
        teacherId: teacher.teacherId,
        isActive: true
      }).lean();
      responseData.currentSchedule = schedule;
    }

    if (includeEvaluations === 'true') {
      const evaluations = await TeacherEvaluation.find({
        teacherId: teacher.teacherId
      })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('evaluationId evaluationType academicYear term overallRating status')
        .lean();
      responseData.recentEvaluations = evaluations;
    }

    if (includeEvents === 'true') {
      const events = await CalendarEvent.find({
        'participants.userId': teacher.userId,
        'timing.startDate': { $gte: new Date() },
        status: { $in: ['scheduled', 'tentative'] }
      })
        .sort({ 'timing.startDate': 1 })
        .limit(10)
        .select('eventId title eventType timing location status')
        .lean();
      responseData.upcomingEvents = events;
    }

    res.json({
      success: true,
      data: responseData
    });

  } catch (error) {
    console.error('Error fetching teacher:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch teacher details',
      error: error.message
    });
  }
});

// PUT /api/teachers/:id - Update teacher information
router.put('/:id', authenticate, authorize(['admin', 'super_admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Prevent updating sensitive fields directly
    delete updates.teacherId;
    delete updates._id;
    delete updates.createdAt;
    delete updates.updatedAt;

    // Find and update teacher
    const teacher = await Teacher.findOneAndUpdate(
      {
        $or: [
          { teacherId: id },
          { _id: id }
        ],
        'metadata.isDeleted': false
      },
      {
        ...updates,
        'metadata.updatedBy': req.user?.userId || 'system'
      },
      {
        new: true,
        runValidators: true
      }
    ).select('-payroll.bankDetails -payroll.taxDetails');

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    res.json({
      success: true,
      message: 'Teacher updated successfully',
      data: teacher
    });

  } catch (error) {
    console.error('Error updating teacher:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update teacher',
      error: error.message
    });
  }
});

// DELETE /api/teachers/:id - Soft delete teacher
router.delete('/:id', authenticate, authorize(['admin', 'super_admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { permanent = false } = req.query;

    if (permanent === 'true') {
      // Permanent deletion (only for super admin)
      if (req.user?.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'Only super admins can permanently delete teachers'
        });
      }

      const result = await Teacher.findOneAndDelete({
        $or: [
          { teacherId: id },
          { _id: id }
        ]
      });

      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Teacher not found'
        });
      }

      // Also delete related data
      await Promise.all([
        TeacherSchedule.deleteMany({ teacherId: result.teacherId }),
        TeacherEvaluation.deleteMany({ teacherId: result.teacherId })
      ]);

      return res.json({
        success: true,
        message: 'Teacher permanently deleted'
      });
    }

    // Soft delete
    const teacher = await Teacher.findOneAndUpdate(
      {
        $or: [
          { teacherId: id },
          { _id: id }
        ],
        'metadata.isDeleted': false
      },
      {
        'metadata.isDeleted': true,
        'metadata.deletedAt': new Date(),
        'metadata.deletedBy': req.user?.userId || 'system',
        'professionalInfo.status': 'inactive'
      },
      { new: true }
    );

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Deactivate current schedule
    await TeacherSchedule.updateMany(
      { teacherId: teacher.teacherId, isActive: true },
      { isActive: false }
    );

    res.json({
      success: true,
      message: 'Teacher deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting teacher:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete teacher',
      error: error.message
    });
  }
});

// POST /api/teachers/:id/schedule - Create teacher schedule
router.post('/:id/schedule', authenticate, authorize(['admin', 'super_admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const scheduleData = req.body;

    // Find teacher
    const teacher = await Teacher.findOne({
      $or: [
        { teacherId: id },
        { _id: id }
      ],
      'metadata.isDeleted': false
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Generate schedule ID
    scheduleData.scheduleId = `SCH${teacher.teacherId}${Date.now()}`;
    scheduleData.teacherId = teacher.teacherId;
    scheduleData.organizationId = teacher.organizationId;
    scheduleData.branchId = teacher.branchId;

    // Check for conflicts
    const schedule = new TeacherSchedule(scheduleData);

    // Check time conflicts for each class
    const conflicts = [];
    for (let newClass of scheduleData.classes || []) {
      const classConflicts = schedule.checkConflicts(newClass);
      conflicts.push(...classConflicts);
    }

    if (conflicts.length > 0) {
      schedule.conflicts = conflicts;
    }

    // Calculate statistics
    schedule.calculateStatistics();

    // Update teacher workload
    teacher.workload.currentPeriodsPerWeek = schedule.statistics.totalClassesPerWeek;
    await teacher.save();

    // Save schedule
    await schedule.save();

    res.status(201).json({
      success: true,
      message: 'Schedule created successfully',
      data: schedule,
      conflicts: conflicts.length > 0 ? conflicts : undefined
    });

  } catch (error) {
    console.error('Error creating schedule:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create schedule',
      error: error.message
    });
  }
});

// GET /api/teachers/:id/schedule - Get teacher schedule
router.get('/:id/schedule', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { academicYear, term, day, active = 'true' } = req.query;

    // Find teacher
    const teacher = await Teacher.findOne({
      $or: [
        { teacherId: id },
        { _id: id }
      ],
      'metadata.isDeleted': false
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Build query
    const query = { teacherId: teacher.teacherId };
    if (academicYear) query.academicYear = academicYear;
    if (term) query.term = term;
    if (active === 'true') query.isActive = true;

    // Get schedules
    const schedules = await TeacherSchedule.find(query)
      .sort({ createdAt: -1 })
      .lean();

    // If specific day requested, filter schedule for that day
    if (day && schedules.length > 0) {
      const daySchedule = schedules[0];
      const dayClasses = [];

      for (let cls of daySchedule.classes) {
        const timings = cls.timings.filter(t => t.dayOfWeek === day);
        if (timings.length > 0) {
          dayClasses.push({
            ...cls,
            timings
          });
        }
      }

      return res.json({
        success: true,
        data: {
          ...daySchedule,
          classes: dayClasses,
          dayView: true
        }
      });
    }

    res.json({
      success: true,
      data: schedules.length === 1 ? schedules[0] : schedules
    });

  } catch (error) {
    console.error('Error fetching schedule:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch schedule',
      error: error.message
    });
  }
});

// PUT /api/teachers/:id/schedule - Update schedule
router.put('/:id/schedule', authenticate, authorize(['admin', 'super_admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { scheduleId } = req.query;
    const updates = req.body;

    if (!scheduleId) {
      return res.status(400).json({
        success: false,
        message: 'Schedule ID is required'
      });
    }

    // Find and update schedule
    const schedule = await TeacherSchedule.findOneAndUpdate(
      { scheduleId, teacherId: id },
      {
        ...updates,
        lastModifiedBy: req.user?.userId || 'system'
      },
      { new: true, runValidators: true }
    );

    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Schedule not found'
      });
    }

    // Recalculate statistics
    schedule.calculateStatistics();
    await schedule.save();

    // Update teacher workload
    await Teacher.findOneAndUpdate(
      { teacherId: id },
      { 'workload.currentPeriodsPerWeek': schedule.statistics.totalClassesPerWeek }
    );

    res.json({
      success: true,
      message: 'Schedule updated successfully',
      data: schedule
    });

  } catch (error) {
    console.error('Error updating schedule:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update schedule',
      error: error.message
    });
  }
});

// GET /api/teachers/:id/availability - Check availability
router.get('/:id/availability', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { date, startTime, endTime } = req.query;

    // Find teacher
    const teacher = await Teacher.findOne({
      $or: [
        { teacherId: id },
        { _id: id }
      ],
      'metadata.isDeleted': false
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Check basic availability
    const checkDate = date ? new Date(date) : new Date();
    const isAvailable = teacher.isAvailable(checkDate, startTime, endTime);

    // Check for scheduled classes
    const schedule = await TeacherSchedule.findOne({
      teacherId: teacher.teacherId,
      isActive: true
    });

    let hasConflict = false;
    let conflictingClasses = [];

    if (schedule) {
      const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][checkDate.getDay()];

      for (let cls of schedule.classes) {
        if (!cls.isActive) continue;

        const dayTimings = cls.timings.filter(t => t.dayOfWeek === dayOfWeek);
        for (let timing of dayTimings) {
          // Check time overlap
          if ((startTime >= timing.startTime && startTime < timing.endTime) ||
              (endTime > timing.startTime && endTime <= timing.endTime)) {
            hasConflict = true;
            conflictingClasses.push({
              className: cls.className,
              subject: cls.subjectName,
              time: `${timing.startTime} - ${timing.endTime}`
            });
          }
        }
      }
    }

    // Check for calendar events
    const events = await CalendarEvent.find({
      'participants.userId': teacher.userId,
      'timing.startDate': { $lte: checkDate },
      'timing.endDate': { $gte: checkDate },
      status: { $in: ['scheduled', 'in-progress'] }
    }).select('title eventType timing').lean();

    res.json({
      success: true,
      data: {
        isAvailable: isAvailable && !hasConflict,
        teacher: {
          teacherId: teacher.teacherId,
          name: `${teacher.personalInfo.firstName} ${teacher.personalInfo.lastName}`,
          department: teacher.professionalInfo.department
        },
        availability: {
          basicAvailability: isAvailable,
          hasScheduleConflict: hasConflict,
          conflictingClasses,
          conflictingEvents: events
        },
        workload: {
          current: teacher.workload.currentPeriodsPerWeek,
          maximum: teacher.workload.maxPeriodsPerWeek,
          percentage: (teacher.workload.currentPeriodsPerWeek / teacher.workload.maxPeriodsPerWeek) * 100
        }
      }
    });

  } catch (error) {
    console.error('Error checking availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check availability',
      error: error.message
    });
  }
});

// GET /api/teachers/:id/performance - Get performance metrics
router.get('/:id/performance', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { academicYear, term, type } = req.query;

    // Find teacher
    const teacher = await Teacher.findOne({
      $or: [
        { teacherId: id },
        { _id: id }
      ],
      'metadata.isDeleted': false
    }).select('teacherId personalInfo performanceMetrics').lean();

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Build evaluation query
    const evalQuery = { teacherId: teacher.teacherId };
    if (academicYear) evalQuery.academicYear = academicYear;
    if (term) evalQuery.term = term;
    if (type) evalQuery.evaluationType = type;

    // Get evaluations
    const evaluations = await TeacherEvaluation.find(evalQuery)
      .sort({ createdAt: -1 })
      .lean();

    // Calculate performance trends
    const trends = {
      overallRating: [],
      studentFeedback: [],
      attendance: []
    };

    evaluations.forEach(eval => {
      if (eval.overallRating) {
        trends.overallRating.push({
          period: `${eval.academicYear} - ${eval.term}`,
          score: eval.overallRating.score,
          grade: eval.overallRating.grade
        });
      }
      if (eval.studentFeedback) {
        trends.studentFeedback.push({
          period: `${eval.academicYear} - ${eval.term}`,
          rating: eval.studentFeedback.averageRating,
          responses: eval.studentFeedback.totalResponses
        });
      }
      if (eval.attendance) {
        trends.attendance.push({
          period: `${eval.academicYear} - ${eval.term}`,
          percentage: (eval.attendance.daysPresent / eval.attendance.totalWorkingDays) * 100
        });
      }
    });

    // Get latest evaluation details
    const latestEvaluation = evaluations[0];

    res.json({
      success: true,
      data: {
        teacher: {
          teacherId: teacher.teacherId,
          name: `${teacher.personalInfo.firstName} ${teacher.personalInfo.lastName}`,
          currentMetrics: teacher.performanceMetrics
        },
        evaluations: {
          total: evaluations.length,
          latest: latestEvaluation ? {
            evaluationId: latestEvaluation.evaluationId,
            type: latestEvaluation.evaluationType,
            period: `${latestEvaluation.academicYear} - ${latestEvaluation.term}`,
            overallRating: latestEvaluation.overallRating,
            status: latestEvaluation.status,
            evaluator: latestEvaluation.evaluator.name,
            date: latestEvaluation.createdAt
          } : null
        },
        trends,
        strengths: latestEvaluation ?
          Object.entries(latestEvaluation.performanceMetrics || {})
            .filter(([_, metric]) => metric.score >= 8)
            .map(([category, metric]) => ({
              category,
              score: metric.score,
              strengths: metric.strengths
            })) : [],
        improvements: latestEvaluation ?
          Object.entries(latestEvaluation.performanceMetrics || {})
            .filter(([_, metric]) => metric.score < 6)
            .map(([category, metric]) => ({
              category,
              score: metric.score,
              improvements: metric.improvements
            })) : []
      }
    });

  } catch (error) {
    console.error('Error fetching performance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch performance metrics',
      error: error.message
    });
  }
});

// POST /api/teachers/:id/evaluation - Submit evaluation
router.post('/:id/evaluation', authenticate, authorize(['admin', 'super_admin', 'principal']), async (req, res) => {
  try {
    const { id } = req.params;
    const evaluationData = req.body;

    // Find teacher
    const teacher = await Teacher.findOne({
      $or: [
        { teacherId: id },
        { _id: id }
      ],
      'metadata.isDeleted': false
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Generate evaluation ID
    const timestamp = Date.now().toString(36);
    evaluationData.evaluationId = `EVAL${teacher.teacherId}${timestamp}`.toUpperCase();
    evaluationData.teacherId = teacher.teacherId;
    evaluationData.teacherName = `${teacher.personalInfo.firstName} ${teacher.personalInfo.lastName}`;
    evaluationData.organizationId = teacher.organizationId;
    evaluationData.branchId = teacher.branchId;

    // Set evaluator info
    evaluationData.evaluator = {
      userId: req.user?.userId || 'system',
      name: req.user?.name || evaluationData.evaluator?.name || 'System',
      role: req.user?.role || evaluationData.evaluator?.role,
      designation: evaluationData.evaluator?.designation,
      department: evaluationData.evaluator?.department
    };

    // Create evaluation
    const evaluation = new TeacherEvaluation(evaluationData);
    await evaluation.save();

    // Update teacher performance metrics
    if (evaluation.status === 'completed' || evaluation.status === 'approved') {
      teacher.performanceMetrics.overallRating = evaluation.overallRating.score / 20; // Convert to 0-5 scale
      teacher.performanceMetrics.lastEvaluationDate = new Date();

      if (evaluation.studentFeedback?.averageRating) {
        teacher.performanceMetrics.studentFeedbackRating = evaluation.studentFeedback.averageRating;
      }

      if (evaluation.attendance) {
        teacher.performanceMetrics.attendancePercentage =
          (evaluation.attendance.daysPresent / evaluation.attendance.totalWorkingDays) * 100;
      }

      await teacher.save();
    }

    res.status(201).json({
      success: true,
      message: 'Evaluation submitted successfully',
      data: evaluation
    });

  } catch (error) {
    console.error('Error creating evaluation:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit evaluation',
      error: error.message
    });
  }
});

// GET /api/teachers/:id/feedback - Get feedback history
router.get('/:id/feedback', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { source, limit = 10, page = 1 } = req.query;

    // Find teacher
    const teacher = await Teacher.findOne({
      $or: [
        { teacherId: id },
        { _id: id }
      ],
      'metadata.isDeleted': false
    });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Teacher not found'
      });
    }

    // Get evaluations with feedback
    const query = {
      teacherId: teacher.teacherId,
      status: { $in: ['completed', 'approved'] }
    };

    if (source === 'student') {
      query['studentFeedback.totalResponses'] = { $gt: 0 };
    } else if (source === 'peer') {
      query['peerReview.reviewers'] = { $exists: true, $ne: [] };
    }

    const skip = (page - 1) * limit;

    const [feedbacks, total] = await Promise.all([
      TeacherEvaluation.find(query)
        .select('evaluationId academicYear term evaluationType studentFeedback peerReview overallRating createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      TeacherEvaluation.countDocuments(query)
    ]);

    // Format feedback data
    const formattedFeedback = feedbacks.map(eval => ({
      evaluationId: eval.evaluationId,
      period: `${eval.academicYear} - ${eval.term}`,
      type: eval.evaluationType,
      date: eval.createdAt,
      overallRating: eval.overallRating,
      studentFeedback: eval.studentFeedback ? {
        averageRating: eval.studentFeedback.averageRating,
        totalResponses: eval.studentFeedback.totalResponses,
        positiveComments: eval.studentFeedback.positiveComments?.slice(0, 3),
        suggestions: eval.studentFeedback.suggestionsForImprovement?.slice(0, 3)
      } : null,
      peerReview: eval.peerReview ? {
        averageRating: eval.peerReview.averageRating,
        reviewerCount: eval.peerReview.reviewers?.length || 0,
        feedback: eval.peerReview.feedback?.slice(0, 2).map(f => ({
          reviewerName: f.reviewerName,
          rating: f.rating,
          strengths: f.strengths?.slice(0, 2),
          improvements: f.areasOfImprovement?.slice(0, 2)
        }))
      } : null
    }));

    res.json({
      success: true,
      data: {
        teacher: {
          teacherId: teacher.teacherId,
          name: `${teacher.personalInfo.firstName} ${teacher.personalInfo.lastName}`,
          currentRatings: {
            overall: teacher.performanceMetrics.overallRating,
            studentFeedback: teacher.performanceMetrics.studentFeedbackRating
          }
        },
        feedback: formattedFeedback,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / limit),
          count: total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    console.error('Error fetching feedback:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback history',
      error: error.message
    });
  }
});

// Bulk operations
router.post('/bulk', authenticate, authorize(['admin', 'super_admin']), async (req, res) => {
  try {
    const { operation, teacherIds, data } = req.body;

    if (!operation || !teacherIds || !Array.isArray(teacherIds)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid bulk operation request'
      });
    }

    let result;

    switch (operation) {
      case 'update-status':
        result = await Teacher.updateMany(
          { teacherId: { $in: teacherIds } },
          {
            'professionalInfo.status': data.status,
            'metadata.updatedBy': req.user?.userId || 'system'
          }
        );
        break;

      case 'update-department':
        result = await Teacher.updateMany(
          { teacherId: { $in: teacherIds } },
          {
            'professionalInfo.department': data.department,
            'metadata.updatedBy': req.user?.userId || 'system'
          }
        );
        break;

      case 'assign-training':
        // Add training to professional development
        result = await Teacher.updateMany(
          { teacherId: { $in: teacherIds } },
          {
            $push: {
              professionalDevelopment: data.training
            },
            'metadata.updatedBy': req.user?.userId || 'system'
          }
        );
        break;

      case 'delete':
        result = await Teacher.updateMany(
          { teacherId: { $in: teacherIds } },
          {
            'metadata.isDeleted': true,
            'metadata.deletedAt': new Date(),
            'metadata.deletedBy': req.user?.userId || 'system',
            'professionalInfo.status': 'inactive'
          }
        );
        break;

      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid operation type'
        });
    }

    res.json({
      success: true,
      message: `Bulk ${operation} completed successfully`,
      data: {
        affected: result.modifiedCount || result.deletedCount || 0,
        total: teacherIds.length
      }
    });

  } catch (error) {
    console.error('Error in bulk operation:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform bulk operation',
      error: error.message
    });
  }
});

module.exports = router;