const express = require('express');
const { query } = require('express-validator');
const dashboardController = require('../controllers/dashboardController');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');
const cache = require('../middleware/cache');

const router = express.Router();

// Apply authentication middleware to all dashboard routes
router.use(authMiddleware);

// Rate limiting for dashboard endpoints (less restrictive than other endpoints)
const dashboardRateLimiter = rateLimiter({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // 30 requests per minute
  message: 'Too many dashboard requests, please try again later'
});

// Cache middleware for dashboard data (5 minutes)
const dashboardCache = cache(300);

/**
 * @route   GET /api/dashboard/admin
 * @desc    Get admin dashboard data
 * @access  Private - Admin only
 */
router.get(
  '/admin',
  roleMiddleware(['super_admin', 'admin']),
  dashboardRateLimiter,
  dashboardCache,
  [
    query('branchId')
      .optional()
      .isString()
      .withMessage('Branch ID must be a string')
  ],
  dashboardController.getAdminDashboard
);

/**
 * @route   GET /api/dashboard/admin/stats
 * @desc    Get admin dashboard statistics
 * @access  Private - Admin only
 */
router.get(
  '/admin/stats',
  roleMiddleware(['super_admin', 'admin']),
  dashboardRateLimiter,
  async (req, res) => {
    try {
      // Return sample dashboard stats for admin
      const stats = {
        overview: {
          totalStudents: 1234,
          totalTeachers: 48,
          totalRevenue: 45320,
          averageAttendance: 94
        },
        revenue: {
          monthly: [
            { month: 'Jan', amount: 42000 },
            { month: 'Feb', amount: 38000 },
            { month: 'Mar', amount: 45000 },
            { month: 'Apr', amount: 51000 },
            { month: 'May', amount: 48000 },
            { month: 'Jun', amount: 45320 }
          ],
          growth: 8.5
        },
        enrollment: {
          monthly: [
            { month: 'Jan', students: 45 },
            { month: 'Feb', students: 38 },
            { month: 'Mar', students: 52 },
            { month: 'Apr', students: 41 },
            { month: 'May', students: 38 },
            { month: 'Jun', students: 35 }
          ],
          total: 1234,
          active: 1180,
          growth: 3.2
        },
        attendance: {
          averageRate: 94,
          trendData: [92, 95, 93, 96, 94, 95, 94]
        }
      };

      res.status(200).json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard statistics'
      });
    }
  }
);

/**
 * @route   GET /api/dashboard/admin/activities
 * @desc    Get recent activities for admin dashboard
 * @access  Private - Admin only
 */
router.get(
  '/admin/activities',
  roleMiddleware(['super_admin', 'admin']),
  dashboardRateLimiter,
  async (req, res) => {
    try {
      const activities = [
        {
          id: '1',
          type: 'enrollment',
          title: 'New Student Enrollment',
          description: 'John Smith enrolled in Grade 10A',
          timestamp: new Date(),
          icon: 'user_add',
          priority: 'medium'
        },
        {
          id: '2',
          type: 'payment',
          title: 'Fee Payment Received',
          description: '$2,500 payment received from Jane Doe',
          timestamp: new Date(Date.now() - 3600000),
          icon: 'payment',
          priority: 'low'
        },
        {
          id: '3',
          type: 'attendance',
          title: 'Attendance Alert',
          description: 'Grade 9B has low attendance today (75%)',
          timestamp: new Date(Date.now() - 7200000),
          icon: 'warning',
          priority: 'high'
        },
        {
          id: '4',
          type: 'teacher',
          title: 'New Teacher Added',
          description: 'Sarah Wilson added as Mathematics teacher',
          timestamp: new Date(Date.now() - 10800000),
          icon: 'person_add',
          priority: 'medium'
        },
        {
          id: '5',
          type: 'system',
          title: 'System Backup Complete',
          description: 'Daily backup completed successfully',
          timestamp: new Date(Date.now() - 86400000),
          icon: 'backup',
          priority: 'low'
        }
      ];

      res.status(200).json({
        success: true,
        data: activities
      });
    } catch (error) {
      console.error('Error fetching admin activities:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch activities'
      });
    }
  }
);

/**
 * @route   GET /api/dashboard/admin/events
 * @desc    Get upcoming events for admin dashboard
 * @access  Private - Admin only
 */
router.get(
  '/admin/events',
  roleMiddleware(['super_admin', 'admin']),
  dashboardRateLimiter,
  async (req, res) => {
    try {
      const events = [
        {
          id: '1',
          title: 'Parent-Teacher Meeting',
          description: 'Quarterly parent-teacher conferences',
          date: new Date(Date.now() + 86400000), // Tomorrow
          type: 'meeting',
          priority: 'high',
          attendees: 45,
          location: 'Main Hall'
        },
        {
          id: '2',
          title: 'Science Fair',
          description: 'Annual science project exhibition',
          date: new Date(Date.now() + 3 * 86400000), // 3 days from now
          type: 'event',
          priority: 'medium',
          attendees: 200,
          location: 'Gymnasium'
        },
        {
          id: '3',
          title: 'Staff Training',
          description: 'Professional development workshop',
          date: new Date(Date.now() + 7 * 86400000), // 1 week from now
          type: 'training',
          priority: 'medium',
          attendees: 25,
          location: 'Conference Room'
        },
        {
          id: '4',
          title: 'Sports Day',
          description: 'Annual sports competition',
          date: new Date(Date.now() + 14 * 86400000), // 2 weeks from now
          type: 'sports',
          priority: 'high',
          attendees: 500,
          location: 'Sports Ground'
        }
      ];

      res.status(200).json({
        success: true,
        data: events
      });
    } catch (error) {
      console.error('Error fetching admin events:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch events'
      });
    }
  }
);

/**
 * @route   GET /api/dashboard/teacher
 * @desc    Get teacher dashboard data
 * @access  Private - Teacher only
 */
router.get(
  '/teacher',
  roleMiddleware(['teacher']),
  dashboardRateLimiter,
  dashboardCache,
  dashboardController.getTeacherDashboard
);

/**
 * @route   GET /api/dashboard/student
 * @desc    Get student dashboard data
 * @access  Private - Student only
 */
router.get(
  '/student',
  roleMiddleware(['student']),
  dashboardRateLimiter,
  dashboardCache,
  dashboardController.getStudentDashboard
);

/**
 * @route   GET /api/dashboard/parent
 * @desc    Get parent dashboard data
 * @access  Private - Parent only
 */
router.get(
  '/parent',
  roleMiddleware(['parent']),
  dashboardRateLimiter,
  dashboardCache,
  dashboardController.getParentDashboard
);

/**
 * @route   GET /api/dashboard/stats/:metric
 * @desc    Get specific dashboard statistics
 * @access  Private - Based on user role
 * @params  metric: revenue, enrollment, attendance, performance, assignments, grades, fees
 */
router.get(
  '/stats/:metric',
  dashboardRateLimiter,
  [
    query('startDate')
      .optional()
      .isISO8601()
      .withMessage('Start date must be a valid date'),
    query('endDate')
      .optional()
      .isISO8601()
      .withMessage('End date must be a valid date'),
    query('groupBy')
      .optional()
      .isIn(['day', 'week', 'month', 'year'])
      .withMessage('Group by must be one of: day, week, month, year')
  ],
  dashboardController.getDashboardStats
);

/**
 * @route   GET /api/dashboard/realtime
 * @desc    Get real-time dashboard updates
 * @access  Private - Based on user role
 */
router.get(
  '/realtime',
  dashboardRateLimiter,
  dashboardController.getRealtimeUpdates
);

/**
 * @route   GET /api/dashboard/notifications
 * @desc    Get user notifications
 * @access  Private
 */
router.get(
  '/notifications',
  dashboardRateLimiter,
  [
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Limit must be between 1 and 50'),
    query('offset')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Offset must be a non-negative integer'),
    query('type')
      .optional()
      .isIn(['info', 'warning', 'error', 'success'])
      .withMessage('Invalid notification type')
  ],
  async (req, res) => {
    try {
      const { limit = 10, offset = 0, type } = req.query;

      // This would typically fetch from a notifications collection
      // For now, return role-based sample notifications
      let notifications = [];

      if (['super_admin', 'admin'].includes(req.user.role)) {
        notifications = [
          {
            id: '1',
            type: 'info',
            title: 'New Enrollments',
            message: '5 new student registrations pending approval',
            timestamp: new Date(),
            read: false,
            priority: 'medium'
          },
          {
            id: '2',
            type: 'warning',
            title: 'Fee Overdue',
            message: '15 students have overdue fee payments',
            timestamp: new Date(Date.now() - 3600000),
            read: false,
            priority: 'high'
          },
          {
            id: '3',
            type: 'success',
            title: 'Backup Complete',
            message: 'System backup completed successfully',
            timestamp: new Date(Date.now() - 7200000),
            read: true,
            priority: 'low'
          }
        ];
      } else if (req.user.role === 'teacher') {
        notifications = [
          {
            id: '1',
            type: 'info',
            title: 'New Submissions',
            message: '3 new assignment submissions to review',
            timestamp: new Date(),
            read: false,
            priority: 'medium'
          },
          {
            id: '2',
            type: 'info',
            title: 'Class Schedule',
            message: 'Tomorrow\'s class schedule has been updated',
            timestamp: new Date(Date.now() - 3600000),
            read: true,
            priority: 'low'
          }
        ];
      } else if (req.user.role === 'student') {
        notifications = [
          {
            id: '1',
            type: 'info',
            title: 'Assignment Due',
            message: 'Mathematics assignment due tomorrow',
            timestamp: new Date(),
            read: false,
            priority: 'high'
          },
          {
            id: '2',
            type: 'success',
            title: 'Grade Posted',
            message: 'Your Physics quiz grade has been posted',
            timestamp: new Date(Date.now() - 3600000),
            read: false,
            priority: 'medium'
          }
        ];
      } else if (req.user.role === 'parent') {
        notifications = [
          {
            id: '1',
            type: 'info',
            title: 'Attendance Update',
            message: 'Your child was marked present today',
            timestamp: new Date(),
            read: false,
            priority: 'low'
          },
          {
            id: '2',
            type: 'warning',
            title: 'Fee Reminder',
            message: 'Term fee payment due in 3 days',
            timestamp: new Date(Date.now() - 86400000),
            read: false,
            priority: 'high'
          }
        ];
      }

      // Filter by type if specified
      if (type) {
        notifications = notifications.filter(n => n.type === type);
      }

      // Apply pagination
      const paginatedNotifications = notifications.slice(
        parseInt(offset),
        parseInt(offset) + parseInt(limit)
      );

      res.status(200).json({
        success: true,
        data: {
          notifications: paginatedNotifications,
          total: notifications.length,
          unreadCount: notifications.filter(n => !n.read).length
        }
      });
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch notifications'
      });
    }
  }
);

/**
 * @route   GET /api/dashboard/quick-actions
 * @desc    Get quick action items based on user role
 * @access  Private
 */
router.get(
  '/quick-actions',
  dashboardRateLimiter,
  async (req, res) => {
    try {
      let quickActions = [];

      switch (req.user.role) {
        case 'super_admin':
        case 'admin':
          quickActions = [
            { id: 'add-student', title: 'Add Student', icon: 'person_add', link: '/students/new' },
            { id: 'add-teacher', title: 'Add Teacher', icon: 'person_add', link: '/teachers/new' },
            { id: 'mark-attendance', title: 'Mark Attendance', icon: 'fact_check', link: '/attendance' },
            { id: 'collect-fee', title: 'Collect Fee', icon: 'payment', link: '/fees/collect' },
            { id: 'view-reports', title: 'View Reports', icon: 'assessment', link: '/reports' },
            { id: 'send-notice', title: 'Send Notice', icon: 'campaign', link: '/notices/new' }
          ];
          break;

        case 'teacher':
          quickActions = [
            { id: 'mark-attendance', title: 'Mark Attendance', icon: 'fact_check', link: '/attendance' },
            { id: 'create-assignment', title: 'Create Assignment', icon: 'assignment', link: '/assignments/new' },
            { id: 'grade-submissions', title: 'Grade Submissions', icon: 'grading', link: '/grading' },
            { id: 'view-class', title: 'View Classes', icon: 'class', link: '/classes' },
            { id: 'student-progress', title: 'Student Progress', icon: 'trending_up', link: '/progress' },
            { id: 'send-message', title: 'Send Message', icon: 'message', link: '/messages' }
          ];
          break;

        case 'student':
          quickActions = [
            { id: 'view-assignments', title: 'View Assignments', icon: 'assignment', link: '/assignments' },
            { id: 'submit-work', title: 'Submit Work', icon: 'upload_file', link: '/submissions' },
            { id: 'view-grades', title: 'View Grades', icon: 'grade', link: '/grades' },
            { id: 'view-schedule', title: 'Class Schedule', icon: 'schedule', link: '/schedule' },
            { id: 'pay-fees', title: 'Pay Fees', icon: 'payment', link: '/fees' },
            { id: 'view-attendance', title: 'View Attendance', icon: 'calendar_today', link: '/attendance' }
          ];
          break;

        case 'parent':
          quickActions = [
            { id: 'view-progress', title: 'Child Progress', icon: 'trending_up', link: '/progress' },
            { id: 'pay-fees', title: 'Pay Fees', icon: 'payment', link: '/fees' },
            { id: 'view-attendance', title: 'View Attendance', icon: 'calendar_today', link: '/attendance' },
            { id: 'message-teacher', title: 'Message Teacher', icon: 'message', link: '/messages' },
            { id: 'view-report', title: 'Academic Report', icon: 'description', link: '/reports' },
            { id: 'view-events', title: 'School Events', icon: 'event', link: '/events' }
          ];
          break;
      }

      res.status(200).json({
        success: true,
        data: quickActions
      });
    } catch (error) {
      console.error('Error fetching quick actions:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch quick actions'
      });
    }
  }
);

/**
 * @route   GET /api/dashboard/summary
 * @desc    Get a summary dashboard based on user role
 * @access  Private
 */
router.get(
  '/summary',
  dashboardRateLimiter,
  dashboardCache,
  async (req, res) => {
    try {
      // Redirect to appropriate dashboard based on role
      const role = req.user.role;

      switch (role) {
        case 'super_admin':
        case 'admin':
          return dashboardController.getAdminDashboard(req, res);

        case 'teacher':
          return dashboardController.getTeacherDashboard(req, res);

        case 'student':
          return dashboardController.getStudentDashboard(req, res);

        case 'parent':
          return dashboardController.getParentDashboard(req, res);

        default:
          return res.status(403).json({
            success: false,
            message: 'Invalid user role for dashboard access'
          });
      }
    } catch (error) {
      console.error('Error fetching dashboard summary:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard summary'
      });
    }
  }
);

module.exports = router;