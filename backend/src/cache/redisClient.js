const logger = require('../utils/logger');

/**
 * Mock Redis client for development
 * In production, use actual Redis connection
 */
class MockRedisClient {
  constructor() {
    this.store = new Map();
    this.ttls = new Map();
    this.isConnected = true;

    // Clean up expired keys every minute
    setInterval(() => this.cleanupExpired(), 60000);

    logger.info('Mock Redis client initialized (for development)');
  }

  /**
   * Get value by key
   */
  async get(key) {
    this.cleanupExpired();

    if (this.isExpired(key)) {
      this.delete(key);
      return null;
    }

    const value = this.store.get(key);
    return value || null;
  }

  /**
   * Set value with optional expiration
   */
  async set(key, value, expirationMode, time) {
    this.store.set(key, value);

    if (expirationMode === 'EX' && time) {
      this.setExpiration(key, time * 1000);
    }

    return 'OK';
  }

  /**
   * Set value with expiration in seconds
   */
  async setex(key, seconds, value) {
    this.store.set(key, value);
    this.setExpiration(key, seconds * 1000);
    return 'OK';
  }

  /**
   * Delete key(s)
   */
  async del(...keys) {
    let deleted = 0;
    for (const key of keys) {
      if (this.store.has(key)) {
        this.store.delete(key);
        this.ttls.delete(key);
        deleted++;
      }
    }
    return deleted;
  }

  /**
   * Check if key exists
   */
  async exists(key) {
    this.cleanupExpired();

    if (this.isExpired(key)) {
      this.delete(key);
      return 0;
    }

    return this.store.has(key) ? 1 : 0;
  }

  /**
   * Get all keys matching pattern
   */
  async keys(pattern) {
    this.cleanupExpired();

    const regex = new RegExp(
      pattern
        .replace(/\*/g, '.*')
        .replace(/\?/g, '.')
    );

    const matchingKeys = [];
    for (const key of this.store.keys()) {
      if (!this.isExpired(key) && regex.test(key)) {
        matchingKeys.push(key);
      }
    }

    return matchingKeys;
  }

  /**
   * Set expiration for a key
   */
  async expire(key, seconds) {
    if (!this.store.has(key)) {
      return 0;
    }

    this.setExpiration(key, seconds * 1000);
    return 1;
  }

  /**
   * Get time to live for a key
   */
  async ttl(key) {
    if (!this.store.has(key)) {
      return -2; // Key doesn't exist
    }

    const expiration = this.ttls.get(key);
    if (!expiration) {
      return -1; // Key exists but has no expiration
    }

    const ttl = Math.floor((expiration - Date.now()) / 1000);
    return ttl > 0 ? ttl : -2;
  }

  /**
   * Increment value
   */
  async incr(key) {
    const value = parseInt(this.store.get(key) || 0);
    const newValue = value + 1;
    this.store.set(key, newValue.toString());
    return newValue;
  }

  /**
   * Decrement value
   */
  async decr(key) {
    const value = parseInt(this.store.get(key) || 0);
    const newValue = value - 1;
    this.store.set(key, newValue.toString());
    return newValue;
  }

  /**
   * Add to set
   */
  async sadd(key, ...members) {
    let set = this.store.get(key);
    if (!set) {
      set = new Set();
      this.store.set(key, set);
    }

    let added = 0;
    for (const member of members) {
      if (!set.has(member)) {
        set.add(member);
        added++;
      }
    }

    return added;
  }

  /**
   * Get set members
   */
  async smembers(key) {
    const set = this.store.get(key);
    return set ? Array.from(set) : [];
  }

  /**
   * Remove from set
   */
  async srem(key, ...members) {
    const set = this.store.get(key);
    if (!set) return 0;

    let removed = 0;
    for (const member of members) {
      if (set.delete(member)) {
        removed++;
      }
    }

    return removed;
  }

  /**
   * Hash set
   */
  async hset(key, field, value) {
    let hash = this.store.get(key);
    if (!hash || typeof hash !== 'object') {
      hash = {};
      this.store.set(key, hash);
    }

    const isNew = !hash.hasOwnProperty(field);
    hash[field] = value;
    return isNew ? 1 : 0;
  }

  /**
   * Hash get
   */
  async hget(key, field) {
    const hash = this.store.get(key);
    return (hash && hash[field]) || null;
  }

  /**
   * Hash get all
   */
  async hgetall(key) {
    const hash = this.store.get(key);
    return hash || {};
  }

  /**
   * Flush all data
   */
  async flushall() {
    this.store.clear();
    this.ttls.clear();
    return 'OK';
  }

  /**
   * Ping
   */
  async ping() {
    return 'PONG';
  }

  // Helper methods
  setExpiration(key, milliseconds) {
    this.ttls.set(key, Date.now() + milliseconds);
  }

  isExpired(key) {
    const expiration = this.ttls.get(key);
    return expiration && expiration < Date.now();
  }

  delete(key) {
    this.store.delete(key);
    this.ttls.delete(key);
  }

  cleanupExpired() {
    const now = Date.now();
    const expiredKeys = [];

    for (const [key, expiration] of this.ttls.entries()) {
      if (expiration < now) {
        expiredKeys.push(key);
      }
    }

    for (const key of expiredKeys) {
      this.delete(key);
    }
  }

  // Connection status
  on(event, callback) {
    if (event === 'ready') {
      callback();
    }
  }

  quit() {
    this.isConnected = false;
    return Promise.resolve();
  }
}

// Export mock client for development
// In production, replace with actual Redis client
module.exports = new MockRedisClient();