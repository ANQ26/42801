const { createHash } = require('crypto')

const DEFAULT_TTL = 60
const MAX_CACHE_SIZE = 1000
const CLEANUP_INTERVAL = 60000

class CacheEntry {
  constructor(value, ttl = DEFAULT_TTL) {
    this.value = value
    this.createdAt = Date.now()
    this.expiresAt = Date.now() + (ttl * 1000)
    this.hitCount = 0
    this.lastAccessedAt = Date.now()
  }
  
  isExpired() {
    return Date.now() > this.expiresAt
  }
  
  access() {
    this.hitCount++
    this.lastAccessedAt = Date.now()
  }
}

class MemoryCache {
  constructor(options = {}) {
    this.cache = new Map()
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      evictions: 0
    }
    this.maxSize = options.maxSize || MAX_CACHE_SIZE
    this.defaultTTL = options.defaultTTL || DEFAULT_TTL
    this.cleanupInterval = options.cleanupInterval || CLEANUP_INTERVAL
    
    if (options.autoCleanup !== false) {
      this.startCleanup()
    }
  }
  
  generateKey(...args) {
    return createHash('md5')
      .update(JSON.stringify(args))
      .digest('hex')
  }
  
  get(key) {
    const entry = this.cache.get(key)
    
    if (!entry) {
      this.stats.misses++
      return undefined
    }
    
    if (entry.isExpired()) {
      this.cache.delete(key)
      this.stats.deletes++
      this.stats.misses++
      return undefined
    }
    
    entry.access()
    this.stats.hits++
    return entry.value
  }
  
  set(key, value, ttl = this.defaultTTL) {
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      this.evictLRU()
    }
    
    const entry = new CacheEntry(value, ttl)
    this.cache.set(key, entry)
    this.stats.sets++
    
    return true
  }
  
  has(key) {
    const entry = this.cache.get(key)
    if (!entry) return false
    if (entry.isExpired()) {
      this.cache.delete(key)
      return false
    }
    return true
  }
  
  delete(key) {
    const deleted = this.cache.delete(key)
    if (deleted) {
      this.stats.deletes++
    }
    return deleted
  }
  
  clear() {
    this.cache.clear()
  }
  
  evictLRU() {
    if (this.cache.size === 0) return
    
    let oldestKey = null
    let oldestTime = Infinity
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessedAt < oldestTime) {
        oldestTime = entry.lastAccessedAt
        oldestKey = key
      }
    }
    
    if (oldestKey) {
      this.cache.delete(oldestKey)
      this.stats.evictions++
    }
  }
  
  cleanupExpired() {
    const expiredKeys = []
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.isExpired()) {
        expiredKeys.push(key)
      }
    }
    
    for (const key of expiredKeys) {
      this.cache.delete(key)
      this.stats.deletes++
    }
    
    return expiredKeys.length
  }
  
  startCleanup() {
    this.cleanupTimer = setInterval(() => {
      this.cleanupExpired()
    }, this.cleanupInterval)
    
    this.cleanupTimer.unref()
  }
  
  stopCleanup() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }
  
  getStats() {
    return {
      ...this.stats,
      size: this.cache.size,
      maxSize: this.maxSize,
      hitRate: this.stats.hits + this.stats.misses > 0 
        ? (this.stats.hits / (this.stats.hits + this.stats.misses)).toFixed(4)
        : 0
    }
  }
  
  wrap(fn, ttl = this.defaultTTL, keyGenerator = null) {
    const cache = this
    
    return async function(...args) {
      const key = keyGenerator 
        ? keyGenerator(...args) 
        : cache.generateKey(fn.name, ...args)
      
      const cached = cache.get(key)
      if (cached !== undefined) {
        return cached
      }
      
      const result = await fn.apply(this, args)
      cache.set(key, result, ttl)
      
      return result
    }
  }
}

const defaultCache = new MemoryCache()

const createCache = (options = {}) => {
  return new MemoryCache(options)
}

const getCache = () => defaultCache

module.exports = {
  MemoryCache,
  defaultCache,
  createCache,
  getCache
}
