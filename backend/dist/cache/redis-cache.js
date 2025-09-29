"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisCacheManager = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
const logger_1 = require("../utils/logger");
const crypto_1 = __importDefault(require("crypto"));
/**
 * Advanced Redis Caching Layer for School Management System
 * Implements multi-tier caching with automatic invalidation
 */
class RedisCacheManager {
    client;
    subscriber;
    publisher;
    isConnected = false;
    // private readonly defaultTTL: number = 3600; // 1 hour - unused for now
    cachePrefix = 'school:';
    // Cache configuration for different data types
    cacheConfig = {
        student: { ttl: 3600, prefix: 'student:' },
        attendance: { ttl: 1800, prefix: 'attendance:' },
        grades: { ttl: 7200, prefix: 'grades:' },
        fees: { ttl: 3600, prefix: 'fees:' },
        reports: { ttl: 300, prefix: 'reports:' },
        dashboard: { ttl: 60, prefix: 'dashboard:' },
        search: { ttl: 600, prefix: 'search:' },
        aggregation: { ttl: 1800, prefix: 'agg:' },
    };
    constructor(options) {
        const defaultOptions = {
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
            password: process.env.REDIS_PASSWORD,
            db: parseInt(process.env.REDIS_DB || '0'),
            retryStrategy: (times) => Math.min(times * 50, 2000),
            enableReadyCheck: true,
            maxRetriesPerRequest: 3,
            lazyConnect: false,
            keepAlive: 30000,
            connectTimeout: 10000,
            commandTimeout: 5000,
            enableOfflineQueue: true,
        };
        this.client = new ioredis_1.default({ ...defaultOptions, ...options });
        this.subscriber = new ioredis_1.default({ ...defaultOptions, ...options });
        this.publisher = new ioredis_1.default({ ...defaultOptions, ...options });
        this.setupEventHandlers();
        this.setupCacheInvalidation();
    }
    /**
     * Set up Redis event handlers
     */
    setupEventHandlers() {
        this.client.on('connect', () => {
            logger_1.logger.info('Redis client connected');
            this.isConnected = true;
        });
        this.client.on('ready', () => {
            logger_1.logger.info('Redis client ready');
        });
        this.client.on('error', (error) => {
            logger_1.logger.error('Redis client error:', error);
            this.isConnected = false;
        });
        this.client.on('close', () => {
            logger_1.logger.warn('Redis connection closed');
            this.isConnected = false;
        });
        this.client.on('reconnecting', () => {
            logger_1.logger.info('Redis client reconnecting...');
        });
    }
    /**
     * Set up cache invalidation pub/sub
     */
    setupCacheInvalidation() {
        this.subscriber.subscribe('cache:invalidate');
        this.subscriber.on('message', async (channel, message) => {
            if (channel === 'cache:invalidate') {
                try {
                    const { pattern, tenantId } = JSON.parse(message);
                    await this.invalidatePattern(pattern, tenantId);
                }
                catch (error) {
                    logger_1.logger.error('Error processing cache invalidation message:', error);
                }
            }
        });
    }
    /**
     * Generate cache key with tenant isolation
     */
    generateKey(type, tenantId, identifier) {
        const config = this.cacheConfig[type];
        return `${this.cachePrefix}${tenantId}:${config.prefix}${identifier}`;
    }
    /**
     * Generate hash for complex query caching
     */
    generateQueryHash(query) {
        const queryString = JSON.stringify(query);
        return crypto_1.default.createHash('md5').update(queryString).digest('hex');
    }
    /**
     * Set cache with automatic TTL and monitoring
     */
    async set(type, tenantId, identifier, data, customTTL) {
        if (!this.isConnected || !this.isCacheEnabled())
            return;
        const startTime = Date.now();
        try {
            const key = this.generateKey(type, tenantId, identifier);
            const ttl = customTTL || this.cacheConfig[type].ttl;
            const serializedData = JSON.stringify(data);
            await this.client.setex(key, ttl, serializedData);
            const duration = Date.now() - startTime;
            logger_1.performanceLogger.info('Cache SET operation', {
                type,
                key,
                size: serializedData.length,
                ttl,
                duration,
            });
        }
        catch (error) {
            logger_1.logger.error('Cache SET error:', error);
        }
    }
    /**
     * Get cache with performance monitoring
     */
    async get(type, tenantId, identifier) {
        if (!this.isConnected || !this.isCacheEnabled())
            return null;
        const startTime = Date.now();
        try {
            const key = this.generateKey(type, tenantId, identifier);
            const data = await this.client.get(key);
            const duration = Date.now() - startTime;
            const hit = data !== null;
            logger_1.performanceLogger.info('Cache GET operation', {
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
        }
        catch (error) {
            logger_1.logger.error('Cache GET error:', error);
            return null;
        }
    }
    /**
     * Cache query results with hash-based key
     */
    async cacheQuery(type, tenantId, query, data, customTTL) {
        const queryHash = this.generateQueryHash({ tenantId, query });
        await this.set(type, tenantId, `query:${queryHash}`, data, customTTL);
    }
    /**
     * Get cached query results
     */
    async getCachedQuery(type, tenantId, query) {
        const queryHash = this.generateQueryHash({ tenantId, query });
        return await this.get(type, tenantId, `query:${queryHash}`);
    }
    /**
     * Implement cache-aside pattern with loader function
     */
    async getOrSet(type, tenantId, identifier, loader, customTTL) {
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
    async mget(type, tenantId, identifiers) {
        if (!this.isConnected || !this.isCacheEnabled())
            return new Map();
        const startTime = Date.now();
        const result = new Map();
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
            logger_1.performanceLogger.info('Cache MGET operation', {
                type,
                count: identifiers.length,
                hits: result.size,
                duration,
            });
        }
        catch (error) {
            logger_1.logger.error('Cache MGET error:', error);
        }
        return result;
    }
    /**
     * Batch set operation for multiple key-value pairs
     */
    async mset(type, tenantId, data, customTTL) {
        if (!this.isConnected || !this.isCacheEnabled())
            return;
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
            logger_1.performanceLogger.info('Cache MSET operation', {
                type,
                count: data.size,
                ttl,
                duration,
            });
        }
        catch (error) {
            logger_1.logger.error('Cache MSET error:', error);
        }
    }
    /**
     * Delete cache entry
     */
    async delete(type, tenantId, identifier) {
        if (!this.isConnected)
            return;
        try {
            const key = this.generateKey(type, tenantId, identifier);
            await this.client.del(key);
            logger_1.logger.debug(`Cache deleted: ${key}`);
        }
        catch (error) {
            logger_1.logger.error('Cache DELETE error:', error);
        }
    }
    /**
     * Invalidate cache by pattern
     */
    async invalidatePattern(pattern, tenantId) {
        if (!this.isConnected)
            return;
        try {
            const searchPattern = tenantId
                ? `${this.cachePrefix}${tenantId}:${pattern}*`
                : `${this.cachePrefix}*${pattern}*`;
            const keys = await this.scanKeys(searchPattern);
            if (keys.length > 0) {
                await this.client.del(...keys);
                logger_1.logger.info(`Invalidated ${keys.length} cache entries matching pattern: ${pattern}`);
            }
        }
        catch (error) {
            logger_1.logger.error('Cache pattern invalidation error:', error);
        }
    }
    /**
     * Scan keys with pattern (memory efficient)
     */
    async scanKeys(pattern) {
        const keys = [];
        let cursor = '0';
        do {
            const [newCursor, foundKeys] = await this.client.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
            cursor = newCursor;
            keys.push(...foundKeys);
        } while (cursor !== '0');
        return keys;
    }
    /**
     * Publish cache invalidation event
     */
    async publishInvalidation(pattern, tenantId) {
        try {
            await this.publisher.publish('cache:invalidate', JSON.stringify({ pattern, tenantId }));
        }
        catch (error) {
            logger_1.logger.error('Error publishing cache invalidation:', error);
        }
    }
    /**
     * Implement write-through cache pattern
     */
    async writeThrough(type, tenantId, identifier, data, writer) {
        // Write to database first
        await writer(data);
        // Then update cache
        await this.set(type, tenantId, identifier, data);
    }
    /**
     * Implement write-behind cache pattern (async write)
     */
    async writeBehind(type, tenantId, identifier, data, writer) {
        // Update cache immediately
        await this.set(type, tenantId, identifier, data);
        // Schedule async write to database
        setImmediate(async () => {
            try {
                await writer(data);
            }
            catch (error) {
                logger_1.logger.error('Write-behind database write failed:', error);
                // Invalidate cache on write failure
                await this.delete(type, tenantId, identifier);
            }
        });
    }
    /**
     * Get cache statistics
     */
    async getStatistics() {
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
        }
        catch (error) {
            logger_1.logger.error('Error getting cache statistics:', error);
            return { connected: false, error: error instanceof Error ? error.message : 'Unknown error' };
        }
    }
    /**
     * Parse hit rate from Redis INFO
     */
    parseHitRate(info) {
        const hits = parseInt(info.match(/keyspace_hits:(\d+)/)?.[1] || '0');
        const misses = parseInt(info.match(/keyspace_misses:(\d+)/)?.[1] || '0');
        const total = hits + misses;
        return total > 0 ? (hits / total) * 100 : 0;
    }
    /**
     * Parse connected clients from Redis INFO
     */
    parseConnectedClients(info) {
        return parseInt(info.match(/connected_clients:(\d+)/)?.[1] || '0');
    }
    /**
     * Clear all cache (use with caution)
     */
    async flushAll() {
        if (!this.isConnected)
            return;
        try {
            await this.client.flushdb();
            logger_1.logger.warn('All cache entries cleared');
        }
        catch (error) {
            logger_1.logger.error('Error flushing cache:', error);
        }
    }
    /**
     * Check if caching is enabled
     */
    isCacheEnabled() {
        return process.env.CACHE_ENABLED !== 'false';
    }
    /**
     * Warm up cache with frequently accessed data
     */
    async warmUp(loader) {
        try {
            logger_1.logger.info('Starting cache warm-up...');
            const startTime = Date.now();
            const data = await loader();
            let count = 0;
            for (const [key, value] of data) {
                const [type, tenantId, identifier] = key.split(':');
                await this.set(type, tenantId, identifier, value);
                count++;
            }
            const duration = Date.now() - startTime;
            logger_1.logger.info(`Cache warm-up completed: ${count} entries in ${duration}ms`);
        }
        catch (error) {
            logger_1.logger.error('Cache warm-up error:', error);
        }
    }
    /**
     * Close Redis connections
     */
    async disconnect() {
        try {
            await this.client.quit();
            await this.subscriber.quit();
            await this.publisher.quit();
            logger_1.logger.info('Redis connections closed');
        }
        catch (error) {
            logger_1.logger.error('Error closing Redis connections:', error);
        }
    }
}
exports.RedisCacheManager = RedisCacheManager;
//# sourceMappingURL=redis-cache.js.map