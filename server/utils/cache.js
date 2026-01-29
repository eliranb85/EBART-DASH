/**
 * Simple in-memory cache with TTL (Time To Live)
 * For MVP - can be replaced with Redis or MongoDB later
 */

class Cache {
  constructor() {
    this.store = new Map();
    this.defaultTTL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
  }

  /**
   * Generate cache key
   */
  generateKey(prefix, ...args) {
    return `${prefix}:${JSON.stringify(args)}`;
  }

  /**
   * Get value from cache
   * @param {string} key - Cache key
   * @returns {Object|null} { value, fromCache: true, cacheAgeSeconds, lastUpdated } or null
   */
  get(key) {
    const item = this.store.get(key);
    
    if (!item) {
      return null;
    }
    
    // Check if expired
    const now = Date.now();
    if (now > item.expiresAt) {
      this.store.delete(key);
      return null;
    }
    
    const cacheAgeSeconds = Math.floor((now - item.createdAt) / 1000);
    
    return {
      value: item.value,
      fromCache: true,
      cacheAgeSeconds,
      lastUpdated: new Date(item.createdAt).toISOString()
    };
  }

  /**
   * Set value in cache
   * @param {string} key - Cache key
   * @param {*} value - Value to cache
   * @param {number} ttl - Time to live in milliseconds (optional)
   */
  set(key, value, ttl = null) {
    const now = Date.now();
    const expiresAt = now + (ttl || this.defaultTTL);
    
    this.store.set(key, {
      value,
      createdAt: now,
      expiresAt
    });
    
    // Clean up expired entries periodically (every 10 minutes)
    if (this.store.size > 1000 && !this.cleanupInterval) {
      this.cleanupInterval = setInterval(() => {
        this.cleanup();
      }, 10 * 60 * 1000);
    }
  }

  /**
   * Remove expired entries
   */
  cleanup() {
    const now = Date.now();
    let cleaned = 0;
    
    for (const [key, item] of this.store.entries()) {
      if (now > item.expiresAt) {
        this.store.delete(key);
        cleaned++;
      }
    }
    
    if (cleaned > 0) {
      console.log(`🧹 Cache cleanup: removed ${cleaned} expired entries`);
    }
  }

  /**
   * Clear all cache
   */
  clear() {
    this.store.clear();
  }

  /**
   * Delete specific key
   */
  delete(key) {
    return this.store.delete(key);
  }

  /**
   * Get cache stats
   */
  getStats() {
    return {
      size: this.store.size,
      entries: Array.from(this.store.keys())
    };
  }
}

// Singleton instance
const cache = new Cache();

module.exports = cache;
