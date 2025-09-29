import Redis, { Redis as RedisClient, RedisOptions } from 'ioredis';
import { logger, performanceLogger } from '../utils/logger';
import crypto from 'crypto';

/**
 * Advanced Redis Caching Layer for School Management System
 * Implements multi-tier caching with automatic invalidation
 */
export class RedisCacheManager {
  private client: RedisClient;
  private subscriber: RedisClient;
  private publisher: RedisClient;
  private isConnected: boolean = false;
  // private readonly defaultTTL: number = 3600; // 1 hour - unused for now
  private readonly cachePrefix = 'school:';

  // Cache configuration for different data types
  private readonly cacheConfig = {
    student: { ttl: 3600, prefix: 'student:' },
    attendance: { ttl: 1800, prefix: 'attendance:' },
    grades: { ttl: 7200, prefix: 'grades:' },
    fees: { ttl: 3600, prefix: 'fees:' },
    reports: { ttl: 300, prefix: 'reports:' },
    dashboard: { ttl: 60, prefix: 'dashboard:' },
    search: { ttl: 600, prefix: 'search:' },
    aggregation: { ttl: 1800, prefix: 'agg:' },
  };

  constructor(options?: RedisOptions) {
    const defaultOptions: RedisOptions = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0'),
      retryStrategy: (times: number) => Math.min(times * 50, 2000),
      enableReadyCheck: true,
      maxRetriesPerRequest: 3,
      lazyConnect: false,
      keepAlive: 30000,
      connectTimeout: 10000,
      commandTimeout: 5000,
      enableOfflineQueue: true,
    };

    this.client = new Redis({ ...defaultOptions, ...options });
    this.subscriber = new Redis({ ...defaultOptions, ...options });
    this.publisher = new Redis({ ...defaultOptions, ...options });

    this.setupEventHandlers();
    this.setupCacheInvalidation();
  }

  /**
   * Set up Redis event handlers
   */
  private setupEventHandlers(): void {
    this.client.on('connect', () => {
      logger.info('Redis client connected');
      this.isConnected = true;
    });

    this.client.on('ready', () => {
      logger.info('Redis client ready');
    });

    this.client.on('error', (error) => {
      logger.error('Redis client error:', error);
      this.isConnected = false;
    });

    this.client.on('close', () => {
      logger.warn('Redis connection closed');
      this.isConnected = false;
    });

    this.client.on('reconnecting', () => {
      logger.info('Redis client reconnecting...');
    });
  }

  /**
   * Set up cache invalidation pub/sub
   */
  private setupCacheInvalidation(): void {
    this.subscriber.subscribe('cache:invalidate');

    this.subscriber.on('message', async (channel, message) => {
      if (channel === 'cache:invalidate') {
        try {
          const { pattern, tenantId } = JSON.parse(message);
          await this.invalidatePattern(pattern, tenantId);
        } catch (error) {
          logger.error('Error processing cache invalidation message:', error);
        }
      }
    });
  }

  /**
   * Generate cache key with tenant isolation
   */
  private generateKey(type: keyof typeof this.cacheConfig, tenantId: string, identifier: string): string {
    const config = this.cacheConfig[type];
    return `${this.cachePrefix}${tenantId}:${config.prefix}${identifier}`;
  }

  /**
   * Generate hash for complex query caching
   */
  private generateQueryHash(query: any): string {
    const queryString = JSON.stringify(query);
    return crypto.createHash('md5').update(queryString).digest('hex');
  }

  /**
   * Set cache with automatic TTL and monitoring
   */
  public async set(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    identifier: string,
    data: any,
    customTTL?: number
  ): Promise<void> {
    if (!this.isConnected || !this.isCacheEnabled()) return;

    const startTime = Date.now();

    try {
      const key = this.generateKey(type, tenantId, identifier);
      const ttl = customTTL || this.cacheConfig[type].ttl;
      const serializedData = JSON.stringify(data);

      await this.client.setex(key, ttl, serializedData);

      const duration = Date.now() - startTime;
      performanceLogger.info('Cache SET operation', {
        type,
        key,
        size: serializedData.length,
        ttl,
        duration,
      });
    } catch (error) {
      logger.error('Cache SET error:', error);
    }
  }

  /**
   * Get cache with performance monitoring
   */
  public async get(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    identifier: string
  ): Promise<any | null> {
    if (!this.isConnected || !this.isCacheEnabled()) return null;

    const startTime = Date.now();

    try {
      const key = this.generateKey(type, tenantId, identifier);
      const data = await this.client.get(key);

      const duration = Date.now() - startTime;
      const hit = data !== null;

      performanceLogger.info('Cache GET operation', {
        type,
        key,
        hit,
        duration,
      });

      if (data) {
        // Update TTL on access (sliding expiration)
        await this.client.expire(key, this.cacheConfig[type].ttl);
        return JSON.parse(data);
      }

      return null;
    } catch (error) {
      logger.error('Cache GET error:', error);
      return null;
    }
  }

  /**
   * Cache query results with hash-based key
   */
  public async cacheQuery(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    query: any,
    data: any,
    customTTL?: number
  ): Promise<void> {
    const queryHash = this.generateQueryHash({ tenantId, query });
    await this.set(type, tenantId, `query:${queryHash}`, data, customTTL);
  }

  /**
   * Get cached query results
   */
  public async getCachedQuery(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    query: any
  ): Promise<any | null> {
    const queryHash = this.generateQueryHash({ tenantId, query });
    return await this.get(type, tenantId, `query:${queryHash}`);
  }

  /**
   * Implement cache-aside pattern with loader function
   */
  public async getOrSet<T>(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    identifier: string,
    loader: () => Promise<T>,
    customTTL?: number
  ): Promise<T> {
    // Try to get from cache first
    const cached = await this.get(type, tenantId, identifier);
    if (cached !== null) {
      return cached;
    }

    // Load data if not in cache
    const data = await loader();

    // Cache the loaded data
    await this.set(type, tenantId, identifier, data, customTTL);

    return data;
  }

  /**
   * Batch get operation for multiple keys
   */
  public async mget(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    identifiers: string[]
  ): Promise<Map<string, any>> {
    if (!this.isConnected || !this.isCacheEnabled()) return new Map();

    const startTime = Date.now();
    const result = new Map<string, any>();

    try {
      const keys = identifiers.map(id => this.generateKey(type, tenantId, id));
      const values = await this.client.mget(...keys);

      identifiers.forEach((id, index) => {
        const value = values[index];
        if (value) {
          result.set(id, JSON.parse(value));
        }
      });

      const duration = Date.now() - startTime;
      performanceLogger.info('Cache MGET operation', {
        type,
        count: identifiers.length,
        hits: result.size,
        duration,
      });
    } catch (error) {
      logger.error('Cache MGET error:', error);
    }

    return result;
  }

  /**
   * Batch set operation for multiple key-value pairs
   */
  public async mset(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    data: Map<string, any>,
    customTTL?: number
  ): Promise<void> {
    if (!this.isConnected || !this.isCacheEnabled()) return;

    const startTime = Date.now();
    const ttl = customTTL || this.cacheConfig[type].ttl;

    try {
      const pipeline = this.client.pipeline();

      data.forEach((value, identifier) => {
        const key = this.generateKey(type, tenantId, identifier);
        pipeline.setex(key, ttl, JSON.stringify(value));
      });

      await pipeline.exec();

      const duration = Date.now() - startTime;
      performanceLogger.info('Cache MSET operation', {
        type,
        count: data.size,
        ttl,
        duration,
      });
    } catch (error) {
      logger.error('Cache MSET error:', error);
    }
  }

  /**
   * Delete cache entry
   */
  public async delete(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    identifier: string
  ): Promise<void> {
    if (!this.isConnected) return;

    try {
      const key = this.generateKey(type, tenantId, identifier);
      await this.client.del(key);

      logger.debug(`Cache deleted: ${key}`);
    } catch (error) {
      logger.error('Cache DELETE error:', error);
    }
  }

  /**
   * Invalidate cache by pattern
   */
  public async invalidatePattern(pattern: string, tenantId?: string): Promise<void> {
    if (!this.isConnected) return;

    try {
      const searchPattern = tenantId
        ? `${this.cachePrefix}${tenantId}:${pattern}*`
        : `${this.cachePrefix}*${pattern}*`;

      const keys = await this.scanKeys(searchPattern);

      if (keys.length > 0) {
        await this.client.del(...keys);
        logger.info(`Invalidated ${keys.length} cache entries matching pattern: ${pattern}`);
      }
    } catch (error) {
      logger.error('Cache pattern invalidation error:', error);
    }
  }

  /**
   * Scan keys with pattern (memory efficient)
   */
  private async scanKeys(pattern: string): Promise<string[]> {
    const keys: string[] = [];
    let cursor = '0';

    do {
      const [newCursor, foundKeys] = await this.client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100
      );
      cursor = newCursor;
      keys.push(...foundKeys);
    } while (cursor !== '0');

    return keys;
  }

  /**
   * Publish cache invalidation event
   */
  public async publishInvalidation(pattern: string, tenantId?: string): Promise<void> {
    try {
      await this.publisher.publish(
        'cache:invalidate',
        JSON.stringify({ pattern, tenantId })
      );
    } catch (error) {
      logger.error('Error publishing cache invalidation:', error);
    }
  }

  /**
   * Implement write-through cache pattern
   */
  public async writeThrough<T>(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    identifier: string,
    data: T,
    writer: (data: T) => Promise<void>
  ): Promise<void> {
    // Write to database first
    await writer(data);

    // Then update cache
    await this.set(type, tenantId, identifier, data);
  }

  /**
   * Implement write-behind cache pattern (async write)
   */
  public async writeBehind<T>(
    type: keyof typeof this.cacheConfig,
    tenantId: string,
    identifier: string,
    data: T,
    writer: (data: T) => Promise<void>
  ): Promise<void> {
    // Update cache immediately
    await this.set(type, tenantId, identifier, data);

    // Schedule async write to database
    setImmediate(async () => {
      try {
        await writer(data);
      } catch (error) {
        logger.error('Write-behind database write failed:', error);
        // Invalidate cache on write failure
        await this.delete(type, tenantId, identifier);
      }
    });
  }

  /**
   * Get cache statistics
   */
  public async getStatistics(): Promise<any> {
    if (!this.isConnected) {
      return { connected: false };
    }

    try {
      const info = await this.client.info('stats');
      const dbSize = await this.client.dbsize();

      const stats = {
        connected: true,
        totalKeys: dbSize,
        memoryUsage: await this.client.info('memory'),
        hitRate: this.parseHitRate(info),
        connectedClients: this.parseConnectedClients(info),
      };

      return stats;
    } catch (error) {
      logger.error('Error getting cache statistics:', error);
      return { connected: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  /**
   * Parse hit rate from Redis INFO
   */
  private parseHitRate(info: string): number {
    const hits = parseInt(info.match(/keyspace_hits:(\d+)/)?.[1] || '0');
    const misses = parseInt(info.match(/keyspace_misses:(\d+)/)?.[1] || '0');
    const total = hits + misses;

    return total > 0 ? (hits / total) * 100 : 0;
  }

  /**
   * Parse connected clients from Redis INFO
   */
  private parseConnectedClients(info: string): number {
    return parseInt(info.match(/connected_clients:(\d+)/)?.[1] || '0');
  }

  /**
   * Clear all cache (use with caution)
   */
  public async flushAll(): Promise<void> {
    if (!this.isConnected) return;

    try {
      await this.client.flushdb();
      logger.warn('All cache entries cleared');
    } catch (error) {
      logger.error('Error flushing cache:', error);
    }
  }

  /**
   * Check if caching is enabled
   */
  private isCacheEnabled(): boolean {
    return process.env.CACHE_ENABLED !== 'false';
  }

  /**
   * Warm up cache with frequently accessed data
   */
  public async warmUp(loader: () => Promise<Map<string, any>>): Promise<void> {
    try {
      logger.info('Starting cache warm-up...');
      const startTime = Date.now();

      const data = await loader();
      let count = 0;

      for (const [key, value] of data) {
        const [type, tenantId, identifier] = key.split(':');
        await this.set(type as any, tenantId, identifier, value);
        count++;
      }

      const duration = Date.now() - startTime;
      logger.info(`Cache warm-up completed: ${count} entries in ${duration}ms`);
    } catch (error) {
      logger.error('Cache warm-up error:', error);
    }
  }

  /**
   * Close Redis connections
   */
  public async disconnect(): Promise<void> {
    try {
      await this.client.quit();
      await this.subscriber.quit();
      await this.publisher.quit();
      logger.info('Redis connections closed');
    } catch (error) {
      logger.error('Error closing Redis connections:', error);
    }
  }
}