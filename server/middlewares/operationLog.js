const { createLogger } = require('../utils/logger')
const { sanitizeInput, maskSensitiveFields } = require('../utils/security')

const logger = createLogger('operation', 'system')

const LOG_LEVELS = {
  DEBUG: 'debug',
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error'
}

const OPERATION_TYPES = {
  LOGIN: 'login',
  LOGOUT: 'logout',
  REGISTER: 'register',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  VIEW: 'view',
  EXPORT: 'export',
  IMPORT: 'import',
  UPLOAD: 'upload',
  DOWNLOAD: 'download',
  APPROVE: 'approve',
  REJECT: 'reject',
  REPORT: 'report',
  RATE: 'rate',
  COMMENT: 'comment',
  LIKE: 'like',
  COLLECT: 'collect',
  SHARE: 'share'
}

const RESOURCE_TYPES = {
  USER: 'user',
  MOVIE: 'movie',
  REVIEW: 'review',
  COMMENT: 'comment',
  CATEGORY: 'category',
  REPORT: 'report',
  CONFIG: 'config',
  RATING: 'rating',
  COLLECTION: 'collection',
  WATCH_HISTORY: 'watch_history',
  WANT_TO_WATCH: 'want_to_watch',
  LIKE: 'like'
}

const SENSITIVE_FIELDS = ['password', 'token', 'secret', 'credit_card', 'ssn', 'oldPassword', 'newPassword', 'confirmPassword']

function createOperationLogger(options = {}) {
  const {
    logRequestBody = true,
    logResponseBody = false,
    logHeaders = false,
    maxBodySize = 2000,
    sensitiveFields = [...SENSITIVE_FIELDS],
    customExtractors = {}
  } = options
  
  function extractUser(req) {
    if (!req.user) return null
    return {
      id: req.user.id,
      username: req.user.username,
      nickname: req.user.nickname,
      role: req.user.role
    }
  }
  
  function extractRequestInfo(req) {
    const info = {
      method: req.method,
      path: req.path,
      originalUrl: req.originalUrl,
      ip: req.ip || req.connection?.remoteAddress || req.headers['x-forwarded-for'],
      userAgent: req.headers['user-agent'],
      referer: req.headers['referer']
    }
    
    if (logHeaders) {
      info.headers = { ...req.headers }
      delete info.headers.authorization
      delete info.headers.cookie
    }
    
    return info
  }
  
  function sanitizeBody(body) {
    if (!body || typeof body !== 'object') return body
    
    let sanitized = maskSensitiveFields(body, sensitiveFields)
    
    const bodyStr = JSON.stringify(sanitized)
    if (bodyStr.length > maxBodySize) {
      sanitized = {
        truncated: true,
        size: bodyStr.length,
        preview: bodyStr.substring(0, maxBodySize)
      }
    }
    
    return sanitized
  }
  
  function getOperationType(method, path) {
    const pathLower = path.toLowerCase()
    
    if (pathLower.includes('/login')) return OPERATION_TYPES.LOGIN
    if (pathLower.includes('/logout')) return OPERATION_TYPES.LOGOUT
    if (pathLower.includes('/register')) return OPERATION_TYPES.REGISTER
    if (pathLower.includes('/approve')) return OPERATION_TYPES.APPROVE
    if (pathLower.includes('/reject')) return OPERATION_TYPES.REJECT
    if (pathLower.includes('/report')) return OPERATION_TYPES.REPORT
    if (pathLower.includes('/rate')) return OPERATION_TYPES.RATE
    if (pathLower.includes('/like')) return OPERATION_TYPES.LIKE
    if (pathLower.includes('/collect') || pathLower.includes('/collection')) return OPERATION_TYPES.COLLECT
    if (pathLower.includes('/share')) return OPERATION_TYPES.SHARE
    
    switch (method) {
      case 'POST':
        return OPERATION_TYPES.CREATE
      case 'PUT':
      case 'PATCH':
        return OPERATION_TYPES.UPDATE
      case 'DELETE':
        return OPERATION_TYPES.DELETE
      case 'GET':
        return OPERATION_TYPES.VIEW
      default:
        return method.toLowerCase()
    }
  }
  
  function getResourceType(path) {
    const pathLower = path.toLowerCase()
    
    if (pathLower.includes('/user')) return RESOURCE_TYPES.USER
    if (pathLower.includes('/movie')) return RESOURCE_TYPES.MOVIE
    if (pathLower.includes('/review')) return RESOURCE_TYPES.REVIEW
    if (pathLower.includes('/comment')) return RESOURCE_TYPES.COMMENT
    if (pathLower.includes('/category')) return RESOURCE_TYPES.CATEGORY
    if (pathLower.includes('/report')) return RESOURCE_TYPES.REPORT
    if (pathLower.includes('/config')) return RESOURCE_TYPES.CONFIG
    if (pathLower.includes('/rating')) return RESOURCE_TYPES.RATING
    if (pathLower.includes('/collection')) return RESOURCE_TYPES.COLLECTION
    if (pathLower.includes('/history')) return RESOURCE_TYPES.WATCH_HISTORY
    if (pathLower.includes('/want-to-watch')) return RESOURCE_TYPES.WANT_TO_WATCH
    
    return 'unknown'
  }
  
  function extractResourceId(path, params) {
    const urlParams = path.match(/\/(\d+)(?:\/|$)/)
    if (urlParams) return urlParams[1]
    
    if (params && Object.keys(params).length > 0) {
      const idParam = Object.keys(params).find(k => 
        k.toLowerCase().includes('id') || k === 'movieId' || k === 'userId' || k === 'reviewId'
      )
      if (idParam) return params[idParam]
    }
    
    return null
  }
  
  function createMiddleware(customOptions = {}) {
    const {
      operationType = null,
      resourceType = null,
      logLevel = LOG_LEVELS.INFO,
      beforeLog = null,
      afterLog = null
    } = customOptions
    
    return (req, res, next) => {
      const startTime = Date.now()
      const user = extractUser(req)
      const requestInfo = extractRequestInfo(req)
      const determinedOperationType = operationType || getOperationType(req.method, req.path)
      const determinedResourceType = resourceType || getResourceType(req.path)
      const resourceId = extractResourceId(req.path, req.params)
      
      let requestBody = null
      if (logRequestBody && req.body && Object.keys(req.body).length > 0) {
        requestBody = sanitizeBody(req.body)
      }
      
      const originalJson = res.json
      let responseBody = null
      
      res.json = function(body) {
        responseBody = logResponseBody ? sanitizeBody(body) : undefined
        return originalJson.call(this, body)
      }
      
      const logOperation = (result, error = null) => {
        const duration = Date.now() - startTime
        
        const logEntry = {
          user,
          request: requestInfo,
          operation: {
            type: determinedOperationType,
            resourceType: determinedResourceType,
            resourceId,
            duration: `${duration}ms`
          },
          timestamp: new Date().toISOString(),
          result
        }
        
        if (requestBody) {
          logEntry.requestBody = requestBody
        }
        
        if (responseBody) {
          logEntry.responseBody = responseBody
        }
        
        if (error) {
          logEntry.error = {
            message: error.message,
            stack: error.stack?.substring(0, 500)
          }
        }
        
        if (beforeLog) {
          beforeLog(logEntry, req, res)
        }
        
        const message = `${determinedOperationType.toUpperCase()} ${determinedResourceType} ${result === 'success' ? '成功' : '失败'}`
        
        switch (logLevel) {
          case LOG_LEVELS.DEBUG:
            logger.debug(message, logEntry)
            break
          case LOG_LEVELS.WARN:
            logger.warn(message, logEntry)
            break
          case LOG_LEVELS.ERROR:
            logger.error(message, logEntry)
            break
          default:
            logger.info(message, logEntry)
        }
        
        if (afterLog) {
          afterLog(logEntry, req, res)
        }
      }
      
      const originalEnd = res.end
      res.end = function(chunk, encoding) {
        const result = res.statusCode >= 200 && res.statusCode < 400 ? 'success' : 'failed'
        logOperation(result)
        return originalEnd.call(this, chunk, encoding)
      }
      
      res.on('close', () => {
        if (!res.headersSent) {
          logOperation('aborted')
        }
      })
      
      next()
    }
  }
  
  function logAction(action, options = {}) {
    return async (req, res, next) => {
      const user = extractUser(req)
      const resourceId = extractResourceId(req.path, req.params)
      const {
        resourceType = getResourceType(req.path),
        oldValue = null,
        newValue = null,
        description = ''
      } = options
      
      const meta = {
        user,
        action,
        resourceType,
        resourceId,
        oldValue: oldValue ? sanitizeBody(oldValue) : null,
        newValue: newValue ? sanitizeBody(newValue) : null,
        description,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        timestamp: new Date().toISOString()
      }
      
      const message = `${action.toUpperCase()} ${resourceType}` + (resourceId ? ` (ID: ${resourceId})` : '')
      logger.info(message, meta)
      
      next()
    }
  }
  
  return {
    createMiddleware,
    logAction,
    extractUser,
    extractRequestInfo,
    sanitizeBody,
    getOperationType,
    getResourceType,
    extractResourceId,
    LOG_LEVELS,
    OPERATION_TYPES,
    RESOURCE_TYPES
  }
}

const operationLogger = createOperationLogger()

const defaultLogMiddleware = operationLogger.createMiddleware()

const sensitiveLogMiddleware = operationLogger.createMiddleware({
  logRequestBody: true,
  logResponseBody: false,
  logLevel: 'warn'
})

const createLogMiddleware = (options = {}) => operationLogger.createMiddleware(options)

module.exports = {
  createOperationLogger,
  operationLogger,
  defaultLogMiddleware,
  sensitiveLogMiddleware,
  createLogMiddleware,
  LOG_LEVELS,
  OPERATION_TYPES,
  RESOURCE_TYPES
}
