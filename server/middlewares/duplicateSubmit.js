const { defaultCache } = require('../utils/cache')
const response = require('../utils/response')
const { generateRequestId } = require('../utils/security')

const DEFAULT_OPTIONS = {
  ttl: 5,
  parameterName: 'nonce',
  headerName: 'X-Nonce',
  errorMessage: '请勿重复提交',
  keyGenerator: null
}

class DuplicateSubmitProtection {
  constructor(options = {}) {
    this.cache = options.cache || defaultCache
    this.options = { ...DEFAULT_OPTIONS, ...options }
  }
  
  createProtector(customOptions = {}) {
    const config = { ...this.options, ...customOptions }
    
    return (req, res, next) => {
      if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
        return next()
      }
      
      const nonce = this.getNonce(req, config)
      
      if (!nonce) {
        if (config.strictMode) {
          return response.send(res, response.badRequest('缺少防重复提交参数'))
        }
        return next()
      }
      
      const cacheKey = this.generateCacheKey(nonce, req, config)
      
      if (this.cache.has(cacheKey)) {
        return response.send(res, response.conflict(config.errorMessage))
      }
      
      this.cache.set(cacheKey, {
        timestamp: Date.now(),
        method: req.method,
        path: req.path,
        clientIp: req.ip
      }, config.ttl)
      
      const originalEnd = res.end
      res.end = function(chunk, encoding) {
        if (res.statusCode >= 400) {
          this.cache.delete(cacheKey)
        }
        originalEnd.call(res, chunk, encoding)
      }.bind(this)
      
      next()
    }
  }
  
  getNonce(req, config) {
    let nonce = null
    
    if (config.headerName) {
      nonce = req.headers[config.headerName.toLowerCase()]
    }
    
    if (!nonce && config.parameterName) {
      nonce = req.body[config.parameterName] || req.query[config.parameterName]
    }
    
    return nonce
  }
  
  generateCacheKey(nonce, req, config) {
    if (config.keyGenerator) {
      return config.keyGenerator(nonce, req)
    }
    
    const userId = req.user?.id || 'anonymous'
    return `duplicate:${userId}:${nonce}`
  }
  
  generateNonce() {
    return generateRequestId()
  }
  
  static getInstance(options = {}) {
    if (!DuplicateSubmitProtection.instance) {
      DuplicateSubmitProtection.instance = new DuplicateSubmitProtection(options)
    }
    return DuplicateSubmitProtection.instance
  }
}

const protector = DuplicateSubmitProtection.getInstance()

const defaultProtector = protector.createProtector()

const strictProtector = protector.createProtector({
  strictMode: true,
  ttl: 10,
  errorMessage: '请勿重复提交，操作已被阻止'
})

const createDuplicateProtector = (customOptions) => {
  return protector.createProtector(customOptions)
}

const generateNonce = () => {
  return protector.generateNonce()
}

module.exports = {
  DuplicateSubmitProtection,
  defaultProtector,
  strictProtector,
  createDuplicateProtector,
  generateNonce,
  DEFAULT_OPTIONS
}
