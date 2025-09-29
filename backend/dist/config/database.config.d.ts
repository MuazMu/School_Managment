import { MongoClient, Db } from 'mongodb';
import mongoose from 'mongoose';
/**
 * Optimized MongoDB Connection Configuration
 * Implements connection pooling, retry logic, and performance optimizations
 */
export declare class DatabaseConfig {
    private static instance;
    private mongoClient;
    private db;
    private isConnected;
    private readonly connectionOptions;
    private readonly mongooseOptions;
    private constructor();
    static getInstance(): DatabaseConfig;
    /**
     * Connect to MongoDB using native driver for optimal performance
     */
    connectNative(): Promise<Db>;
    /**
     * Connect using Mongoose for ORM capabilities
     */
    connectMongoose(): Promise<typeof mongoose>;
    /**
     * Create critical indexes for performance optimization
     */
    private createCriticalIndexes;
    /**
     * Set up MongoDB connection event listeners for monitoring
     */
    private setupEventListeners;
    /**
     * Set up Mongoose event listeners
     */
    private setupMongooseEventListeners;
    /**
     * Get database instance
     */
    getDb(): Db | null;
    /**
     * Get MongoDB client instance
     */
    getClient(): MongoClient | null;
    /**
     * Close database connections gracefully
     */
    disconnect(): Promise<void>;
    /**
     * Health check for database connection
     */
    healthCheck(): Promise<boolean>;
}
//# sourceMappingURL=database.config.d.ts.map