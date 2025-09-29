import { RedisOptions } from 'ioredis';
/**
 * Advanced Redis Caching Layer for School Management System
 * Implements multi-tier caching with automatic invalidation
 */
export declare class RedisCacheManager {
    private client;
    private subscriber;
    private publisher;
    private isConnected;
    private readonly cachePrefix;
    private readonly cacheConfig;
    constructor(options?: RedisOptions);
    /**
     * Set up Redis event handlers
     */
    private setupEventHandlers;
    /**
     * Set up cache invalidation pub/sub
     */
    private setupCacheInvalidation;
    /**
     * Generate cache key with tenant isolation
     */
    private generateKey;
    /**
     * Generate hash for complex query caching
     */
    private generateQueryHash;
    /**
     * Set cache with automatic TTL and monitoring
     */
    set(type: keyof typeof this.cacheConfig, tenantId: string, identifier: string, data: any, customTTL?: number): Promise<void>;
    /**
     * Get cache with performance monitoring
     */
    get(type: keyof typeof this.cacheConfig, tenantId: string, identifier: string): Promise<any | null>;
    /**
     * Cache query results with hash-based key
     */
    cacheQuery(type: keyof typeof this.cacheConfig, tenantId: string, query: any, data: any, customTTL?: number): Promise<void>;
    /**
     * Get cached query results
     */
    getCachedQuery(type: keyof typeof this.cacheConfig, tenantId: string, query: any): Promise<any | null>;
    /**
     * Implement cache-aside pattern with loader function
     */
    getOrSet<T>(type: keyof typeof this.cacheConfig, tenantId: string, identifier: string, loader: () => Promise<T>, customTTL?: number): Promise<T>;
    /**
     * Batch get operation for multiple keys
     */
    mget(type: keyof typeof this.cacheConfig, tenantId: string, identifiers: string[]): Promise<Map<string, any>>;
    /**
     * Batch set operation for multiple key-value pairs
     */
    mset(type: keyof typeof this.cacheConfig, tenantId: string, data: Map<string, any>, customTTL?: number): Promise<void>;
    /**
     * Delete cache entry
     */
    delete(type: keyof typeof this.cacheConfig, tenantId: string, identifier: string): Promise<void>;
    /**
     * Invalidate cache by pattern
     */
    invalidatePattern(pattern: string, tenantId?: string): Promise<void>;
    /**
     * Scan keys with pattern (memory efficient)
     */
    private scanKeys;
    /**
     * Publish cache invalidation event
     */
    publishInvalidation(pattern: string, tenantId?: string): Promise<void>;
    /**
     * Implement write-through cache pattern
     */
    writeThrough<T>(type: keyof typeof this.cacheConfig, tenantId: string, identifier: string, data: T, writer: (data: T) => Promise<void>): Promise<void>;
    /**
     * Implement write-behind cache pattern (async write)
     */
    writeBehind<T>(type: keyof typeof this.cacheConfig, tenantId: string, identifier: string, data: T, writer: (data: T) => Promise<void>): Promise<void>;
    /**
     * Get cache statistics
     */
    getStatistics(): Promise<any>;
    /**
     * Parse hit rate from Redis INFO
     */
    private parseHitRate;
    /**
     * Parse connected clients from Redis INFO
     */
    private parseConnectedClients;
    /**
     * Clear all cache (use with caution)
     */
    flushAll(): Promise<void>;
    /**
     * Check if caching is enabled
     */
    private isCacheEnabled;
    /**
     * Warm up cache with frequently accessed data
     */
    warmUp(loader: () => Promise<Map<string, any>>): Promise<void>;
    /**
     * Close Redis connections
     */
    disconnect(): Promise<void>;
}
//# sourceMappingURL=redis-cache.d.ts.map