const User = require('../models/User');
const Organization = require('../models/Organization');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Assignment = require('../models/Assignment');
const Grade = require('../models/Grade');
const Fee = require('../models/Fee');
const Attendance = require('../models/Attendance');
const logger = require('../utils/logger');

class DashboardService {
  /**
   * Get admin dashboard metrics
   */
  async getAdminDashboard(organizationId, branchId = null) {
    try {
      const today = new Date();
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const startOfYear = new Date(today.getFullYear(), 0, 1);
      const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);

      // Build base query
      const baseQuery = { organizationId };
      if (branchId) {
        baseQuery.branchId = branchId;
      }

      // Get user statistics
      const [totalStudents, totalTeachers, totalParents, totalStaff] = await Promise.all([
        User.countDocuments({ ...baseQuery, role: 'student', isActive: true }),
        User.countDocuments({ ...baseQuery, role: 'teacher', isActive: true }),
        User.countDocuments({ ...baseQuery, role: 'parent', isActive: true }),
        User.countDocuments({ ...baseQuery, role: 'staff', isActive: true })
      ]);

      // Get new registrations this month
      const newStudentsThisMonth = await User.countDocuments({
        ...baseQuery,
        role: 'student',
        createdAt: { $gte: startOfMonth }
      });

      // Get active classes
      const activeClasses = await Class.countDocuments({
        ...baseQuery,
        status: 'active'
      });

      // Get today's attendance
      const todayAttendance = await Attendance.getTodayAttendance(organizationId);
      let attendanceRate = 0;
      if (todayAttendance.length > 0) {
        const totalPresent = todayAttendance.reduce((sum, att) =>
          sum + (att.summary?.present || 0), 0
        );
        const totalStudentsMarked = todayAttendance.reduce((sum, att) =>
          sum + (att.summary?.totalStudents || 0), 0
        );
        attendanceRate = totalStudentsMarked > 0 ?
          Math.round((totalPresent / totalStudentsMarked) * 100) : 0;
      }

      // Get revenue data
      const currentMonthRevenue = await Fee.calculateRevenue(
        organizationId,
        startOfMonth,
        today
      );

      const lastMonthRevenue = await Fee.calculateRevenue(
        organizationId,
        lastMonth,
        lastMonthEnd
      );

      const yearRevenue = await Fee.calculateRevenue(
        organizationId,
        startOfYear,
        today
      );

      // Get pending fees
      const pendingFees = await Fee.find({
        organizationId,
        status: { $in: ['pending', 'partial'] }
      });

      const totalPendingAmount = pendingFees.reduce((sum, fee) =>
        sum + fee.balanceAmount, 0
      );

      // Get overdue fees
      const overdueFees = await Fee.getOverdueFees(organizationId);
      const overdueAmount = overdueFees.reduce((sum, fee) =>
        sum + fee.balanceAmount, 0
      );

      // Get upcoming assignments
      const upcomingAssignments = await Assignment.getUpcoming(organizationId, 7);

      // Get class capacity utilization
      const classes = await Class.find(baseQuery);
      const averageUtilization = classes.length > 0 ?
        Math.round(
          classes.reduce((sum, cls) => sum + (cls.utilizationRate || 0), 0) /
          classes.length
        ) : 0;

      // Calculate growth percentages
      const studentGrowth = await this.calculateGrowthRate(
        User,
        { ...baseQuery, role: 'student' },
        startOfMonth,
        lastMonth,
        lastMonthEnd
      );

      const revenueGrowth = lastMonthRevenue.totalRevenue > 0 ?
        Math.round(
          ((currentMonthRevenue.totalRevenue - lastMonthRevenue.totalRevenue) /
            lastMonthRevenue.totalRevenue) * 100
        ) : 0;

      // Get recent activities
      const recentActivities = await this.getRecentActivities(organizationId, 10);

      // Get quick stats
      const quickStats = {
        newAdmissions: {
          value: newStudentsThisMonth,
          label: 'New Admissions',
          change: studentGrowth,
          trend: studentGrowth >= 0 ? 'up' : 'down'
        },
        attendanceToday: {
          value: `${attendanceRate}%`,
          label: "Today's Attendance",
          change: 0,
          trend: 'stable'
        },
        pendingFees: {
          value: totalPendingAmount,
          label: 'Pending Fees',
          change: 0,
          trend: 'stable'
        },
        monthlyRevenue: {
          value: currentMonthRevenue.totalRevenue,
          label: 'Monthly Revenue',
          change: revenueGrowth,
          trend: revenueGrowth >= 0 ? 'up' : 'down'
        }
      };

      // Get charts data
      const chartsData = {
        enrollmentTrends: await this.getEnrollmentTrends(organizationId, 6),
        revenueChart: await this.getRevenueChart(organizationId, 6),
        attendanceChart: await this.getAttendanceChart(organizationId, 30),
        feeCollection: {
          collected: yearRevenue.totalRevenue,
          pending: totalPendingAmount,
          overdue: overdueAmount
        }
      };

      return {
        success: true,
        data: {
          overview: {
            totalStudents,
            totalTeachers,
            totalParents,
            totalStaff,
            activeClasses,
            averageAttendance: attendanceRate,
            classUtilization: averageUtilization
          },
          quickStats,
          revenue: {
            monthly: currentMonthRevenue.totalRevenue,
            yearly: yearRevenue.totalRevenue,
            pending: totalPendingAmount,
            overdue: overdueAmount,
            monthlyGrowth: revenueGrowth,
            byType: currentMonthRevenue.revenueByType,
            byMethod: currentMonthRevenue.revenueByMethod
          },
          charts: chartsData,
          recentActivities,
          upcomingEvents: await this.getUpcomingEvents(organizationId, 5),
          notifications: await this.getAdminNotifications(organizationId, 5)
        }
      };
    } catch (error) {
      logger.error('Error fetching admin dashboard:', error);
      throw error;
    }
  }

  /**
   * Get teacher dashboard metrics
   */
  async getTeacherDashboard(teacherId, organizationId) {
    try {
      const today = new Date();

      // Get teacher's classes
      const teacherClasses = await Class.findByTeacher(teacherId);
      const classIds = teacherClasses.map(cls => cls.classId);

      // Get total students across all classes
      const totalStudents = teacherClasses.reduce((sum, cls) =>
        sum + (cls.currentStrength || 0), 0
      );

      // Get today's attendance for teacher's classes
      const todayAttendance = await Attendance.find({
        classId: { $in: classIds },
        date: {
          $gte: new Date(today.setHours(0, 0, 0, 0)),
          $lt: new Date(today.setHours(23, 59, 59, 999))
        }
      });

      let averageAttendance = 0;
      if (todayAttendance.length > 0) {
        const totalPercentage = todayAttendance.reduce((sum, att) =>
          sum + (att.summary?.attendancePercentage || 0), 0
        );
        averageAttendance = Math.round(totalPercentage / todayAttendance.length);
      }

      // Get assignments
      const assignments = await Assignment.findByTeacher(teacherId, { status: 'published' });
      const pendingGrading = assignments.filter(assignment => {
        const stats = assignment.submissionStats;
        return stats.submitted > stats.graded;
      });

      // Get upcoming assignments
      const upcomingAssignments = await Assignment.find({
        teacherId,
        dueDate: {
          $gte: today,
          $lte: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
        },
        status: 'published'
      }).sort({ dueDate: 1 }).limit(5);

      // Get recent submissions
      const recentSubmissions = await Assignment.aggregate([
        {
          $match: {
            teacherId,
            status: 'published'
          }
        },
        { $unwind: '$submissions' },
        {
          $match: {
            'submissions.submittedAt': {
              $gte: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
            }
          }
        },
        {
          $project: {
            title: 1,
            type: 1,
            studentId: '$submissions.studentId',
            submittedAt: '$submissions.submittedAt',
            status: '$submissions.status'
          }
        },
        { $sort: { submittedAt: -1 } },
        { $limit: 10 }
      ]);

      // Calculate class performance
      const classPerformance = await Promise.all(
        teacherClasses.map(async (cls) => {
          const grades = await Grade.find({
            classId: cls.classId,
            status: 'published'
          });

          const avgScore = grades.length > 0 ?
            grades.reduce((sum, grade) => sum + (grade.percentage || 0), 0) / grades.length : 0;

          const attendanceTrend = await Attendance.getClassAttendanceTrends(cls.classId, 7);

          return {
            classId: cls.classId,
            className: cls.className,
            section: cls.section,
            students: cls.currentStrength,
            averageGrade: Math.round(avgScore),
            attendanceRate: attendanceTrend.length > 0 ?
              Math.round(
                attendanceTrend.reduce((sum, att) => sum + att.attendancePercentage, 0) /
                attendanceTrend.length
              ) : 0
          };
        })
      );

      // Get schedule for today
      const dayOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][today.getDay()];
      const todaySchedule = teacherClasses.flatMap(cls => {
        const daySchedule = cls.schedule?.find(s => s.day === dayOfWeek);
        if (!daySchedule) return [];

        return daySchedule.periods.filter(period => period.teacherId === teacherId)
          .map(period => ({
            classId: cls.classId,
            className: cls.className,
            section: cls.section,
            startTime: period.startTime,
            endTime: period.endTime,
            subject: cls.subjects?.find(s => s.subjectId === period.subjectId)?.subjectName
          }));
      }).sort((a, b) => a.startTime.localeCompare(b.startTime));

      // Quick stats
      const quickStats = {
        totalClasses: {
          value: teacherClasses.length,
          label: 'Total Classes',
          icon: 'class'
        },
        totalStudents: {
          value: totalStudents,
          label: 'Total Students',
          icon: 'students'
        },
        pendingTasks: {
          value: pendingGrading.length,
          label: 'Pending Grading',
          icon: 'grading'
        },
        attendanceRate: {
          value: `${averageAttendance}%`,
          label: "Today's Attendance",
          icon: 'attendance'
        }
      };

      return {
        success: true,
        data: {
          overview: {
            totalClasses: teacherClasses.length,
            totalStudents,
            activeAssignments: assignments.length,
            pendingGrading: pendingGrading.length,
            averageAttendance
          },
          quickStats,
          classes: classPerformance,
          todaySchedule,
          upcomingAssignments: upcomingAssignments.map(a => ({
            id: a._id,
            title: a.title,
            type: a.type,
            dueDate: a.dueDate,
            className: teacherClasses.find(c => c.classId === a.classId)?.className,
            submissions: a.submissionStats
          })),
          recentSubmissions,
          notifications: await this.getTeacherNotifications(teacherId, 5),
          performanceCharts: {
            attendanceTrend: await this.getTeacherAttendanceChart(classIds, 30),
            gradeDistribution: await this.getGradeDistribution(classIds),
            assignmentCompletion: await this.getAssignmentCompletionRate(teacherId, 30)
          }
        }
      };
    } catch (error) {
      logger.error('Error fetching teacher dashboard:', error);
      throw error;
    }
  }

  /**
   * Get student dashboard metrics
   */
  async getStudentDashboard(studentId, organizationId) {
    try {
      const today = new Date();
      const currentYear = today.getFullYear();
      const currentTerm = this.getCurrentTerm();

      // Get student details
      const student = await Student.findOne({ studentId });
      if (!student) {
        throw new Error('Student not found');
      }

      // Get student's class
      const studentClass = await Class.findOne({
        studentIds: studentId,
        status: 'active'
      });

      // Get attendance summary
      const attendanceSummary = await Attendance.getStudentAttendanceSummary(
        studentId,
        studentClass?.classId,
        new Date(currentYear, 0, 1),
        today
      );

      // Get grades
      const grades = await Grade.findByStudent(studentId, {
        academicYear: currentYear.toString(),
        term: currentTerm
      });

      // Calculate GPA
      const currentGPA = await Grade.calculateGPA(studentId, currentYear.toString(), currentTerm);

      // Get assignments
      const assignments = studentClass ?
        await Assignment.findByStudent(studentId, [studentClass.classId], {
          status: 'published'
        }) : [];

      // Separate assignments by status
      const upcomingAssignments = assignments.filter(a =>
        a.dueDate > today && !a.getStudentSubmission(studentId)?.submittedAt
      ).slice(0, 5);

      const pendingAssignments = assignments.filter(a => {
        const submission = a.getStudentSubmission(studentId);
        return !submission || submission.status === 'pending';
      });

      const completedAssignments = assignments.filter(a => {
        const submission = a.getStudentSubmission(studentId);
        return submission && (submission.status === 'submitted' || submission.status === 'graded');
      });

      // Get recent grades
      const recentGrades = await Grade.find({
        studentId,
        status: 'published',
        updatedAt: { $gte: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000) }
      }).sort({ updatedAt: -1 }).limit(5);

      // Get fee status
      const fees = await Fee.findByStudent(studentId, {
        academicYear: currentYear.toString()
      });

      const totalFees = fees.reduce((sum, fee) => sum + fee.netAmount, 0);
      const paidFees = fees.reduce((sum, fee) => sum + fee.paidAmount, 0);
      const pendingFees = fees.reduce((sum, fee) => sum + fee.balanceAmount, 0);

      // Calculate subject performance
      const subjectPerformance = grades.map(grade => ({
        subject: grade.subjectName,
        score: grade.percentage,
        grade: grade.grade,
        trend: this.calculateTrend(grade.assessments)
      }));

      // Get today's schedule
      const dayOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][today.getDay()];
      const todaySchedule = studentClass?.schedule?.find(s => s.day === dayOfWeek)?.periods.map(period => ({
        time: `${period.startTime} - ${period.endTime}`,
        subject: studentClass.subjects?.find(s => s.subjectId === period.subjectId)?.subjectName,
        teacher: period.teacherId
      })) || [];

      // Quick stats
      const quickStats = {
        attendance: {
          value: `${attendanceSummary.percentage}%`,
          label: 'Attendance Rate',
          icon: 'calendar',
          color: attendanceSummary.percentage >= 75 ? 'success' : 'warning'
        },
        gpa: {
          value: currentGPA || 'N/A',
          label: 'Current GPA',
          icon: 'grade',
          color: 'primary'
        },
        assignments: {
          value: pendingAssignments.length,
          label: 'Pending Assignments',
          icon: 'assignment',
          color: pendingAssignments.length > 0 ? 'warning' : 'success'
        },
        fees: {
          value: pendingFees > 0 ? `$${pendingFees}` : 'Paid',
          label: 'Fee Status',
          icon: 'payment',
          color: pendingFees > 0 ? 'error' : 'success'
        }
      };

      return {
        success: true,
        data: {
          studentInfo: {
            name: student.personalInfo?.fullName || `${student.personalInfo?.firstName} ${student.personalInfo?.lastName}`,
            studentId: student.studentId,
            class: studentClass ? `${studentClass.className} ${studentClass.section || ''}` : 'Not Assigned',
            rollNumber: student.rollNumber
          },
          quickStats,
          attendance: {
            summary: attendanceSummary,
            trend: await this.getStudentAttendanceTrend(studentId, 30)
          },
          academics: {
            currentGPA,
            subjects: subjectPerformance,
            recentGrades: recentGrades.map(g => ({
              subject: g.subjectName,
              grade: g.grade,
              percentage: g.percentage,
              date: g.updatedAt
            }))
          },
          assignments: {
            upcoming: upcomingAssignments.map(a => ({
              id: a._id,
              title: a.title,
              type: a.type,
              subject: a.subjectId,
              dueDate: a.dueDate,
              totalMarks: a.totalMarks
            })),
            pending: pendingAssignments.length,
            completed: completedAssignments.length,
            total: assignments.length
          },
          fees: {
            total: totalFees,
            paid: paidFees,
            pending: pendingFees,
            nextDueDate: fees.find(f => f.status === 'pending')?.dueDate
          },
          schedule: {
            today: todaySchedule,
            className: studentClass?.className,
            section: studentClass?.section
          },
          notifications: await this.getStudentNotifications(studentId, 5),
          charts: {
            gradesTrend: await this.getStudentGradesTrend(studentId, 6),
            attendanceChart: await this.getStudentAttendanceTrend(studentId, 30)
          }
        }
      };
    } catch (error) {
      logger.error('Error fetching student dashboard:', error);
      throw error;
    }
  }

  /**
   * Get parent dashboard metrics
   */
  async getParentDashboard(parentId, organizationId) {
    try {
      const today = new Date();

      // Get parent's children
      const children = await Student.find({
        'parentInfo.parentId': parentId,
        isActive: true
      });

      if (children.length === 0) {
        return {
          success: true,
          data: {
            message: 'No children found for this parent',
            children: []
          }
        };
      }

      // Get dashboard data for each child
      const childrenData = await Promise.all(
        children.map(async (child) => {
          const studentId = child.studentId;

          // Get child's class
          const studentClass = await Class.findOne({
            studentIds: studentId,
            status: 'active'
          });

          // Get attendance
          const attendanceSummary = await Attendance.getStudentAttendanceSummary(
            studentId,
            studentClass?.classId,
            new Date(today.getFullYear(), 0, 1),
            today
          );

          // Get current grades
          const currentGrades = await Grade.findByStudent(studentId, {
            academicYear: today.getFullYear().toString(),
            term: this.getCurrentTerm(),
            status: 'published'
          });

          // Calculate average performance
          const avgPerformance = currentGrades.length > 0 ?
            Math.round(
              currentGrades.reduce((sum, g) => sum + (g.percentage || 0), 0) /
              currentGrades.length
            ) : null;

          // Get assignments
          const assignments = studentClass ?
            await Assignment.findByStudent(studentId, [studentClass.classId], {
              status: 'published'
            }) : [];

          const pendingAssignments = assignments.filter(a => {
            const submission = a.getStudentSubmission(studentId);
            return !submission || submission.status === 'pending';
          });

          // Get fees
          const fees = await Fee.findByStudent(studentId, {
            academicYear: today.getFullYear().toString()
          });

          const pendingFees = fees.reduce((sum, fee) => sum + fee.balanceAmount, 0);
          const nextDueDate = fees
            .filter(f => f.status === 'pending' || f.status === 'partial')
            .sort((a, b) => a.dueDate - b.dueDate)[0]?.dueDate;

          return {
            studentId,
            name: `${child.personalInfo.firstName} ${child.personalInfo.lastName}`,
            class: studentClass ? `${studentClass.className} ${studentClass.section || ''}` : 'Not Assigned',
            rollNumber: child.rollNumber,
            profilePicture: child.personalInfo.profilePicture,
            attendance: {
              percentage: attendanceSummary.percentage,
              present: attendanceSummary.present,
              absent: attendanceSummary.absent,
              total: attendanceSummary.totalDays
            },
            academics: {
              averageScore: avgPerformance,
              totalSubjects: currentGrades.length,
              grades: currentGrades.map(g => ({
                subject: g.subjectName,
                grade: g.grade,
                percentage: g.percentage
              }))
            },
            assignments: {
              pending: pendingAssignments.length,
              total: assignments.length
            },
            fees: {
              pending: pendingFees,
              nextDueDate
            }
          };
        })
      );

      // Calculate overall statistics
      const overallStats = {
        totalChildren: children.length,
        averageAttendance: Math.round(
          childrenData.reduce((sum, c) => sum + c.attendance.percentage, 0) /
          childrenData.length
        ),
        totalPendingFees: childrenData.reduce((sum, c) => sum + c.fees.pending, 0),
        totalPendingAssignments: childrenData.reduce((sum, c) => sum + c.assignments.pending, 0)
      };

      // Get recent activities across all children
      const recentActivities = await this.getParentActivities(children.map(c => c.studentId), 10);

      // Get upcoming events
      const upcomingEvents = await this.getParentEvents(children.map(c => c.studentId), 5);

      // Quick actions
      const quickActions = [
        {
          title: 'Pay Fees',
          icon: 'payment',
          link: '/fees',
          badge: overallStats.totalPendingFees > 0 ? 'Pending' : null
        },
        {
          title: 'View Attendance',
          icon: 'calendar',
          link: '/attendance'
        },
        {
          title: 'Academic Report',
          icon: 'assessment',
          link: '/reports'
        },
        {
          title: 'Message Teacher',
          icon: 'message',
          link: '/messages'
        }
      ];

      return {
        success: true,
        data: {
          overview: overallStats,
          children: childrenData,
          recentActivities,
          upcomingEvents,
          quickActions,
          notifications: await this.getParentNotifications(parentId, 5),
          charts: {
            attendanceComparison: childrenData.map(c => ({
              name: c.name,
              attendance: c.attendance.percentage
            })),
            academicComparison: childrenData.map(c => ({
              name: c.name,
              score: c.academics.averageScore || 0
            }))
          }
        }
      };
    } catch (error) {
      logger.error('Error fetching parent dashboard:', error);
      throw error;
    }
  }

  // Helper methods
  async calculateGrowthRate(model, query, currentStart, lastStart, lastEnd) {
    const current = await model.countDocuments({
      ...query,
      createdAt: { $gte: currentStart }
    });

    const previous = await model.countDocuments({
      ...query,
      createdAt: { $gte: lastStart, $lte: lastEnd }
    });

    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  }

  async getEnrollmentTrends(organizationId, months) {
    const trends = [];
    const today = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const monthStart = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() - i + 1, 0);

      const count = await User.countDocuments({
        organizationId,
        role: 'student',
        createdAt: { $gte: monthStart, $lte: monthEnd }
      });

      trends.push({
        month: monthStart.toLocaleString('default', { month: 'short' }),
        students: count
      });
    }

    return trends;
  }

  async getRevenueChart(organizationId, months) {
    const data = [];
    const today = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const monthStart = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() - i + 1, 0);

      const revenue = await Fee.calculateRevenue(organizationId, monthStart, monthEnd);

      data.push({
        month: monthStart.toLocaleString('default', { month: 'short' }),
        revenue: revenue.totalRevenue
      });
    }

    return data;
  }

  async getAttendanceChart(organizationId, days) {
    const data = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const attendance = await Attendance.find({
        organizationId,
        date: { $gte: date, $lt: nextDate }
      });

      let avgPercentage = 0;
      if (attendance.length > 0) {
        const total = attendance.reduce((sum, att) =>
          sum + (att.summary?.attendancePercentage || 0), 0
        );
        avgPercentage = Math.round(total / attendance.length);
      }

      data.push({
        date: date.toISOString().split('T')[0],
        percentage: avgPercentage
      });
    }

    return data;
  }

  async getRecentActivities(organizationId, limit) {
    // This would typically fetch from an activity log collection
    // For now, returning sample data
    return [
      {
        type: 'enrollment',
        message: 'New student enrolled',
        timestamp: new Date(),
        icon: 'person_add'
      },
      {
        type: 'payment',
        message: 'Fee payment received',
        timestamp: new Date(Date.now() - 3600000),
        icon: 'payment'
      },
      {
        type: 'attendance',
        message: 'Attendance marked for Class 10A',
        timestamp: new Date(Date.now() - 7200000),
        icon: 'check_circle'
      }
    ];
  }

  async getUpcomingEvents(organizationId, limit) {
    // This would typically fetch from an events collection
    // For now, returning sample data
    return [
      {
        title: 'Parent Teacher Meeting',
        date: new Date(Date.now() + 86400000),
        type: 'meeting'
      },
      {
        title: 'Annual Sports Day',
        date: new Date(Date.now() + 604800000),
        type: 'event'
      }
    ];
  }

  async getAdminNotifications(organizationId, limit) {
    return [
      {
        type: 'info',
        message: '5 new admission requests pending',
        timestamp: new Date()
      },
      {
        type: 'warning',
        message: '10 fees overdue',
        timestamp: new Date()
      }
    ];
  }

  async getTeacherNotifications(teacherId, limit) {
    return [
      {
        type: 'info',
        message: '3 new assignment submissions',
        timestamp: new Date()
      },
      {
        type: 'reminder',
        message: 'Grade submissions due tomorrow',
        timestamp: new Date()
      }
    ];
  }

  async getStudentNotifications(studentId, limit) {
    return [
      {
        type: 'assignment',
        message: 'New assignment posted in Mathematics',
        timestamp: new Date()
      },
      {
        type: 'grade',
        message: 'Grade posted for Physics Quiz',
        timestamp: new Date()
      }
    ];
  }

  async getParentNotifications(parentId, limit) {
    return [
      {
        type: 'attendance',
        message: 'Your child was absent today',
        timestamp: new Date()
      },
      {
        type: 'fee',
        message: 'Fee payment due in 3 days',
        timestamp: new Date()
      }
    ];
  }

  async getTeacherAttendanceChart(classIds, days) {
    const data = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      const attendance = await Attendance.find({
        classId: { $in: classIds },
        date: {
          $gte: new Date(date.setHours(0, 0, 0, 0)),
          $lt: new Date(date.setHours(23, 59, 59, 999))
        }
      });

      let avgPercentage = 0;
      if (attendance.length > 0) {
        avgPercentage = Math.round(
          attendance.reduce((sum, att) =>
            sum + (att.summary?.attendancePercentage || 0), 0
          ) / attendance.length
        );
      }

      data.push({
        date: date.toISOString().split('T')[0],
        percentage: avgPercentage
      });
    }

    return data;
  }

  async getGradeDistribution(classIds) {
    const grades = await Grade.find({
      classId: { $in: classIds },
      status: 'published'
    });

    const distribution = {
      'A': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0
    };

    grades.forEach(grade => {
      const letter = grade.grade?.[0];
      if (letter && distribution.hasOwnProperty(letter)) {
        distribution[letter]++;
      }
    });

    return Object.entries(distribution).map(([grade, count]) => ({
      grade,
      count
    }));
  }

  async getAssignmentCompletionRate(teacherId, days) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const assignments = await Assignment.find({
      teacherId,
      createdAt: { $gte: startDate }
    });

    const data = [];
    assignments.forEach(assignment => {
      const stats = assignment.submissionStats;
      data.push({
        date: assignment.dueDate,
        title: assignment.title,
        completionRate: stats.submissionRate || 0
      });
    });

    return data;
  }

  async getStudentAttendanceTrend(studentId, days) {
    const data = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      const attendance = await Attendance.findOne({
        'records.studentId': studentId,
        date: {
          $gte: new Date(date.setHours(0, 0, 0, 0)),
          $lt: new Date(date.setHours(23, 59, 59, 999))
        }
      });

      if (attendance) {
        const record = attendance.records.find(r => r.studentId === studentId);
        data.push({
          date: date.toISOString().split('T')[0],
          status: record?.status || 'absent'
        });
      }
    }

    return data;
  }

  async getStudentGradesTrend(studentId, months) {
    const data = [];
    const today = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const monthStart = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() - i + 1, 0);

      const grades = await Grade.find({
        studentId,
        updatedAt: { $gte: monthStart, $lte: monthEnd },
        status: 'published'
      });

      const avgScore = grades.length > 0 ?
        Math.round(
          grades.reduce((sum, g) => sum + (g.percentage || 0), 0) / grades.length
        ) : 0;

      data.push({
        month: monthStart.toLocaleString('default', { month: 'short' }),
        average: avgScore
      });
    }

    return data;
  }

  async getParentActivities(studentIds, limit) {
    // Sample implementation - would typically fetch from activity log
    return [
      {
        studentName: 'Child 1',
        type: 'grade',
        message: 'Received A+ in Mathematics',
        timestamp: new Date()
      },
      {
        studentName: 'Child 2',
        type: 'attendance',
        message: 'Marked present',
        timestamp: new Date(Date.now() - 3600000)
      }
    ];
  }

  async getParentEvents(studentIds, limit) {
    // Sample implementation
    return [
      {
        title: 'Parent Teacher Meeting',
        date: new Date(Date.now() + 86400000),
        type: 'meeting'
      },
      {
        title: 'Science Fair',
        date: new Date(Date.now() + 259200000),
        type: 'event'
      }
    ];
  }

  getCurrentTerm() {
    const month = new Date().getMonth();
    if (month >= 0 && month <= 3) return 'Term 1';
    if (month >= 4 && month <= 7) return 'Term 2';
    return 'Term 3';
  }

  calculateTrend(assessments) {
    if (!assessments || assessments.length < 2) return 'stable';

    const recent = assessments.slice(-3);
    const older = assessments.slice(-6, -3);

    if (older.length === 0) return 'stable';

    const recentAvg = recent.reduce((sum, a) =>
      sum + ((a.score / a.maxScore) * 100), 0
    ) / recent.length;

    const olderAvg = older.reduce((sum, a) =>
      sum + ((a.score / a.maxScore) * 100), 0
    ) / older.length;

    if (recentAvg > olderAvg + 5) return 'up';
    if (recentAvg < olderAvg - 5) return 'down';
    return 'stable';
  }
}

module.exports = new DashboardService();