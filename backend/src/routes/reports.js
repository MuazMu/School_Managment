const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Attendance = require('../models/Attendance');
const Grade = require('../models/Grade');
const Class = require('../models/Class');
const mongoose = require('mongoose');

// Get comprehensive dashboard stats for reports
router.get('/dashboard/stats', auth, async (req, res) => {
  try {
    const { period = 'month', classId, teacherId } = req.query;

    // Calculate date range
    const now = new Date();
    let startDate, endDate;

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
    endDate = now;

    const baseFilter = { organization: req.user.organization };
    const dateFilter = { date: { $gte: startDate, $lte: endDate } };

    // Student analytics
    const totalStudents = await Student.countDocuments(baseFilter);
    const activeStudents = await Student.countDocuments({ ...baseFilter, status: 'active' });

    // Teacher analytics
    const totalTeachers = await Teacher.countDocuments(baseFilter);
    const activeTeachers = await Teacher.countDocuments({ ...baseFilter, status: 'active' });

    // Class analytics
    const totalClasses = await Class.countDocuments(baseFilter);

    // Attendance analytics
    const attendanceFilter = { ...baseFilter, ...dateFilter };
    if (classId) attendanceFilter.class = new mongoose.Types.ObjectId(classId);

    const attendanceStats = await Attendance.aggregate([
      { $match: attendanceFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalAttendanceRecords = attendanceStats.reduce((sum, stat) => sum + stat.count, 0);
    const presentCount = attendanceStats.find(stat => stat._id === 'present')?.count || 0;
    const attendanceRate = totalAttendanceRecords > 0 ? (presentCount / totalAttendanceRecords) * 100 : 0;

    // Grade analytics
    const gradeStats = await Grade.aggregate([
      { $match: { ...baseFilter, ...dateFilter } },
      {
        $group: {
          _id: null,
          averageGrade: { $avg: '$score' },
          totalGrades: { $sum: 1 },
          highestGrade: { $max: '$score' },
          lowestGrade: { $min: '$score' }
        }
      }
    ]);

    // Monthly trends
    const monthlyAttendance = await Attendance.aggregate([
      {
        $match: {
          ...baseFilter,
          date: { $gte: new Date(now.getFullYear(), 0, 1), $lte: now }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' }
          },
          total: { $sum: 1 },
          present: {
            $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] }
          }
        }
      },
      {
        $addFields: {
          attendanceRate: {
            $multiply: [{ $divide: ['$present', '$total'] }, 100]
          }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Class performance
    const classPerformance = await Grade.aggregate([
      { $match: { ...baseFilter, ...dateFilter } },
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
          averageGrade: { $avg: '$score' },
          totalGrades: { $sum: 1 },
          highestGrade: { $max: '$score' },
          lowestGrade: { $min: '$score' }
        }
      },
      { $sort: { averageGrade: -1 } }
    ]);

    // Teacher performance (if requested)
    let teacherPerformance = [];
    if (teacherId || req.user.role === 'admin') {
      const teacherFilter = { ...baseFilter };
      if (teacherId) teacherFilter._id = new mongoose.Types.ObjectId(teacherId);

      teacherPerformance = await Teacher.aggregate([
        { $match: teacherFilter },
        {
          $lookup: {
            from: 'classes',
            localField: '_id',
            foreignField: 'teacher',
            as: 'classes'
          }
        },
        {
          $lookup: {
            from: 'students',
            localField: 'classes._id',
            foreignField: 'class',
            as: 'students'
          }
        },
        {
          $addFields: {
            totalClasses: { $size: '$classes' },
            totalStudents: { $size: '$students' }
          }
        },
        {
          $project: {
            firstName: 1,
            lastName: 1,
            email: 1,
            subject: 1,
            totalClasses: 1,
            totalStudents: 1
          }
        }
      ]);
    }

    res.json({
      success: true,
      data: {
        period,
        dateRange: { start: startDate, end: endDate },
        overview: {
          students: {
            total: totalStudents,
            active: activeStudents,
            inactive: totalStudents - activeStudents
          },
          teachers: {
            total: totalTeachers,
            active: activeTeachers
          },
          classes: {
            total: totalClasses
          },
          attendance: {
            rate: Math.round(attendanceRate * 100) / 100,
            totalRecords: totalAttendanceRecords,
            breakdown: attendanceStats
          },
          grades: gradeStats[0] || {
            averageGrade: 0,
            totalGrades: 0,
            highestGrade: 0,
            lowestGrade: 0
          }
        },
        trends: {
          monthlyAttendance
        },
        performance: {
          classes: classPerformance,
          teachers: teacherPerformance
        }
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard statistics',
      error: error.message
    });
  }
});

// Generate attendance report
router.get('/attendance', auth, async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      classId,
      studentId,
      format = 'json',
      groupBy = 'student'
    } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Start date and end date are required'
      });
    }

    const filter = {
      organization: req.user.organization,
      date: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };

    if (classId) filter.class = new mongoose.Types.ObjectId(classId);
    if (studentId) filter.student = new mongoose.Types.ObjectId(studentId);

    let pipeline = [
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

    if (groupBy === 'student') {
      pipeline.push(
        {
          $group: {
            _id: '$student',
            studentName: { $first: { $concat: ['$studentInfo.firstName', ' ', '$studentInfo.lastName'] } },
            rollNumber: { $first: '$studentInfo.rollNumber' },
            className: { $first: '$classInfo.name' },
            totalDays: { $sum: 1 },
            presentDays: {
              $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] }
            },
            absentDays: {
              $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] }
            },
            lateDays: {
              $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] }
            }
          }
        },
        {
          $addFields: {
            attendancePercentage: {
              $multiply: [
                { $divide: ['$presentDays', '$totalDays'] },
                100
              ]
            }
          }
        },
        { $sort: { attendancePercentage: -1 } }
      );
    } else if (groupBy === 'class') {
      pipeline.push(
        {
          $group: {
            _id: '$class',
            className: { $first: '$classInfo.name' },
            totalRecords: { $sum: 1 },
            presentRecords: {
              $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] }
            },
            absentRecords: {
              $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] }
            },
            lateRecords: {
              $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] }
            },
            uniqueStudents: { $addToSet: '$student' }
          }
        },
        {
          $addFields: {
            attendanceRate: {
              $multiply: [
                { $divide: ['$presentRecords', '$totalRecords'] },
                100
              ]
            },
            totalStudents: { $size: '$uniqueStudents' }
          }
        },
        { $sort: { attendanceRate: -1 } }
      );
    } else {
      // Daily breakdown
      pipeline.push(
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }
            },
            date: { $first: '$date' },
            totalRecords: { $sum: 1 },
            presentRecords: {
              $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] }
            },
            absentRecords: {
              $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] }
            },
            lateRecords: {
              $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] }
            }
          }
        },
        {
          $addFields: {
            attendanceRate: {
              $multiply: [
                { $divide: ['$presentRecords', '$totalRecords'] },
                100
              ]
            }
          }
        },
        { $sort: { date: 1 } }
      );
    }

    const reportData = await Attendance.aggregate(pipeline);

    // Calculate summary statistics
    const summary = {
      totalRecords: reportData.reduce((sum, item) => {
        return sum + (item.totalDays || item.totalRecords || 1);
      }, 0),
      averageAttendance: reportData.length > 0
        ? reportData.reduce((sum, item) => {
            return sum + (item.attendancePercentage || item.attendanceRate || 0);
          }, 0) / reportData.length
        : 0,
      dateRange: { start: startDate, end: endDate },
      groupBy,
      filters: { classId, studentId }
    };

    res.json({
      success: true,
      data: {
        summary,
        records: reportData
      }
    });
  } catch (error) {
    console.error('Error generating attendance report:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating attendance report',
      error: error.message
    });
  }
});

// Generate academic performance report
router.get('/academic-performance', auth, async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      classId,
      studentId,
      subject,
      examType
    } = req.query;

    const filter = { organization: req.user.organization };

    if (startDate && endDate) {
      filter.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    if (classId) filter.class = new mongoose.Types.ObjectId(classId);
    if (studentId) filter.student = new mongoose.Types.ObjectId(studentId);
    if (subject) filter.subject = subject;
    if (examType) filter.examType = examType;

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
      { $unwind: '$classInfo' },
      {
        $group: {
          _id: '$student',
          studentName: { $first: { $concat: ['$studentInfo.firstName', ' ', '$studentInfo.lastName'] } },
          rollNumber: { $first: '$studentInfo.rollNumber' },
          className: { $first: '$classInfo.name' },
          grades: {
            $push: {
              subject: '$subject',
              score: '$score',
              maxScore: '$maxScore',
              examType: '$examType',
              date: '$date'
            }
          },
          averageScore: { $avg: '$score' },
          totalExams: { $sum: 1 },
          highestScore: { $max: '$score' },
          lowestScore: { $min: '$score' }
        }
      },
      { $sort: { averageScore: -1 } }
    ];

    const performanceData = await Grade.aggregate(pipeline);

    // Subject-wise analysis
    const subjectAnalysis = await Grade.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$subject',
          averageScore: { $avg: '$score' },
          totalExams: { $sum: 1 },
          highestScore: { $max: '$score' },
          lowestScore: { $min: '$score' },
          passCount: {
            $sum: {
              $cond: [
                { $gte: ['$score', { $multiply: ['$maxScore', 0.4] }] }, // 40% pass mark
                1,
                0
              ]
            }
          }
        }
      },
      {
        $addFields: {
          passRate: {
            $multiply: [
              { $divide: ['$passCount', '$totalExams'] },
              100
            ]
          }
        }
      },
      { $sort: { averageScore: -1 } }
    ]);

    // Class-wise analysis
    const classAnalysis = await Grade.aggregate([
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
          averageScore: { $avg: '$score' },
          totalExams: { $sum: 1 },
          uniqueStudents: { $addToSet: '$student' }
        }
      },
      {
        $addFields: {
          totalStudents: { $size: '$uniqueStudents' }
        }
      },
      { $sort: { averageScore: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          totalStudents: performanceData.length,
          averagePerformance: performanceData.length > 0
            ? performanceData.reduce((sum, student) => sum + student.averageScore, 0) / performanceData.length
            : 0,
          filters: { startDate, endDate, classId, studentId, subject, examType }
        },
        studentPerformance: performanceData,
        subjectAnalysis,
        classAnalysis
      }
    });
  } catch (error) {
    console.error('Error generating academic performance report:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating academic performance report',
      error: error.message
    });
  }
});

// Generate financial report (basic)
router.get('/financial', auth, authorize(['admin', 'accountant']), async (req, res) => {
  try {
    const { startDate, endDate, type = 'summary' } = req.query;

    // Since we don't have a payments model in the current setup,
    // this is a placeholder for financial reporting
    res.json({
      success: true,
      data: {
        message: 'Financial reporting feature will be implemented with payment system integration',
        summary: {
          totalFees: 0,
          collectedFees: 0,
          pendingFees: 0,
          collectionRate: 0
        },
        filters: { startDate, endDate, type }
      }
    });
  } catch (error) {
    console.error('Error generating financial report:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating financial report',
      error: error.message
    });
  }
});

// Generate teacher performance report
router.get('/teacher-performance', auth, authorize(['admin']), async (req, res) => {
  try {
    const { startDate, endDate, teacherId } = req.query;

    const filter = { organization: req.user.organization };
    if (teacherId) filter._id = new mongoose.Types.ObjectId(teacherId);

    const teachers = await Teacher.aggregate([
      { $match: filter },
      {
        $lookup: {
          from: 'classes',
          localField: '_id',
          foreignField: 'teacher',
          as: 'classes'
        }
      },
      {
        $lookup: {
          from: 'students',
          localField: 'classes._id',
          foreignField: 'class',
          as: 'students'
        }
      },
      {
        $lookup: {
          from: 'grades',
          let: { teacherClasses: '$classes._id' },
          pipeline: [
            {
              $match: {
                $expr: { $in: ['$class', '$$teacherClasses'] }
              }
            },
            ...(startDate && endDate ? [{
              $match: {
                date: {
                  $gte: new Date(startDate),
                  $lte: new Date(endDate)
                }
              }
            }] : [])
          ],
          as: 'grades'
        }
      },
      {
        $addFields: {
          totalClasses: { $size: '$classes' },
          totalStudents: { $size: '$students' },
          averageGrade: {
            $cond: [
              { $gt: [{ $size: '$grades' }, 0] },
              { $avg: '$grades.score' },
              0
            ]
          },
          totalGrades: { $size: '$grades' }
        }
      },
      {
        $project: {
          firstName: 1,
          lastName: 1,
          email: 1,
          subject: 1,
          totalClasses: 1,
          totalStudents: 1,
          averageGrade: 1,
          totalGrades: 1,
          status: 1
        }
      },
      { $sort: { averageGrade: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          totalTeachers: teachers.length,
          averageClassesPerTeacher: teachers.length > 0
            ? teachers.reduce((sum, t) => sum + t.totalClasses, 0) / teachers.length
            : 0,
          averageStudentsPerTeacher: teachers.length > 0
            ? teachers.reduce((sum, t) => sum + t.totalStudents, 0) / teachers.length
            : 0,
          filters: { startDate, endDate, teacherId }
        },
        teachers
      }
    });
  } catch (error) {
    console.error('Error generating teacher performance report:', error);
    res.status(500).json({
      success: false,
      message: 'Error generating teacher performance report',
      error: error.message
    });
  }
});

// Export report data (placeholder for actual export functionality)
router.post('/export', auth, async (req, res) => {
  try {
    const { reportType, format, filters } = req.body;

    // This is a placeholder - actual implementation would generate
    // PDF, Excel, or CSV files based on the report type and format
    res.json({
      success: true,
      message: `Export functionality for ${reportType} in ${format} format will be implemented`,
      data: {
        reportType,
        format,
        filters,
        status: 'pending',
        downloadUrl: null
      }
    });
  } catch (error) {
    console.error('Error exporting report:', error);
    res.status(500).json({
      success: false,
      message: 'Error exporting report',
      error: error.message
    });
  }
});

module.exports = router;