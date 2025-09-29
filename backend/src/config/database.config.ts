import { MongoClient, MongoClientOptions, Db } from 'mongodb';
import mongoose, { ConnectOptions } from 'mongoose';
import { logger } from '../utils/logger';

/**
 * Optimized MongoDB Connection Configuration
 * Implements connection pooling, retry logic, and performance optimizations
 */
export class DatabaseConfig {
  private static instance: DatabaseConfig;
  private mongoClient: MongoClient | null = null;
  private db: Db | null = null;
  private isConnected: boolean = false;

  // Optimized connection options for production workloads
  private readonly connectionOptions: MongoClientOptions = {
    // Connection Pool Configuration
    maxPoolSize: parseInt(process.env.MONGODB_MAX_POOL_SIZE || '100'),
    minPoolSize: parseInt(process.env.MONGODB_MIN_POOL_SIZE || '10'),
    maxIdleTimeMS: 30000,
    waitQueueTimeoutMS: 5000,

    // Connection Configuration
    serverSelectionTimeoutMS: parseInt(process.env.MONGODB_SERVER_SELECTION_TIMEOUT || '5000'),
    socketTimeoutMS: parseInt(process.env.MONGODB_SOCKET_TIMEOUT || '45000'),
    connectTimeoutMS: 10000,

    // Retry Configuration
    retryWrites: true,
    retryReads: true,

    // Performance Optimizations
    compressors: ['snappy', 'zlib'],
    zlibCompressionLevel: 6,

    // Read/Write Preferences
    w: 'majority',
    journal: true,
    readPreference: 'primaryPreferred',
    readConcern: { level: 'majority' },

    // Monitoring
    monitorCommands: process.env.NODE_ENV === 'development',
    heartbeatFrequencyMS: 10000,
  };

  private readonly mongooseOptions: ConnectOptions = {
    maxPoolSize: parseInt(process.env.MONGODB_MAX_POOL_SIZE || '100'),
    minPoolSize: parseInt(process.env.MONGODB_MIN_POOL_SIZE || '10'),
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    family: 4,
    autoIndex: process.env.NODE_ENV === 'development',
    autoCreate: true,
  };

  private constructor() {}

  public static getInstance(): DatabaseConfig {
    if (!DatabaseConfig.instance) {
      DatabaseConfig.instance = new DatabaseConfig();
    }
    return DatabaseConfig.instance;
  }

  /**
   * Connect to MongoDB using native driver for optimal performance
   */
  public async connectNative(): Promise<Db> {
    if (this.isConnected && this.db) {
      return this.db;
    }

    try {
      const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';

      logger.info('Establishing MongoDB connection with optimized settings...');

      this.mongoClient = new MongoClient(uri, this.connectionOptions);

      // Set up connection event listeners
      this.setupEventListeners();

      await this.mongoClient.connect();

      const dbName = uri.split('/').pop()?.split('?')[0] || 'school_management';
      this.db = this.mongoClient.db(dbName);

      this.isConnected = true;

      // Verify connection
      await this.db.admin().ping();

      logger.info('MongoDB connected successfully with optimized connection pool');

      // Initialize indexes on connection
      await this.createCriticalIndexes();

      return this.db;
    } catch (error) {
      logger.error('MongoDB connection failed:', error);
      throw error;
    }
  }

  /**
   * Connect using Mongoose for ORM capabilities
   */
  public async connectMongoose(): Promise<typeof mongoose> {
    try {
      const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/school_management';

      logger.info('Establishing Mongoose connection...');

      // Set up mongoose event listeners
      this.setupMongooseEventListeners();

      await mongoose.connect(uri, this.mongooseOptions);

      logger.info('Mongoose connected successfully');

      return mongoose;
    } catch (error) {
      logger.error('Mongoose connection failed:', error);
      throw error;
    }
  }

  /**
   * Create critical indexes for performance optimization
   */
  private async createCriticalIndexes(): Promise<void> {
    if (!this.db) return;

    try {
      logger.info('Creating critical performance indexes...');

      // Multi-tenant isolation index
      await this.db.collection('students').createIndex(
        { tenantId: 1, _id: 1 },
        { name: 'tenant_isolation_idx', background: true }
      );

      // Student search optimization
      await this.db.collection('students').createIndex(
        { tenantId: 1, name: 'text', email: 1 },
        { name: 'student_search_idx', background: true }
      );

      // Attendance optimization
      await this.db.collection('attendance').createIndex(
        { tenantId: 1, studentId: 1, date: -1 },
        { name: 'attendance_lookup_idx', background: true }
      );

      // Grade optimization
      await this.db.collection('grades').createIndex(
        { tenantId: 1, studentId: 1, courseId: 1, semester: 1 },
        { name: 'grade_lookup_idx', background: true }
      );

      // Fee tracking optimization
      await this.db.collection('fees').createIndex(
        { tenantId: 1, studentId: 1, status: 1, dueDate: 1 },
        { name: 'fee_tracking_idx', background: true }
      );

      // Time-series optimization for logs
      await this.db.collection('logs').createIndex(
        { createdAt: 1 },
        { expireAfterSeconds: 2592000, background: true } // 30 days TTL
      );

      logger.info('Critical indexes created successfully');
    } catch (error) {
      logger.error('Error creating indexes:', error);
    }
  }

  /**
   * Set up MongoDB connection event listeners for monitoring
   */
  private setupEventListeners(): void {
    if (!this.mongoClient) return;

    this.mongoClient.on('serverOpening', () => {
      logger.debug('MongoDB server connection opened');
    });

    this.mongoClient.on('serverClosed', () => {
      logger.warn('MongoDB server connection closed');
    });

    this.mongoClient.on('error', (error) => {
      logger.error('MongoDB connection error:', error);
    });

    this.mongoClient.on('timeout', () => {
      logger.error('MongoDB connection timeout');
    });

    this.mongoClient.on('close', () => {
      logger.info('MongoDB connection closed');
      this.isConnected = false;
    });
  }

  /**
   * Set up Mongoose event listeners
   */
  private setupMongooseEventListeners(): void {
    mongoose.connection.on('connected', () => {
      logger.info('Mongoose connected to MongoDB');
    });

    mongoose.connection.on('error', (err) => {
      logger.error('Mongoose connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('Mongoose disconnected from MongoDB');
    });

    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      logger.info('Mongoose connection closed through app termination');
      process.exit(0);
    });
  }

  /**
   * Get database instance
   */
  public getDb(): Db | null {
    return this.db;
  }

  /**
   * Get MongoDB client instance
   */
  public getClient(): MongoClient | null {
    return this.mongoClient;
  }

  /**
   * Close database connections gracefully
   */
  public async disconnect(): Promise<void> {
    try {
      if (this.mongoClient) {
        await this.mongoClient.close();
        logger.info('MongoDB connection closed gracefully');
      }

      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
        logger.info('Mongoose connection closed gracefully');
      }

      this.isConnected = false;
      this.db = null;
      this.mongoClient = null;
    } catch (error) {
      logger.error('Error closing database connections:', error);
      throw error;
    }
  }

  /**
   * Health check for database connection
   */
  public async healthCheck(): Promise<boolean> {
    try {
      if (this.db) {
        await this.db.admin().ping();
        return true;
      }
      return false;
    } catch (error) {
      logger.error('Database health check failed:', error);
      return false;
    }
  }
}