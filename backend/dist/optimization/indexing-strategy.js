"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IndexingStrategy = void 0;
const logger_1 = require("../utils/logger");
/**
 * Comprehensive Indexing Strategy for School Management System
 * Optimized for multi-tenant architecture and educational operations
 */
class IndexingStrategy {
    db;
    constructor(db) {
        this.db = db;
    }
    /**
     * Define all indexes with their optimization strategies
     */
    indexDefinitions = {
        // Students Collection Indexes
        students: [
            {
                key: { tenantId: 1, _id: 1 },
                name: 'tenant_primary_idx',
                background: true,
                comment: 'Primary multi-tenant isolation index',
            },
            {
                key: { tenantId: 1, studentId: 1 },
                name: 'student_lookup_idx',
                unique: true,
                background: true,
                comment: 'Unique student ID per tenant',
            },
            {
                key: { tenantId: 1, email: 1 },
                name: 'email_unique_idx',
                unique: true,
                sparse: true,
                background: true,
                comment: 'Unique email per tenant',
            },
            {
                key: {
                    tenantId: 1,
                    firstName: 'text',
                    lastName: 'text',
                    email: 'text'
                },
                name: 'student_search_idx',
                background: true,
                weights: { firstName: 10, lastName: 10, email: 5 },
                comment: 'Full-text search for students',
            },
            {
                key: { tenantId: 1, classId: 1, section: 1, rollNumber: 1 },
                name: 'class_roster_idx',
                background: true,
                comment: 'Class-wise student listing optimization',
            },
            {
                key: { tenantId: 1, status: 1, admissionDate: -1 },
                name: 'student_status_idx',
                background: true,
                partialFilterExpression: { status: { $in: ['active', 'inactive'] } },
                comment: 'Active student filtering',
            },
            {
                key: { tenantId: 1, 'parents.phone': 1 },
                name: 'parent_phone_idx',
                background: true,
                sparse: true,
                comment: 'Parent contact lookup',
            },
        ],
        // Attendance Collection Indexes
        attendance: [
            {
                key: { tenantId: 1, studentId: 1, date: -1 },
                name: 'attendance_lookup_idx',
                background: true,
                comment: 'Student attendance history',
            },
            {
                key: { tenantId: 1, classId: 1, date: -1 },
                name: 'class_attendance_idx',
                background: true,
                comment: 'Class-wise attendance reports',
            },
            {
                key: { tenantId: 1, date: -1, status: 1 },
                name: 'daily_attendance_idx',
                background: true,
                comment: 'Daily attendance summary',
            },
            {
                key: { tenantId: 1, studentId: 1, month: 1, year: 1 },
                name: 'monthly_attendance_idx',
                background: true,
                comment: 'Monthly attendance aggregation',
            },
            {
                key: { tenantId: 1, academicYear: 1, studentId: 1 },
                name: 'yearly_attendance_idx',
                background: true,
                comment: 'Academic year attendance tracking',
            },
        ],
        // Grades Collection Indexes
        grades: [
            {
                key: { tenantId: 1, studentId: 1, courseId: 1, semester: 1 },
                name: 'grade_lookup_idx',
                unique: true,
                background: true,
                comment: 'Unique grade per student-course-semester',
            },
            {
                key: { tenantId: 1, studentId: 1, academicYear: 1 },
                name: 'student_transcript_idx',
                background: true,
                comment: 'Student transcript generation',
            },
            {
                key: { tenantId: 1, courseId: 1, semester: 1 },
                name: 'course_grades_idx',
                background: true,
                comment: 'Course-wise grade analysis',
            },
            {
                key: { tenantId: 1, studentId: 1, finalGrade: 1 },
                name: 'performance_analysis_idx',
                background: true,
                comment: 'Student performance tracking',
            },
            {
                key: { tenantId: 1, classId: 1, examType: 1, subject: 1 },
                name: 'class_results_idx',
                background: true,
                comment: 'Class-wise result compilation',
            },
        ],
        // Fees Collection Indexes
        fees: [
            {
                key: { tenantId: 1, studentId: 1, academicYear: 1, feeType: 1 },
                name: 'fee_lookup_idx',
                background: true,
                comment: 'Student fee records lookup',
            },
            {
                key: { tenantId: 1, status: 1, dueDate: 1 },
                name: 'pending_fees_idx',
                background: true,
                partialFilterExpression: { status: { $in: ['pending', 'overdue'] } },
                comment: 'Pending fee tracking',
            },
            {
                key: { tenantId: 1, studentId: 1, paymentDate: -1 },
                name: 'payment_history_idx',
                background: true,
                comment: 'Payment history tracking',
            },
            {
                key: { tenantId: 1, receiptNumber: 1 },
                name: 'receipt_lookup_idx',
                unique: true,
                sparse: true,
                background: true,
                comment: 'Receipt number lookup',
            },
            {
                key: { tenantId: 1, classId: 1, feeType: 1, status: 1 },
                name: 'class_fee_summary_idx',
                background: true,
                comment: 'Class-wise fee collection summary',
            },
        ],
        // Teachers Collection Indexes
        teachers: [
            {
                key: { tenantId: 1, employeeId: 1 },
                name: 'teacher_lookup_idx',
                unique: true,
                background: true,
                comment: 'Unique teacher ID per tenant',
            },
            {
                key: { tenantId: 1, email: 1 },
                name: 'teacher_email_idx',
                unique: true,
                background: true,
                comment: 'Teacher email lookup',
            },
            {
                key: { tenantId: 1, department: 1, status: 1 },
                name: 'department_idx',
                background: true,
                comment: 'Department-wise teacher listing',
            },
            {
                key: { tenantId: 1, subjects: 1 },
                name: 'subject_teacher_idx',
                background: true,
                comment: 'Subject-teacher mapping',
            },
        ],
        // Classes Collection Indexes
        classes: [
            {
                key: { tenantId: 1, classId: 1 },
                name: 'class_lookup_idx',
                unique: true,
                background: true,
                comment: 'Unique class ID per tenant',
            },
            {
                key: { tenantId: 1, grade: 1, section: 1 },
                name: 'grade_section_idx',
                background: true,
                comment: 'Grade and section lookup',
            },
            {
                key: { tenantId: 1, academicYear: 1, status: 1 },
                name: 'academic_year_idx',
                background: true,
                comment: 'Academic year class listing',
            },
            {
                key: { tenantId: 1, classTeacherId: 1 },
                name: 'class_teacher_idx',
                background: true,
                comment: 'Class teacher assignment',
            },
        ],
        // Timetable Collection Indexes
        timetable: [
            {
                key: { tenantId: 1, classId: 1, dayOfWeek: 1, period: 1 },
                name: 'class_schedule_idx',
                unique: true,
                background: true,
                comment: 'Class timetable lookup',
            },
            {
                key: { tenantId: 1, teacherId: 1, dayOfWeek: 1, period: 1 },
                name: 'teacher_schedule_idx',
                background: true,
                comment: 'Teacher schedule lookup',
            },
            {
                key: { tenantId: 1, roomId: 1, dayOfWeek: 1, period: 1 },
                name: 'room_schedule_idx',
                background: true,
                comment: 'Room allocation tracking',
            },
        ],
        // Events Collection Indexes
        events: [
            {
                key: { tenantId: 1, eventDate: 1 },
                name: 'event_calendar_idx',
                background: true,
                comment: 'Calendar event listing',
            },
            {
                key: { tenantId: 1, eventType: 1, status: 1 },
                name: 'event_type_idx',
                background: true,
                comment: 'Event type filtering',
            },
            {
                key: { tenantId: 1, participants: 1 },
                name: 'event_participants_idx',
                background: true,
                comment: 'Participant lookup',
            },
        ],
        // Notifications Collection Indexes
        notifications: [
            {
                key: { tenantId: 1, recipientId: 1, createdAt: -1 },
                name: 'recipient_notifications_idx',
                background: true,
                comment: 'User notification feed',
            },
            {
                key: { tenantId: 1, recipientId: 1, isRead: 1 },
                name: 'unread_notifications_idx',
                background: true,
                partialFilterExpression: { isRead: false },
                comment: 'Unread notification count',
            },
            {
                key: { createdAt: 1 },
                name: 'notification_ttl_idx',
                expireAfterSeconds: 2592000, // 30 days
                background: true,
                comment: 'Auto-delete old notifications',
            },
        ],
        // Audit Logs Collection Indexes
        auditLogs: [
            {
                key: { tenantId: 1, timestamp: -1 },
                name: 'audit_time_idx',
                background: true,
                comment: 'Audit trail by time',
            },
            {
                key: { tenantId: 1, userId: 1, action: 1, timestamp: -1 },
                name: 'user_activity_idx',
                background: true,
                comment: 'User activity tracking',
            },
            {
                key: { tenantId: 1, entityType: 1, entityId: 1, timestamp: -1 },
                name: 'entity_history_idx',
                background: true,
                comment: 'Entity change history',
            },
            {
                key: { timestamp: 1 },
                name: 'audit_ttl_idx',
                expireAfterSeconds: 7776000, // 90 days
                background: true,
                comment: 'Auto-archive old audit logs',
            },
        ],
    };
    /**
     * Create all indexes with performance monitoring
     */
    async createAllIndexes() {
        logger_1.logger.info('Starting comprehensive index creation...');
        const startTime = Date.now();
        const results = [];
        for (const [collectionName, indexes] of Object.entries(this.indexDefinitions)) {
            try {
                const collectionStartTime = Date.now();
                const collection = this.db.collection(collectionName);
                // Check existing indexes
                const existingIndexes = await collection.listIndexes().toArray();
                const existingIndexNames = new Set(existingIndexes.map(idx => idx.name));
                // Create new indexes
                const indexesToCreate = indexes.filter(idx => !existingIndexNames.has(idx.name));
                if (indexesToCreate.length > 0) {
                    logger_1.logger.info(`Creating ${indexesToCreate.length} indexes for ${collectionName}`);
                    await collection.createIndexes(indexesToCreate);
                    const duration = Date.now() - collectionStartTime;
                    logger_1.performanceLogger.info(`Indexes created for ${collectionName}`, {
                        collection: collectionName,
                        indexCount: indexesToCreate.length,
                        duration,
                    });
                    results.push({
                        collection: collectionName,
                        created: indexesToCreate.length,
                        duration,
                    });
                }
                else {
                    logger_1.logger.info(`All indexes already exist for ${collectionName}`);
                }
            }
            catch (error) {
                logger_1.logger.error(`Error creating indexes for ${collectionName}:`, error);
            }
        }
        const totalDuration = Date.now() - startTime;
        logger_1.logger.info('Index creation completed', {
            totalDuration,
            results,
        });
    }
    /**
     * Analyze index usage and provide optimization recommendations
     */
    async analyzeIndexUsage(collectionName) {
        try {
            const collection = this.db.collection(collectionName);
            // Get index statistics
            const stats = await collection.aggregate([
                { $indexStats: {} }
            ]).toArray();
            // Analyze usage patterns
            const analysis = stats.map(stat => ({
                name: stat.name,
                usageCount: stat.accesses.ops,
                lastUsed: stat.accesses.since,
                recommendation: this.getIndexRecommendation(stat),
            }));
            return {
                collection: collectionName,
                indexes: analysis,
                recommendations: this.generateOptimizationRecommendations(analysis),
            };
        }
        catch (error) {
            logger_1.logger.error(`Error analyzing index usage for ${collectionName}:`, error);
            throw error;
        }
    }
    /**
     * Get recommendation for a specific index based on usage
     */
    getIndexRecommendation(stat) {
        const daysSinceLastUse = (Date.now() - new Date(stat.accesses.since).getTime()) / (1000 * 60 * 60 * 24);
        if (stat.accesses.ops === 0) {
            return 'UNUSED - Consider removing if not critical';
        }
        else if (daysSinceLastUse > 30) {
            return 'RARELY_USED - Monitor for potential removal';
        }
        else if (stat.accesses.ops > 10000) {
            return 'HEAVILY_USED - Critical for performance';
        }
        else {
            return 'MODERATE_USE - Keep monitoring';
        }
    }
    /**
     * Generate optimization recommendations based on index analysis
     */
    generateOptimizationRecommendations(analysis) {
        const recommendations = [];
        const unusedIndexes = analysis.filter(idx => idx.usageCount === 0);
        if (unusedIndexes.length > 0) {
            recommendations.push(`Found ${unusedIndexes.length} unused indexes that could be removed to improve write performance`);
        }
        const heavilyUsedIndexes = analysis.filter(idx => idx.usageCount > 10000);
        if (heavilyUsedIndexes.length > 0) {
            recommendations.push(`${heavilyUsedIndexes.length} indexes are heavily used - ensure they are optimized for query patterns`);
        }
        return recommendations;
    }
    /**
     * Rebuild indexes for better performance
     */
    async rebuildIndexes(collectionName) {
        try {
            logger_1.logger.info(`Rebuilding indexes for ${collectionName}...`);
            await this.db.command({ reIndex: collectionName });
            logger_1.logger.info(`Indexes rebuilt successfully for ${collectionName}`);
        }
        catch (error) {
            logger_1.logger.error(`Error rebuilding indexes for ${collectionName}:`, error);
            throw error;
        }
    }
    /**
     * Get index statistics for monitoring
     */
    async getIndexStatistics() {
        const stats = {};
        for (const collectionName of Object.keys(this.indexDefinitions)) {
            try {
                const collection = this.db.collection(collectionName);
                const indexes = await collection.listIndexes().toArray();
                stats[collectionName] = {
                    count: indexes.length,
                    totalSize: indexes.reduce((sum, idx) => sum + (idx.size || 0), 0),
                    indexes: indexes.map(idx => ({
                        name: idx.name,
                        keys: idx.key,
                        unique: idx.unique || false,
                        sparse: idx.sparse || false,
                        partial: !!idx.partialFilterExpression,
                    })),
                };
            }
            catch (error) {
                logger_1.logger.error(`Error getting index stats for ${collectionName}:`, error);
            }
        }
        return stats;
    }
}
exports.IndexingStrategy = IndexingStrategy;
//# sourceMappingURL=indexing-strategy.js.map