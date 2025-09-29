import { Db } from 'mongodb';
import { RedisCacheManager } from '../cache/redis-cache';
/**
 * Optimized Aggregation Pipelines for Educational Reports
 * Implements high-performance aggregation with caching
 */
export declare class AggregationPipelines {
    private db;
    private cache;
    constructor(db: Db, cache: RedisCacheManager);
    /**
     * Student Performance Report - Optimized Pipeline
     */
    getStudentPerformanceReport(tenantId: string, studentId: string, academicYear: string): Promise<any>;
    /**
     * Class Performance Analytics - Optimized for large datasets
     */
    getClassPerformanceAnalytics(tenantId: string, classId: string, semester: string): Promise<any>;
    /**
     * Fee Collection Report - Optimized for financial tracking
     */
    getFeeCollectionReport(tenantId: string, startDate: Date, endDate: Date): Promise<any>;
    /**
     * Attendance Analytics Report - Optimized with time-series data
     */
    getAttendanceAnalytics(tenantId: string, classId?: string, month?: number, year?: number): Promise<any>;
    /**
     * Dashboard Summary - Real-time metrics
     */
    getDashboardSummary(tenantId: string): Promise<any>;
}
//# sourceMappingURL=aggregation-pipelines.d.ts.map