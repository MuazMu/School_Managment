"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AggregationPipelines = void 0;
const logger_1 = require("../utils/logger");
/**
 * Optimized Aggregation Pipelines for Educational Reports
 * Implements high-performance aggregation with caching
 */
class AggregationPipelines {
    db;
    cache;
    constructor(db, cache) {
        this.db = db;
        this.cache = cache;
    }
    /**
     * Student Performance Report - Optimized Pipeline
     */
    async getStudentPerformanceReport(tenantId, studentId, academicYear) {
        const cacheKey = `performance:${studentId}:${academicYear}`;
        // Try cache first
        const cached = await this.cache.get('reports', tenantId, cacheKey);
        if (cached)
            return cached;
        const startTime = Date.now();
        try {
            const pipeline = [
                // Stage 1: Filter by tenant and student (uses index)
                {
                    $match: {
                        tenantId,
                        studentId,
                        academicYear,
                    },
                },
                // Stage 2: Lookup grades with optimized pipeline
                {
                    $lookup: {
                        from: 'grades',
                        let: { sid: '$studentId', year: '$academicYear' },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ['$tenantId', tenantId] },
                                            { $eq: ['$studentId', '$$sid'] },
                                            { $eq: ['$academicYear', '$$year'] },
                                        ],
                                    },
                                },
                            },
                            // Use covering index for projection
                            {
                                $project: {
                                    courseId: 1,
                                    courseName: 1,
                                    finalGrade: 1,
                                    credits: 1,
                                    semester: 1,
                                    _id: 0,
                                },
                            },
                        ],
                        as: 'grades',
                    },
                },
                // Stage 3: Calculate GPA and statistics
                {
                    $addFields: {
                        totalCredits: { $sum: '$grades.credits' },
                        totalGradePoints: {
                            $sum: {
                                $map: {
                                    input: '$grades',
                                    as: 'grade',
                                    in: {
                                        $multiply: ['$$grade.credits', '$$grade.finalGrade'],
                                    },
                                },
                            },
                        },
                        averageGrade: { $avg: '$grades.finalGrade' },
                        subjectCount: { $size: '$grades' },
                    },
                },
                // Stage 4: Lookup attendance summary
                {
                    $lookup: {
                        from: 'attendance',
                        let: { sid: '$studentId', year: '$academicYear' },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ['$tenantId', tenantId] },
                                            { $eq: ['$studentId', '$$sid'] },
                                            { $eq: ['$academicYear', '$$year'] },
                                        ],
                                    },
                                },
                            },
                            {
                                $group: {
                                    _id: null,
                                    totalDays: { $sum: 1 },
                                    presentDays: {
                                        $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                                    },
                                    absentDays: {
                                        $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] },
                                    },
                                    lateDays: {
                                        $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] },
                                    },
                                },
                            },
                            {
                                $project: {
                                    _id: 0,
                                    totalDays: 1,
                                    presentDays: 1,
                                    absentDays: 1,
                                    lateDays: 1,
                                    attendancePercentage: {
                                        $multiply: [
                                            { $divide: ['$presentDays', '$totalDays'] },
                                            100,
                                        ],
                                    },
                                },
                            },
                        ],
                        as: 'attendance',
                    },
                },
                // Stage 5: Final projection
                {
                    $project: {
                        studentId: 1,
                        academicYear: 1,
                        grades: 1,
                        gpa: {
                            $cond: [
                                { $gt: ['$totalCredits', 0] },
                                { $divide: ['$totalGradePoints', '$totalCredits'] },
                                0,
                            ],
                        },
                        averageGrade: { $round: ['$averageGrade', 2] },
                        subjectCount: 1,
                        attendance: { $arrayElemAt: ['$attendance', 0] },
                        generatedAt: new Date(),
                    },
                },
            ];
            const result = await this.db
                .collection('students')
                .aggregate(pipeline, {
                allowDiskUse: true,
                hint: { tenantId: 1, studentId: 1 },
                maxTimeMS: 30000,
            })
                .toArray();
            const duration = Date.now() - startTime;
            logger_1.performanceLogger.info('Student performance report generated', {
                tenantId,
                studentId,
                academicYear,
                duration,
            });
            // Cache the result
            if (result[0]) {
                await this.cache.set('reports', tenantId, cacheKey, result[0], 1800);
            }
            return result[0] || null;
        }
        catch (error) {
            logger_1.logger.error('Error generating student performance report:', error);
            throw error;
        }
    }
    /**
     * Class Performance Analytics - Optimized for large datasets
     */
    async getClassPerformanceAnalytics(tenantId, classId, semester) {
        const cacheKey = `class-analytics:${classId}:${semester}`;
        const cached = await this.cache.get('reports', tenantId, cacheKey);
        if (cached)
            return cached;
        const startTime = Date.now();
        try {
            const pipeline = [
                // Stage 1: Match class students
                {
                    $match: {
                        tenantId,
                        classId,
                        status: 'active',
                    },
                },
                // Stage 2: Lookup grades with statistics
                {
                    $lookup: {
                        from: 'grades',
                        let: { students: '$studentId' },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ['$tenantId', tenantId] },
                                            { $eq: ['$studentId', '$$students'] },
                                            { $eq: ['$semester', semester] },
                                        ],
                                    },
                                },
                            },
                            {
                                $group: {
                                    _id: '$courseId',
                                    courseName: { $first: '$courseName' },
                                    avgGrade: { $avg: '$finalGrade' },
                                    minGrade: { $min: '$finalGrade' },
                                    maxGrade: { $max: '$finalGrade' },
                                    stdDev: { $stdDevPop: '$finalGrade' },
                                    passCount: {
                                        $sum: { $cond: [{ $gte: ['$finalGrade', 40] }, 1, 0] },
                                    },
                                    failCount: {
                                        $sum: { $cond: [{ $lt: ['$finalGrade', 40] }, 1, 0] },
                                    },
                                    gradeDistribution: {
                                        $push: '$finalGrade',
                                    },
                                },
                            },
                        ],
                        as: 'courseStats',
                    },
                },
                // Stage 3: Calculate class-level statistics
                {
                    $group: {
                        _id: '$classId',
                        className: { $first: '$className' },
                        totalStudents: { $sum: 1 },
                        courseStatistics: { $push: '$courseStats' },
                        overallAverage: { $avg: { $avg: '$courseStats.avgGrade' } },
                    },
                },
                // Stage 4: Add performance categories
                {
                    $addFields: {
                        performanceCategories: {
                            excellent: {
                                $size: {
                                    $filter: {
                                        input: '$courseStatistics',
                                        cond: { $gte: ['$$this.avgGrade', 90] },
                                    },
                                },
                            },
                            good: {
                                $size: {
                                    $filter: {
                                        input: '$courseStatistics',
                                        cond: {
                                            $and: [
                                                { $gte: ['$$this.avgGrade', 70] },
                                                { $lt: ['$$this.avgGrade', 90] },
                                            ],
                                        },
                                    },
                                },
                            },
                            average: {
                                $size: {
                                    $filter: {
                                        input: '$courseStatistics',
                                        cond: {
                                            $and: [
                                                { $gte: ['$$this.avgGrade', 50] },
                                                { $lt: ['$$this.avgGrade', 70] },
                                            ],
                                        },
                                    },
                                },
                            },
                            belowAverage: {
                                $size: {
                                    $filter: {
                                        input: '$courseStatistics',
                                        cond: { $lt: ['$$this.avgGrade', 50] },
                                    },
                                },
                            },
                        },
                    },
                },
                // Stage 5: Final formatting
                {
                    $project: {
                        classId: '$_id',
                        className: 1,
                        semester: semester,
                        totalStudents: 1,
                        overallAverage: { $round: ['$overallAverage', 2] },
                        courseStatistics: {
                            $map: {
                                input: { $arrayElemAt: ['$courseStatistics', 0] },
                                as: 'course',
                                in: {
                                    courseId: '$$course._id',
                                    courseName: '$$course.courseName',
                                    avgGrade: { $round: ['$$course.avgGrade', 2] },
                                    minGrade: '$$course.minGrade',
                                    maxGrade: '$$course.maxGrade',
                                    stdDev: { $round: ['$$course.stdDev', 2] },
                                    passRate: {
                                        $multiply: [
                                            {
                                                $divide: [
                                                    '$$course.passCount',
                                                    { $add: ['$$course.passCount', '$$course.failCount'] },
                                                ],
                                            },
                                            100,
                                        ],
                                    },
                                },
                            },
                        },
                        performanceCategories: 1,
                        generatedAt: new Date(),
                    },
                },
            ];
            const result = await this.db
                .collection('students')
                .aggregate(pipeline, {
                allowDiskUse: true,
                maxTimeMS: 30000,
            })
                .toArray();
            const duration = Date.now() - startTime;
            logger_1.performanceLogger.info('Class performance analytics generated', {
                tenantId,
                classId,
                semester,
                duration,
            });
            if (result[0]) {
                await this.cache.set('reports', tenantId, cacheKey, result[0], 600);
            }
            return result[0] || null;
        }
        catch (error) {
            logger_1.logger.error('Error generating class performance analytics:', error);
            throw error;
        }
    }
    /**
     * Fee Collection Report - Optimized for financial tracking
     */
    async getFeeCollectionReport(tenantId, startDate, endDate) {
        const cacheKey = `fee-report:${startDate.toISOString()}:${endDate.toISOString()}`;
        const cached = await this.cache.get('reports', tenantId, cacheKey);
        if (cached)
            return cached;
        const startTime = Date.now();
        try {
            const pipeline = [
                // Stage 1: Match fees in date range
                {
                    $match: {
                        tenantId,
                        $or: [
                            {
                                paymentDate: {
                                    $gte: startDate,
                                    $lte: endDate,
                                },
                            },
                            {
                                dueDate: {
                                    $gte: startDate,
                                    $lte: endDate,
                                },
                            },
                        ],
                    },
                },
                // Stage 2: Group by fee type and status
                {
                    $facet: {
                        byFeeType: [
                            {
                                $group: {
                                    _id: '$feeType',
                                    totalAmount: { $sum: '$amount' },
                                    paidAmount: {
                                        $sum: {
                                            $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0],
                                        },
                                    },
                                    pendingAmount: {
                                        $sum: {
                                            $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0],
                                        },
                                    },
                                    overdueAmount: {
                                        $sum: {
                                            $cond: [{ $eq: ['$status', 'overdue'] }, '$amount', 0],
                                        },
                                    },
                                    count: { $sum: 1 },
                                },
                            },
                            {
                                $sort: { totalAmount: -1 },
                            },
                        ],
                        byClass: [
                            {
                                $lookup: {
                                    from: 'students',
                                    localField: 'studentId',
                                    foreignField: 'studentId',
                                    as: 'student',
                                },
                            },
                            {
                                $unwind: '$student',
                            },
                            {
                                $group: {
                                    _id: '$student.classId',
                                    className: { $first: '$student.className' },
                                    totalAmount: { $sum: '$amount' },
                                    paidAmount: {
                                        $sum: {
                                            $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0],
                                        },
                                    },
                                    collectionRate: {
                                        $avg: {
                                            $cond: [{ $eq: ['$status', 'paid'] }, 1, 0],
                                        },
                                    },
                                    studentCount: { $addToSet: '$studentId' },
                                },
                            },
                            {
                                $addFields: {
                                    studentCount: { $size: '$studentCount' },
                                    collectionRate: { $multiply: ['$collectionRate', 100] },
                                },
                            },
                            {
                                $sort: { totalAmount: -1 },
                            },
                        ],
                        dailyTrend: [
                            {
                                $match: {
                                    status: 'paid',
                                },
                            },
                            {
                                $group: {
                                    _id: {
                                        $dateToString: {
                                            format: '%Y-%m-%d',
                                            date: '$paymentDate',
                                        },
                                    },
                                    dailyCollection: { $sum: '$amount' },
                                    transactionCount: { $sum: 1 },
                                },
                            },
                            {
                                $sort: { _id: 1 },
                            },
                        ],
                        summary: [
                            {
                                $group: {
                                    _id: null,
                                    totalFees: { $sum: '$amount' },
                                    totalCollected: {
                                        $sum: {
                                            $cond: [{ $eq: ['$status', 'paid'] }, '$amount', 0],
                                        },
                                    },
                                    totalPending: {
                                        $sum: {
                                            $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0],
                                        },
                                    },
                                    totalOverdue: {
                                        $sum: {
                                            $cond: [{ $eq: ['$status', 'overdue'] }, '$amount', 0],
                                        },
                                    },
                                    totalTransactions: { $sum: 1 },
                                    uniqueStudents: { $addToSet: '$studentId' },
                                },
                            },
                            {
                                $project: {
                                    _id: 0,
                                    totalFees: 1,
                                    totalCollected: 1,
                                    totalPending: 1,
                                    totalOverdue: 1,
                                    totalTransactions: 1,
                                    uniqueStudents: { $size: '$uniqueStudents' },
                                    collectionRate: {
                                        $multiply: [
                                            { $divide: ['$totalCollected', '$totalFees'] },
                                            100,
                                        ],
                                    },
                                },
                            },
                        ],
                    },
                },
                // Stage 3: Format final output
                {
                    $project: {
                        period: {
                            startDate: startDate,
                            endDate: endDate,
                        },
                        summary: { $arrayElemAt: ['$summary', 0] },
                        byFeeType: '$byFeeType',
                        byClass: {
                            $slice: ['$byClass', 10], // Top 10 classes
                        },
                        dailyTrend: '$dailyTrend',
                        generatedAt: new Date(),
                    },
                },
            ];
            const result = await this.db
                .collection('fees')
                .aggregate(pipeline, {
                allowDiskUse: true,
                maxTimeMS: 30000,
            })
                .toArray();
            const duration = Date.now() - startTime;
            logger_1.performanceLogger.info('Fee collection report generated', {
                tenantId,
                period: `${startDate.toISOString()} to ${endDate.toISOString()}`,
                duration,
            });
            if (result[0]) {
                await this.cache.set('reports', tenantId, cacheKey, result[0], 300);
            }
            return result[0] || null;
        }
        catch (error) {
            logger_1.logger.error('Error generating fee collection report:', error);
            throw error;
        }
    }
    /**
     * Attendance Analytics Report - Optimized with time-series data
     */
    async getAttendanceAnalytics(tenantId, classId, month, year) {
        const currentDate = new Date();
        const targetMonth = month || currentDate.getMonth() + 1;
        const targetYear = year || currentDate.getFullYear();
        const cacheKey = `attendance-analytics:${classId || 'all'}:${targetMonth}:${targetYear}`;
        const cached = await this.cache.get('reports', tenantId, cacheKey);
        if (cached)
            return cached;
        const startTime = Date.now();
        try {
            const startDate = new Date(targetYear, targetMonth - 1, 1);
            const endDate = new Date(targetYear, targetMonth, 0);
            const matchStage = {
                tenantId,
                date: {
                    $gte: startDate,
                    $lte: endDate,
                },
            };
            if (classId) {
                matchStage.classId = classId;
            }
            const pipeline = [
                {
                    $match: matchStage,
                },
                {
                    $facet: {
                        dailyStats: [
                            {
                                $group: {
                                    _id: {
                                        date: {
                                            $dateToString: {
                                                format: '%Y-%m-%d',
                                                date: '$date',
                                            },
                                        },
                                    },
                                    totalStudents: { $sum: 1 },
                                    present: {
                                        $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                                    },
                                    absent: {
                                        $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] },
                                    },
                                    late: {
                                        $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] },
                                    },
                                    excused: {
                                        $sum: { $cond: [{ $eq: ['$status', 'excused'] }, 1, 0] },
                                    },
                                },
                            },
                            {
                                $addFields: {
                                    attendanceRate: {
                                        $multiply: [
                                            {
                                                $divide: [
                                                    { $add: ['$present', '$late'] },
                                                    '$totalStudents',
                                                ],
                                            },
                                            100,
                                        ],
                                    },
                                },
                            },
                            {
                                $sort: { '_id.date': 1 },
                            },
                        ],
                        studentStats: [
                            {
                                $group: {
                                    _id: '$studentId',
                                    totalDays: { $sum: 1 },
                                    presentDays: {
                                        $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                                    },
                                    absentDays: {
                                        $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] },
                                    },
                                    lateDays: {
                                        $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] },
                                    },
                                },
                            },
                            {
                                $addFields: {
                                    attendancePercentage: {
                                        $multiply: [
                                            {
                                                $divide: [
                                                    { $add: ['$presentDays', '$lateDays'] },
                                                    '$totalDays',
                                                ],
                                            },
                                            100,
                                        ],
                                    },
                                },
                            },
                            {
                                $bucket: {
                                    groupBy: '$attendancePercentage',
                                    boundaries: [0, 50, 60, 70, 80, 90, 100],
                                    default: 'Other',
                                    output: {
                                        count: { $sum: 1 },
                                        students: { $push: '$_id' },
                                    },
                                },
                            },
                        ],
                        weekdayPattern: [
                            {
                                $addFields: {
                                    dayOfWeek: { $dayOfWeek: '$date' },
                                },
                            },
                            {
                                $group: {
                                    _id: '$dayOfWeek',
                                    totalRecords: { $sum: 1 },
                                    presentCount: {
                                        $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                                    },
                                },
                            },
                            {
                                $addFields: {
                                    dayName: {
                                        $arrayElemAt: [
                                            ['', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
                                            '$_id',
                                        ],
                                    },
                                    attendanceRate: {
                                        $multiply: [
                                            { $divide: ['$presentCount', '$totalRecords'] },
                                            100,
                                        ],
                                    },
                                },
                            },
                            {
                                $sort: { _id: 1 },
                            },
                        ],
                        summary: [
                            {
                                $group: {
                                    _id: null,
                                    totalRecords: { $sum: 1 },
                                    totalPresent: {
                                        $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                                    },
                                    totalAbsent: {
                                        $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] },
                                    },
                                    totalLate: {
                                        $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] },
                                    },
                                    uniqueStudents: { $addToSet: '$studentId' },
                                    uniqueDates: { $addToSet: '$date' },
                                },
                            },
                            {
                                $project: {
                                    _id: 0,
                                    totalRecords: 1,
                                    totalPresent: 1,
                                    totalAbsent: 1,
                                    totalLate: 1,
                                    uniqueStudents: { $size: '$uniqueStudents' },
                                    uniqueDates: { $size: '$uniqueDates' },
                                    overallAttendanceRate: {
                                        $multiply: [
                                            {
                                                $divide: [
                                                    { $add: ['$totalPresent', '$totalLate'] },
                                                    '$totalRecords',
                                                ],
                                            },
                                            100,
                                        ],
                                    },
                                },
                            },
                        ],
                    },
                },
                {
                    $project: {
                        month: targetMonth,
                        year: targetYear,
                        classId: classId || 'all',
                        summary: { $arrayElemAt: ['$summary', 0] },
                        dailyStats: '$dailyStats',
                        studentDistribution: '$studentStats',
                        weekdayPattern: '$weekdayPattern',
                        generatedAt: new Date(),
                    },
                },
            ];
            const result = await this.db
                .collection('attendance')
                .aggregate(pipeline, {
                allowDiskUse: true,
                maxTimeMS: 30000,
            })
                .toArray();
            const duration = Date.now() - startTime;
            logger_1.performanceLogger.info('Attendance analytics generated', {
                tenantId,
                classId,
                month: targetMonth,
                year: targetYear,
                duration,
            });
            if (result[0]) {
                await this.cache.set('reports', tenantId, cacheKey, result[0], 600);
            }
            return result[0] || null;
        }
        catch (error) {
            logger_1.logger.error('Error generating attendance analytics:', error);
            throw error;
        }
    }
    /**
     * Dashboard Summary - Real-time metrics
     */
    async getDashboardSummary(tenantId) {
        const cacheKey = 'dashboard:summary';
        const cached = await this.cache.get('dashboard', tenantId, cacheKey);
        if (cached)
            return cached;
        const startTime = Date.now();
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            // Alternative approach: single aggregation (currently unused)
            /*
            const pipeline = [
              {
                $facet: {
                  studentCount: [
                    {
                      $match: {
                        tenantId,
                        status: 'active',
                      },
                    },
                    {
                      $count: 'total',
                    },
                  ],
                  todayAttendance: [
                    {
                      $match: {
                        tenantId,
                        date: today,
                      },
                    },
                    {
                      $group: {
                        _id: null,
                        total: { $sum: 1 },
                        present: {
                          $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                        },
                      },
                    },
                    {
                      $project: {
                        _id: 0,
                        total: 1,
                        present: 1,
                        rate: {
                          $multiply: [{ $divide: ['$present', '$total'] }, 100],
                        },
                      },
                    },
                  ],
                  pendingFees: [
                    {
                      $match: {
                        tenantId,
                        status: { $in: ['pending', 'overdue'] },
                      },
                    },
                    {
                      $group: {
                        _id: null,
                        totalAmount: { $sum: '$amount' },
                        count: { $sum: 1 },
                      },
                    },
                    {
                      $project: {
                        _id: 0,
                        totalAmount: 1,
                        count: 1,
                      },
                    },
                  ],
                  recentActivities: [
                    {
                      $match: {
                        tenantId,
                        timestamp: {
                          $gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
                        },
                      },
                    },
                    {
                      $sort: { timestamp: -1 },
                    },
                    {
                      $limit: 10,
                    },
                    {
                      $project: {
                        action: 1,
                        entityType: 1,
                        timestamp: 1,
                        userId: 1,
                      },
                    },
                  ],
                },
              },
              {
                $project: {
                  studentCount: { $arrayElemAt: ['$studentCount.total', 0] },
                  todayAttendance: { $arrayElemAt: ['$todayAttendance', 0] },
                  pendingFees: { $arrayElemAt: ['$pendingFees', 0] },
                  recentActivities: '$recentActivities',
                  timestamp: new Date(),
                },
              },
            ];
            */
            // Run parallel aggregations on different collections
            const [studentResult, attendanceResult, feeResult] = await Promise.all([
                this.db.collection('students').aggregate([
                    { $match: { tenantId, status: 'active' } },
                    { $count: 'total' }
                ]).toArray(),
                this.db.collection('attendance').aggregate([
                    {
                        $match: {
                            tenantId,
                            date: today,
                        },
                    },
                    {
                        $group: {
                            _id: null,
                            total: { $sum: 1 },
                            present: {
                                $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] },
                            },
                        },
                    },
                ]).toArray(),
                this.db.collection('fees').aggregate([
                    {
                        $match: {
                            tenantId,
                            status: { $in: ['pending', 'overdue'] },
                        },
                    },
                    {
                        $group: {
                            _id: null,
                            totalAmount: { $sum: '$amount' },
                            count: { $sum: 1 },
                        },
                    },
                ]).toArray(),
            ]);
            const result = {
                studentCount: studentResult[0]?.total || 0,
                todayAttendance: {
                    total: attendanceResult[0]?.total || 0,
                    present: attendanceResult[0]?.present || 0,
                    rate: attendanceResult[0]
                        ? ((attendanceResult[0].present / attendanceResult[0].total) * 100).toFixed(2)
                        : 0,
                },
                pendingFees: {
                    totalAmount: feeResult[0]?.totalAmount || 0,
                    count: feeResult[0]?.count || 0,
                },
                timestamp: new Date(),
            };
            const duration = Date.now() - startTime;
            logger_1.performanceLogger.info('Dashboard summary generated', {
                tenantId,
                duration,
            });
            // Cache with short TTL for real-time data
            await this.cache.set('dashboard', tenantId, cacheKey, result, 60);
            return result;
        }
        catch (error) {
            logger_1.logger.error('Error generating dashboard summary:', error);
            throw error;
        }
    }
}
exports.AggregationPipelines = AggregationPipelines;
//# sourceMappingURL=aggregation-pipelines.js.map