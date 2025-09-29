import { Db } from 'mongodb';
/**
 * Comprehensive Indexing Strategy for School Management System
 * Optimized for multi-tenant architecture and educational operations
 */
export declare class IndexingStrategy {
    private db;
    constructor(db: Db);
    /**
     * Define all indexes with their optimization strategies
     */
    private readonly indexDefinitions;
    /**
     * Create all indexes with performance monitoring
     */
    createAllIndexes(): Promise<void>;
    /**
     * Analyze index usage and provide optimization recommendations
     */
    analyzeIndexUsage(collectionName: string): Promise<any>;
    /**
     * Get recommendation for a specific index based on usage
     */
    private getIndexRecommendation;
    /**
     * Generate optimization recommendations based on index analysis
     */
    private generateOptimizationRecommendations;
    /**
     * Rebuild indexes for better performance
     */
    rebuildIndexes(collectionName: string): Promise<void>;
    /**
     * Get index statistics for monitoring
     */
    getIndexStatistics(): Promise<any>;
}
//# sourceMappingURL=indexing-strategy.d.ts.map