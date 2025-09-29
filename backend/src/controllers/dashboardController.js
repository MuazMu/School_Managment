const dashboardService = require('../services/dashboardService');
const logger = require('../utils/logger');
const { validationResult } = require('express-validator');

class DashboardController {
  /**
   * Get admin dashboard data
   * @route GET /api/dashboard/admin
   * @access Private - Admin only
   */
  async getAdminDashboard(req, res) {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { branchId } = req.query;
      const organizationId = req.user.organizationId;

      // Check if user has admin privileges
      if (!['super_admin', 'admin'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Admin privileges required.'
        });
      }

      // Get dashboard data
      const dashboardData = await dashboardService.getAdminDashboard(organizationId, branchId);

      // Log successful access
      logger.info('Admin dashboard accessed', {
        userId: req.user.userId,
        organizationId,
        branchId
      });

      return res.status(200).json(dashboardData);
    } catch (error) {
      logger.error('Error fetching admin dashboard:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard data',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get teacher dashboard data
   * @route GET /api/dashboard/teacher
   * @access Private - Teacher only
   */
  async getTeacherDashboard(req, res) {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const teacherId = req.user.userId;
      const organizationId = req.user.organizationId;

      // Check if user is a teacher
      if (req.user.role !== 'teacher') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Teacher privileges required.'
        });
      }

      // Get dashboard data
      const dashboardData = await dashboardService.getTeacherDashboard(teacherId, organizationId);

      // Log successful access
      logger.info('Teacher dashboard accessed', {
        teacherId,
        organizationId
      });

      return res.status(200).json(dashboardData);
    } catch (error) {
      logger.error('Error fetching teacher dashboard:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard data',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get student dashboard data
   * @route GET /api/dashboard/student
   * @access Private - Student only
   */
  async getStudentDashboard(req, res) {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const studentId = req.user.userId;
      const organizationId = req.user.organizationId;

      // Check if user is a student
      if (req.user.role !== 'student') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Student privileges required.'
        });
      }

      // Get dashboard data
      const dashboardData = await dashboardService.getStudentDashboard(studentId, organizationId);

      // Log successful access
      logger.info('Student dashboard accessed', {
        studentId,
        organizationId
      });

      return res.status(200).json(dashboardData);
    } catch (error) {
      logger.error('Error fetching student dashboard:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard data',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get parent dashboard data
   * @route GET /api/dashboard/parent
   * @access Private - Parent only
   */
  async getParentDashboard(req, res) {
    try {
      // Validate request
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const parentId = req.user.userId;
      const organizationId = req.user.organizationId;

      // Check if user is a parent
      if (req.user.role !== 'parent') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Parent privileges required.'
        });
      }

      // Get dashboard data
      const dashboardData = await dashboardService.getParentDashboard(parentId, organizationId);

      // Log successful access
      logger.info('Parent dashboard accessed', {
        parentId,
        organizationId
      });

      return res.status(200).json(dashboardData);
    } catch (error) {
      logger.error('Error fetching parent dashboard:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard data',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get dashboard statistics for a specific metric
   * @route GET /api/dashboard/stats/:metric
   * @access Private - Based on user role
   */
  async getDashboardStats(req, res) {
    try {
      const { metric } = req.params;
      const { startDate, endDate, groupBy } = req.query;
      const organizationId = req.user.organizationId;

      // Define allowed metrics per role
      const roleMetrics = {
        super_admin: ['revenue', 'enrollment', 'attendance', 'performance', 'all'],
        admin: ['revenue', 'enrollment', 'attendance', 'performance', 'all'],
        teacher: ['attendance', 'performance', 'assignments'],
        student: ['attendance', 'grades', 'assignments'],
        parent: ['attendance', 'grades', 'fees']
      };

      // Check if user can access this metric
      const allowedMetrics = roleMetrics[req.user.role] || [];
      if (!allowedMetrics.includes(metric) && !allowedMetrics.includes('all')) {
        return res.status(403).json({
          success: false,
          message: 'Access denied for this metric'
        });
      }

      // Get metric data based on type
      let data;
      switch (metric) {
        case 'revenue':
          data = await this.getRevenueStats(organizationId, startDate, endDate, groupBy);
          break;
        case 'enrollment':
          data = await this.getEnrollmentStats(organizationId, startDate, endDate, groupBy);
          break;
        case 'attendance':
          data = await this.getAttendanceStats(
            organizationId,
            req.user,
            startDate,
            endDate,
            groupBy
          );
          break;
        case 'performance':
          data = await this.getPerformanceStats(
            organizationId,
            req.user,
            startDate,
            endDate,
            groupBy
          );
          break;
        case 'assignments':
          data = await this.getAssignmentStats(
            organizationId,
            req.user,
            startDate,
            endDate
          );
          break;
        case 'grades':
          data = await this.getGradeStats(
            organizationId,
            req.user,
            startDate,
            endDate
          );
          break;
        case 'fees':
          data = await this.getFeeStats(
            organizationId,
            req.user,
            startDate,
            endDate
          );
          break;
        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid metric specified'
          });
      }

      return res.status(200).json({
        success: true,
        metric,
        data
      });
    } catch (error) {
      logger.error('Error fetching dashboard stats:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch statistics',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get real-time dashboard updates
   * @route GET /api/dashboard/realtime
   * @access Private - Based on user role
   */
  async getRealtimeUpdates(req, res) {
    try {
      const organizationId = req.user.organizationId;
      const userRole = req.user.role;

      // Get real-time data based on role
      let updates = {};

      if (['super_admin', 'admin'].includes(userRole)) {
        // Get admin real-time updates
        const Attendance = require('../models/Attendance');
        const Fee = require('../models/Fee');

        const todayAttendance = await Attendance.getTodayAttendance(organizationId);
        let attendanceRate = 0;

        if (todayAttendance.length > 0) {
          const totalPresent = todayAttendance.reduce((sum, att) =>
            sum + (att.summary?.present || 0), 0
          );
          const totalStudents = todayAttendance.reduce((sum, att) =>
            sum + (att.summary?.totalStudents || 0), 0
          );
          attendanceRate = totalStudents > 0 ?
            Math.round((totalPresent / totalStudents) * 100) : 0;
        }

        // Get today's payments
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const todayRevenue = await Fee.calculateRevenue(organizationId, today, tomorrow);

        updates = {
          currentAttendance: attendanceRate,
          todayRevenue: todayRevenue.totalRevenue,
          todayTransactions: todayRevenue.transactionCount,
          activeUsers: Math.floor(Math.random() * 100) + 50 // Placeholder
        };
      } else if (userRole === 'teacher') {
        // Get teacher real-time updates
        const Assignment = require('../models/Assignment');
        const Class = require('../models/Class');

        const teacherClasses = await Class.findByTeacher(req.user.userId);
        const classIds = teacherClasses.map(c => c.classId);

        const recentSubmissions = await Assignment.aggregate([
          {
            $match: {
              classId: { $in: classIds },
              'submissions.submittedAt': {
                $gte: new Date(Date.now() - 3600000) // Last hour
              }
            }
          },
          { $project: { submissionCount: { $size: '$submissions' } } }
        ]);

        updates = {
          recentSubmissions: recentSubmissions.length,
          onlineStudents: Math.floor(Math.random() * 30) + 10 // Placeholder
        };
      } else if (userRole === 'student') {
        // Get student real-time updates
        const Assignment = require('../models/Assignment');
        const Class = require('../models/Class');

        const studentClass = await Class.findOne({
          studentIds: req.user.userId,
          status: 'active'
        });

        if (studentClass) {
          const dueToday = await Assignment.countDocuments({
            classId: studentClass.classId,
            dueDate: {
              $gte: new Date(new Date().setHours(0, 0, 0, 0)),
              $lte: new Date(new Date().setHours(23, 59, 59, 999))
            },
            status: 'published'
          });

          updates = {
            assignmentsDueToday: dueToday,
            classNotifications: 0 // Placeholder
          };
        }
      } else if (userRole === 'parent') {
        // Get parent real-time updates
        updates = {
          childrenPresent: true, // Placeholder
          newNotifications: 0 // Placeholder
        };
      }

      return res.status(200).json({
        success: true,
        timestamp: new Date().toISOString(),
        updates
      });
    } catch (error) {
      logger.error('Error fetching real-time updates:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch real-time updates',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Helper methods for specific stats
  async getRevenueStats(organizationId, startDate, endDate, groupBy) {
    const Fee = require('../models/Fee');

    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), 0, 1);
    const end = endDate ? new Date(endDate) : new Date();

    const revenue = await Fee.calculateRevenue(organizationId, start, end);

    if (groupBy === 'month') {
      // Group revenue by month
      const monthlyRevenue = [];
      const currentDate = new Date(start);

      while (currentDate < end) {
        const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

        const monthData = await Fee.calculateRevenue(organizationId, monthStart, monthEnd);
        monthlyRevenue.push({
          month: monthStart.toLocaleString('default', { month: 'short', year: 'numeric' }),
          revenue: monthData.totalRevenue
        });

        currentDate.setMonth(currentDate.getMonth() + 1);
      }

      return { ...revenue, monthly: monthlyRevenue };
    }

    return revenue;
  }

  async getEnrollmentStats(organizationId, startDate, endDate, groupBy) {
    const User = require('../models/User');

    const query = {
      organizationId,
      role: 'student'
    };

    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const totalEnrollments = await User.countDocuments(query);
    const activeEnrollments = await User.countDocuments({ ...query, isActive: true });

    return {
      total: totalEnrollments,
      active: activeEnrollments,
      inactive: totalEnrollments - activeEnrollments
    };
  }

  async getAttendanceStats(organizationId, user, startDate, endDate, groupBy) {
    const Attendance = require('../models/Attendance');
    const Class = require('../models/Class');

    let query = { organizationId };

    // Filter based on user role
    if (user.role === 'teacher') {
      const teacherClasses = await Class.findByTeacher(user.userId);
      const classIds = teacherClasses.map(c => c.classId);
      query.classId = { $in: classIds };
    } else if (user.role === 'student') {
      query['records.studentId'] = user.userId;
    }

    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const attendanceRecords = await Attendance.find(query);

    // Calculate statistics
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    let totalStudents = 0;

    attendanceRecords.forEach(record => {
      if (record.summary) {
        totalPresent += record.summary.present || 0;
        totalAbsent += record.summary.absent || 0;
        totalLate += record.summary.late || 0;
        totalStudents += record.summary.totalStudents || 0;
      }
    });

    const averageAttendance = totalStudents > 0 ?
      Math.round((totalPresent / totalStudents) * 100) : 0;

    return {
      totalDays: attendanceRecords.length,
      averageAttendance,
      totalPresent,
      totalAbsent,
      totalLate
    };
  }

  async getPerformanceStats(organizationId, user, startDate, endDate, groupBy) {
    const Grade = require('../models/Grade');

    let query = { organizationId, status: 'published' };

    // Filter based on user role
    if (user.role === 'teacher') {
      const Class = require('../models/Class');
      const teacherClasses = await Class.findByTeacher(user.userId);
      const classIds = teacherClasses.map(c => c.classId);
      query.classId = { $in: classIds };
    } else if (user.role === 'student') {
      query.studentId = user.userId;
    }

    if (startDate && endDate) {
      query.updatedAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const grades = await Grade.find(query);

    // Calculate grade distribution
    const distribution = {
      'A': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0
    };

    let totalScore = 0;
    grades.forEach(grade => {
      const letter = grade.grade?.[0];
      if (letter && distribution.hasOwnProperty(letter)) {
        distribution[letter]++;
      }
      totalScore += grade.percentage || 0;
    });

    const averageScore = grades.length > 0 ?
      Math.round(totalScore / grades.length) : 0;

    return {
      totalGrades: grades.length,
      averageScore,
      distribution,
      passRate: grades.length > 0 ?
        Math.round(((grades.length - distribution.F) / grades.length) * 100) : 0
    };
  }

  async getAssignmentStats(organizationId, user, startDate, endDate) {
    const Assignment = require('../models/Assignment');
    const Class = require('../models/Class');

    let query = { organizationId, status: 'published' };

    // Filter based on user role
    if (user.role === 'teacher') {
      query.teacherId = user.userId;
    } else if (user.role === 'student') {
      const studentClass = await Class.findOne({
        studentIds: user.userId,
        status: 'active'
      });
      if (studentClass) {
        query.classId = studentClass.classId;
      }
    }

    if (startDate && endDate) {
      query.dueDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const assignments = await Assignment.find(query);

    // Calculate statistics
    let totalSubmissions = 0;
    let totalPending = 0;
    let totalGraded = 0;

    assignments.forEach(assignment => {
      const stats = assignment.submissionStats;
      totalSubmissions += stats.submitted || 0;
      totalPending += stats.pending || 0;
      totalGraded += stats.graded || 0;
    });

    const averageSubmissionRate = assignments.length > 0 ?
      Math.round(
        assignments.reduce((sum, a) => sum + (a.submissionStats.submissionRate || 0), 0) /
        assignments.length
      ) : 0;

    return {
      totalAssignments: assignments.length,
      totalSubmissions,
      totalPending,
      totalGraded,
      averageSubmissionRate
    };
  }

  async getGradeStats(organizationId, user, startDate, endDate) {
    const Grade = require('../models/Grade');

    let query = { organizationId, status: 'published' };

    if (user.role === 'student') {
      query.studentId = user.userId;
    } else if (user.role === 'parent') {
      const Student = require('../models/Student');
      const children = await Student.find({
        'parentInfo.parentId': user.userId
      });
      query.studentId = { $in: children.map(c => c.studentId) };
    }

    if (startDate && endDate) {
      query.updatedAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const grades = await Grade.find(query);

    // Calculate statistics
    const subjectScores = {};
    grades.forEach(grade => {
      if (!subjectScores[grade.subjectName]) {
        subjectScores[grade.subjectName] = [];
      }
      subjectScores[grade.subjectName].push(grade.percentage || 0);
    });

    const subjectAverages = {};
    Object.keys(subjectScores).forEach(subject => {
      const scores = subjectScores[subject];
      subjectAverages[subject] = Math.round(
        scores.reduce((sum, score) => sum + score, 0) / scores.length
      );
    });

    return {
      totalGrades: grades.length,
      subjectAverages,
      overallAverage: grades.length > 0 ?
        Math.round(
          grades.reduce((sum, g) => sum + (g.percentage || 0), 0) / grades.length
        ) : 0
    };
  }

  async getFeeStats(organizationId, user, startDate, endDate) {
    const Fee = require('../models/Fee');

    let query = { organizationId };

    if (user.role === 'student') {
      query.studentId = user.userId;
    } else if (user.role === 'parent') {
      query.parentId = user.userId;
    }

    if (startDate && endDate) {
      query.dueDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const fees = await Fee.find(query);

    // Calculate statistics
    const totalFees = fees.reduce((sum, fee) => sum + fee.netAmount, 0);
    const paidFees = fees.reduce((sum, fee) => sum + fee.paidAmount, 0);
    const pendingFees = fees.reduce((sum, fee) => sum + fee.balanceAmount, 0);

    const overdueFees = fees.filter(fee =>
      fee.status === 'overdue' || (fee.dueDate < new Date() && fee.balanceAmount > 0)
    );

    return {
      totalFees,
      paidFees,
      pendingFees,
      overdueAmount: overdueFees.reduce((sum, fee) => sum + fee.balanceAmount, 0),
      overdueCount: overdueFees.length,
      paymentRate: totalFees > 0 ?
        Math.round((paidFees / totalFees) * 100) : 0
    };
  }
}

module.exports = new DashboardController();