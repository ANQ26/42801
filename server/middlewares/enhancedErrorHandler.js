const response = require('../utils/response')
const { createLogger } = require('../utils/logger')

const logger = createLogger('error-handler', 'system')

const ERROR_CLASSIFICATIONS = {
  VALIDATION_ERROR: 'validation_error',
  AUTHENTICATION_ERROR: 'authentication_error',
  AUTHORIZATION_ERROR: 'authorization_error',
  NOT_FOUND_ERROR: 'not_found_error',
  RATE_LIMIT_ERROR: 'rate_limit_error',
  DUPLICATE_SUBMIT_ERROR: 'duplicate_submit_error',
  DATABASE_ERROR: 'database_error',
  EXTERNAL_SERVICE_ERROR: 'external_service_error',
  BUSINESS_LOGIC_ERROR: 'business_logic_error',
  SYSTEM_ERROR: 'system_error',
  UNKNOWN_ERROR: 'unknown_error'
}

const HTTP_STATUS_MAP = {
  [ERROR_CLASSIFICATIONS.VALIDATION_ERROR]: 400,
  [ERROR_CLASSIFICATIONS.AUTHENTICATION_ERROR]: 401,
  [ERROR_CLASSIFICATIONS.AUTHORIZATION_ERROR]: 403,
  [ERROR_CLASSIFICATIONS.NOT_FOUND_ERROR]: 404,
  [ERROR_CLASSIFICATIONS.RATE_LIMIT_ERROR]: 429,
  [ERROR_CLASSIFICATIONS.DUPLICATE_SUBMIT_ERROR]: 409,
  [ERROR_CLASSIFICATIONS.DATABASE_ERROR]: 500,
  [ERROR_CLASSIFICATIONS.EXTERNAL_SERVICE_ERROR]: 503,
  [ERROR_CLASSIFICATIONS.BUSINESS_LOGIC_ERROR]: 400,
  [ERROR_CLASSIFICATIONS.SYSTEM_ERROR]: 500,
  [ERROR_CLASSIFICATIONS.UNKNOWN_ERROR]: 500
}

class AppError extends Error {
  constructor(message, classification = ERROR_CLASSIFICATIONS.UNKNOWN_ERROR, details = null) {
    super(message)
    this.name = 'AppError'
    this.classification = classification
    this.details = details
    this.timestamp = new Date().toISOString()
    this.isOperational = true
    
    Error.captureStackTrace(this, this.constructor)
  }
  
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      classification: this.classification,
      details: this.details,
      timestamp: this.timestamp
    }
  }
}

class ValidationError extends AppError {
  constructor(message, validationErrors = null) {
    super(message, ERROR_CLASSIFICATIONS.VALIDATION_ERROR, validationErrors)
    this.name = 'ValidationError'
  }
}

class AuthenticationError extends AppError {
  constructor(message = '未授权访问') {
    super(message, ERROR_CLASSIFICATIONS.AUTHENTICATION_ERROR)
    this.name = 'AuthenticationError'
  }
}

class AuthorizationError extends AppError {
  constructor(message = '无权限访问') {
    super(message, ERROR_CLASSIFICATIONS.AUTHORIZATION_ERROR)
    this.name = 'AuthorizationError'
  }
}

class NotFoundError extends AppError {
  constructor(resource = '资源') {
    super(`${resource}不存在`, ERROR_CLASSIFICATIONS.NOT_FOUND_ERROR)
    this.name = 'NotFoundError'
  }
}

class RateLimitError extends AppError {
  constructor(message = '请求过于频繁', retryAfter = null) {
    super(message, ERROR_CLASSIFICATIONS.RATE_LIMIT_ERROR, { retryAfter })
    this.name = 'RateLimitError'
    this.retryAfter = retryAfter
  }
}

class DuplicateSubmitError extends AppError {
  constructor(message = '请勿重复提交') {
    super(message, ERROR_CLASSIFICATIONS.DUPLICATE_SUBMIT_ERROR)
    this.name = 'DuplicateSubmitError'
  }
}

class BusinessError extends AppError {
  constructor(message, details = null) {
    super(message, ERROR_CLASSIFICATIONS.BUSINESS_LOGIC_ERROR, details)
    this.name = 'BusinessError'
  }
}

class DatabaseError extends AppError {
  constructor(originalError, message = '数据库操作失败') {
    super(message, ERROR_CLASSIFICATIONS.DATABASE_ERROR, {
      code: originalError?.code,
      errno: originalError?.errno,
      sqlState: originalError?.sqlState
    })
    this.name = 'DatabaseError'
    this.originalError = originalError
  }
}

function classifyError(err) {
  if (err instanceof AppError) {
    return err.classification
  }
  
  if (err.name === 'ValidationError' || err.name === 'ParamValidationError') {
    return ERROR_CLASSIFICATIONS.VALIDATION_ERROR
  }
  
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError' || err.name === 'NotBeforeError') {
    return ERROR_CLASSIFICATIONS.AUTHENTICATION_ERROR
  }
  
  if (err.name === 'CastError' || err.message?.includes('Cast to')) {
    return ERROR_CLASSIFICATIONS.VALIDATION_ERROR
  }
  
  if (err.code === 'ER_DUP_ENTRY') {
    return ERROR_CLASSIFICATIONS.DUPLICATE_SUBMIT_ERROR
  }
  
  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
    return ERROR_CLASSIFICATIONS.BUSINESS_LOGIC_ERROR
  }
  
  if (err.code === 'ER_ACCESS_DENIED_ERROR' || err.code === 'ER_DBACCESS_DENIED_ERROR') {
    return ERROR_CLASSIFICATIONS.DATABASE_ERROR
  }
  
  if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED' || err.code === 'ECONNRESET') {
    return ERROR_CLASSIFICATIONS.EXTERNAL_SERVICE_ERROR
  }
  
  if (err.code === 'ENOTFOUND' || err.code === 'EAI_AGAIN') {
    return ERROR_CLASSIFICATIONS.EXTERNAL_SERVICE_ERROR
  }
  
  if (err.type === 'entity.too.large' || err.statusCode === 413) {
    return ERROR_CLASSIFICATIONS.VALIDATION_ERROR
  }
  
  if (err.type === 'entity.parse.failed') {
    return ERROR_CLASSIFICATIONS.VALIDATION_ERROR
  }
  
  return ERROR_CLASSIFICATIONS.UNKNOWN_ERROR
}

function getErrorMessage(err, classification, isProduction = process.env.NODE_ENV === 'production') {
  if (err instanceof AppError) {
    return err.message
  }
  
  switch (classification) {
    case ERROR_CLASSIFICATIONS.VALIDATION_ERROR:
      return '请求参数验证失败'
    case ERROR_CLASSIFICATIONS.AUTHENTICATION_ERROR:
      return '登录已过期，请重新登录'
    case ERROR_CLASSIFICATIONS.AUTHORIZATION_ERROR:
      return '无权限访问该资源'
    case ERROR_CLASSIFICATIONS.NOT_FOUND_ERROR:
      return '请求的资源不存在'
    case ERROR_CLASSIFICATIONS.RATE_LIMIT_ERROR:
      return '请求过于频繁，请稍后再试'
    case ERROR_CLASSIFICATIONS.DUPLICATE_SUBMIT_ERROR:
      if (err.message?.includes('Duplicate entry')) {
        if (err.message?.includes('username')) {
          return '用户名已存在'
        }
        if (err.message?.includes('email')) {
          return '邮箱已被注册'
        }
        return '数据已存在'
      }
      return '请勿重复提交'
    case ERROR_CLASSIFICATIONS.DATABASE_ERROR:
      return isProduction ? '服务暂不可用，请稍后再试' : '数据库操作失败'
    case ERROR_CLASSIFICATIONS.EXTERNAL_SERVICE_ERROR:
      return '外部服务不可用，请稍后再试'
    case ERROR_CLASSIFICATIONS.BUSINESS_LOGIC_ERROR:
      if (err.message?.includes('a foreign key constraint fails')) {
        return '存在关联数据，无法执行此操作'
      }
      return err.message || '业务逻辑错误'
    case ERROR_CLASSIFICATIONS.SYSTEM_ERROR:
      return isProduction ? '系统错误，请稍后再试' : err.message
    default:
      return isProduction ? '服务器内部错误' : err.message || '未知错误'
  }
}

function logError(err, req) {
  const errorInfo = {
    message: err.message,
    name: err.name,
    stack: err.stack,
    classification: err.classification || classifyError(err),
    request: {
      method: req.method,
      path: req.path,
      originalUrl: req.originalUrl,
      ip: req.ip,
      userAgent: req.headers['user-agent']
    }
  }
  
  if (req.user) {
    errorInfo.user = {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role
    }
  }
  
  if (err.code) {
    errorInfo.code = err.code
  }
  if (err.errno) {
    errorInfo.errno = err.errno
  }
  if (err.sqlState) {
    errorInfo.sqlState = err.sqlState
  }
  
  const classification = err.classification || classifyError(err)
  
  switch (classification) {
    case ERROR_CLASSIFICATIONS.SYSTEM_ERROR:
    case ERROR_CLASSIFICATIONS.DATABASE_ERROR:
    case ERROR_CLASSIFICATIONS.EXTERNAL_SERVICE_ERROR:
    case ERROR_CLASSIFICATIONS.UNKNOWN_ERROR:
      logger.error('严重错误', errorInfo)
      break
    case ERROR_CLASSIFICATIONS.VALIDATION_ERROR:
    case ERROR_CLASSIFICATIONS.BUSINESS_LOGIC_ERROR:
    case ERROR_CLASSIFICATIONS.NOT_FOUND_ERROR:
      logger.warn('业务警告', errorInfo)
      break
    default:
      logger.info('错误信息', errorInfo)
  }
  
  return errorInfo
}

function enhancedErrorHandler(err, req, res, next) {
  const isProduction = process.env.NODE_ENV === 'production'
  
  const classification = err.classification || classifyError(err)
  const statusCode = HTTP_STATUS_MAP[classification] || 500
  const message = getErrorMessage(err, classification, isProduction)
  
  const errorInfo = logError(err, req)
  
  let details = err.details || null
  
  if (err.errors && Array.isArray(err.errors)) {
    details = err.errors.map(e => ({
      field: e.param || e.path,
      message: e.msg || e.message
    }))
  }
  
  if (err.inner && !isProduction) {
    details = details || {}
    details.innerError = {
      message: err.inner.message,
      name: err.inner.name
    }
  }
  
  const errorResponse = isProduction
    ? response.error(statusCode, message)
    : response.error(statusCode, message, [
        {
          classification,
          timestamp: err.timestamp || new Date().toISOString(),
          stack: err.stack?.substring(0, 1000),
          ...(details ? { details } : {})
        }
      ])
  
  if (err instanceof RateLimitError && err.retryAfter) {
    res.set('Retry-After', err.retryAfter)
  }
  
  res.status(statusCode).json(errorResponse)
}

function notFoundHandler(req, res, next) {
  const err = new NotFoundError('页面或接口')
  err.path = req.path
  err.method = req.method
  next(err)
}

function wrapAsync(fn) {
  return function(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

module.exports = {
  enhancedErrorHandler,
  notFoundHandler,
  wrapAsync,
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  RateLimitError,
  DuplicateSubmitError,
  BusinessError,
  DatabaseError,
  ERROR_CLASSIFICATIONS,
  HTTP_STATUS_MAP,
  classifyError,
  getErrorMessage,
  logError
}
