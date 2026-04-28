const SUCCESS_CODES = {
  OK: 200,
  CREATED: 201,
  ACCEPTED: 202,
  NO_CONTENT: 204
}

const ERROR_CODES = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503
}

const ERROR_MESSAGES = {
  [ERROR_CODES.BAD_REQUEST]: '请求参数错误',
  [ERROR_CODES.UNAUTHORIZED]: '未授权，请先登录',
  [ERROR_CODES.FORBIDDEN]: '无权限访问该资源',
  [ERROR_CODES.NOT_FOUND]: '请求的资源不存在',
  [ERROR_CODES.CONFLICT]: '资源冲突',
  [ERROR_CODES.TOO_MANY_REQUESTS]: '请求过于频繁，请稍后再试',
  [ERROR_CODES.INTERNAL_SERVER_ERROR]: '服务器内部错误',
  [ERROR_CODES.SERVICE_UNAVAILABLE]: '服务暂不可用'
}

class ApiResponse {
  constructor(success, code, message, data = null, errors = null) {
    this.success = success
    this.code = code
    this.message = message
    this.timestamp = new Date().toISOString()
    
    if (data !== null && data !== undefined) {
      this.data = data
    }
    
    if (errors !== null && errors !== undefined && errors.length > 0) {
      this.errors = errors
    }
  }
}

function success(data = null, message = '操作成功', code = SUCCESS_CODES.OK) {
  return new ApiResponse(true, code, message, data)
}

function created(data = null, message = '创建成功') {
  return new ApiResponse(true, SUCCESS_CODES.CREATED, message, data)
}

function noContent(message = '操作成功，无返回内容') {
  return new ApiResponse(true, SUCCESS_CODES.NO_CONTENT, message)
}

function error(code, message = null, errors = null) {
  const errorMessage = message || ERROR_MESSAGES[code] || '未知错误'
  return new ApiResponse(false, code, errorMessage, null, errors)
}

function badRequest(message = null, errors = null) {
  return error(ERROR_CODES.BAD_REQUEST, message, errors)
}

function unauthorized(message = null) {
  return error(ERROR_CODES.UNAUTHORIZED, message)
}

function forbidden(message = null) {
  return error(ERROR_CODES.FORBIDDEN, message)
}

function notFound(message = null) {
  return error(ERROR_CODES.NOT_FOUND, message)
}

function conflict(message = null) {
  return error(ERROR_CODES.CONFLICT, message)
}

function tooManyRequests(message = null) {
  return error(ERROR_CODES.TOO_MANY_REQUESTS, message)
}

function serverError(message = null) {
  return error(ERROR_CODES.INTERNAL_SERVER_ERROR, message)
}

function pagination(list, total, page, limit, message = '获取成功') {
  return success({
    list,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(total / limit)
  }, message)
}

function withError(err, customMessage = null) {
  const errorMessage = customMessage || err.message || '操作失败'
  
  if (err.name === 'ValidationError') {
    return badRequest(errorMessage, err.errors || [err.message])
  }
  
  if (err.code === 'ER_DUP_ENTRY') {
    if (err.message.includes('username')) {
      return conflict('用户名已存在')
    }
    if (err.message.includes('email')) {
      return conflict('邮箱已被注册')
    }
    return conflict('数据已存在')
  }
  
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return badRequest('关联数据不存在')
  }
  
  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return conflict('无法删除：存在关联数据')
  }
  
  if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
    return serverError('数据库连接失败')
  }
  
  if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    return serverError('数据库权限不足')
  }
  
  if (err.name === 'TokenExpiredError') {
    return unauthorized('登录已过期，请重新登录')
  }
  
  if (err.name === 'JsonWebTokenError') {
    return unauthorized('无效的Token')
  }
  
  if (err.name === 'NotBeforeError') {
    return unauthorized('Token尚未生效')
  }
  
  return serverError(errorMessage)
}

function send(res, response) {
  const statusCode = response.code || SUCCESS_CODES.OK
  res.status(statusCode).json(response)
}

module.exports = {
  SUCCESS_CODES,
  ERROR_CODES,
  ERROR_MESSAGES,
  ApiResponse,
  success,
  created,
  noContent,
  error,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  tooManyRequests,
  serverError,
  pagination,
  withError,
  send
}
