const { defaultCache } = require('../utils/cache')
const response = require('../utils/response')

const DEFAULT_RATE_LIMITS = {
  login: { windowMs: 15 * 60 * 1000, max: 5, message: '登录尝试过于频繁，请15分钟后再试' },
  register: { windowMs: 60 * 60 * 1000, max: 3, message: '注册过于频繁，请1小时后再试' },
  comment: { windowMs: 60 * 1000, max: 10, message: '评论过于频繁，请稍后再试' },
  report: { windowMs: 5 * 60 * 1000, max: 5, message: '举报过于频繁，请5分钟后再试' },
  general: { windowMs: 60 * 1000, max: 100, message: '请求过于频繁，请稍后再试' },
  sensitive: { windowMs: 15 * 60 * 1000, max: 3, message: '操作过于频繁，请15分钟后再试' }
}

class RateLimiter {
  constructor(options = {}) {
    this.cache = options.cache || defaultCache
    this.defaultLimits = options.defaultLimits || DEFAULT_RATE_LIMITS
  }
  
  createLimiter(limitType = 'general', customOptions = {}) {
    const defaultConfig = this.defaultLimits[limitType] || this.defaultLimits.general
    const config = { ...defaultConfig, ...customOptions }
    
    return (req, res, next) => {
      const clientId = this.getClientIdentifier(req, config)
      const cacheKey = `rate:${limitType}:${clientId}`
      
      const now = Date.now()
      const windowStart = now - config.windowMs
      
      let requestTimestamps = this.cache.get(cacheKey) || []
      
      requestTimestamps = requestTimestamps.filter(timestamp => timestamp > windowStart)
      
      if (requestTimestamps.length >= config.max) {
        const oldestRequest = Math.min(...requestTimestamps)
        const retryAfter = Math.ceil((oldestRequest + config.windowMs - now) / 1000)
        
        res.set('Retry-After', retryAfter)
        res.set('X-RateLimit-Limit', config.max)
        res.set('X-RateLimit-Remaining', 0)
        res.set('X-RateLimit-Reset', Math.ceil((oldestRequest + config.windowMs) / 1000))
        
        return response.send(res, response.tooManyRequests(config.message))
      }
      
      requestTimestamps.push(now)
      
      const ttlSeconds = Math.ceil(config.windowMs / 1000)
      this.cache.set(cacheKey, requestTimestamps, ttlSeconds)
      
      const remaining = config.max - requestTimestamps.length
      res.set('X-RateLimit-Limit', config.max)
      res.set('X-RateLimit-Remaining', Math.max(0, remaining))
      
      next()
    }
  }
  
  getClientIdentifier(req, config) {
    if (config.keyGenerator) {
      return config.keyGenerator(req)
    }
    
    if (req.user?.id) {
      return `user:${req.user.id}`
    }
    
    const ip = req.ip || 
               req.connection?.remoteAddress || 
               req.socket?.remoteAddress ||
               req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
               'unknown'
    
    return `ip:${ip}`
  }
  
  static getInstance(options = {}) {
    if (!RateLimiter.instance) {
      RateLimiter.instance = new RateLimiter(options)
    }
    return RateLimiter.instance
  }
}

const limiter = RateLimiter.getInstance()

const loginLimiter = limiter.createLimiter('login')
const registerLimiter = limiter.createLimiter('register')
const commentLimiter = limiter.createLimiter('comment')
const reportLimiter = limiter.createLimiter('report')
const generalLimiter = limiter.createLimiter('general')
const sensitiveLimiter = limiter.createLimiter('sensitive')

const createRateLimiter = (limitType, customOptions) => {
  return limiter.createLimiter(limitType, customOptions)
}

module.exports = {
  RateLimiter,
  loginLimiter,
  registerLimiter,
  commentLimiter,
  reportLimiter,
  generalLimiter,
  sensitiveLimiter,
  createRateLimiter,
  DEFAULT_RATE_LIMITS
}
