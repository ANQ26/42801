const jwt = require('jsonwebtoken')
const { pool } = require('../config/database')
const response = require('../utils/response')
const { createLogger } = require('../utils/logger')

const logger = createLogger('permission', 'auth')

const PERMISSIONS = {
  VIEW_USER: 'view_user',
  EDIT_USER: 'edit_user',
  DELETE_USER: 'delete_user',
  MANAGE_USER: 'manage_user',
  
  VIEW_MOVIE: 'view_movie',
  CREATE_MOVIE: 'create_movie',
  EDIT_MOVIE: 'edit_movie',
  DELETE_MOVIE: 'delete_movie',
  MANAGE_MOVIE: 'manage_movie',
  
  VIEW_REVIEW: 'view_review',
  APPROVE_REVIEW: 'approve_review',
  DELETE_REVIEW: 'delete_review',
  MANAGE_REVIEW: 'manage_review',
  
  VIEW_REPORT: 'view_report',
  HANDLE_REPORT: 'handle_report',
  MANAGE_REPORT: 'manage_report',
  
  VIEW_STATISTICS: 'view_statistics',
  MANAGE_CONFIG: 'manage_config',
  MANAGE_CATEGORY: 'manage_category',
  
  SUPER_ADMIN: 'super_admin'
}

const ROLE_PERMISSIONS = {
  user: [
    PERMISSIONS.VIEW_MOVIE,
    PERMISSIONS.VIEW_REVIEW
  ],
  admin: [
    PERMISSIONS.VIEW_USER,
    PERMISSIONS.EDIT_USER,
    PERMISSIONS.DELETE_USER,
    PERMISSIONS.MANAGE_USER,
    PERMISSIONS.VIEW_MOVIE,
    PERMISSIONS.CREATE_MOVIE,
    PERMISSIONS.EDIT_MOVIE,
    PERMISSIONS.DELETE_MOVIE,
    PERMISSIONS.MANAGE_MOVIE,
    PERMISSIONS.VIEW_REVIEW,
    PERMISSIONS.APPROVE_REVIEW,
    PERMISSIONS.DELETE_REVIEW,
    PERMISSIONS.MANAGE_REVIEW,
    PERMISSIONS.VIEW_REPORT,
    PERMISSIONS.HANDLE_REPORT,
    PERMISSIONS.MANAGE_REPORT,
    PERMISSIONS.VIEW_STATISTICS,
    PERMISSIONS.MANAGE_CONFIG,
    PERMISSIONS.MANAGE_CATEGORY
  ],
  super_admin: [
    PERMISSIONS.SUPER_ADMIN
  ]
}

function hasPermission(role, requiredPermission) {
  if (!role) return false
  
  const permissions = ROLE_PERMISSIONS[role] || []
  
  if (permissions.includes(PERMISSIONS.SUPER_ADMIN)) {
    return true
  }
  
  const parentPermissions = {
    [PERMISSIONS.MANAGE_USER]: [PERMISSIONS.VIEW_USER, PERMISSIONS.EDIT_USER, PERMISSIONS.DELETE_USER],
    [PERMISSIONS.MANAGE_MOVIE]: [PERMISSIONS.VIEW_MOVIE, PERMISSIONS.CREATE_MOVIE, PERMISSIONS.EDIT_MOVIE, PERMISSIONS.DELETE_MOVIE],
    [PERMISSIONS.MANAGE_REVIEW]: [PERMISSIONS.VIEW_REVIEW, PERMISSIONS.APPROVE_REVIEW, PERMISSIONS.DELETE_REVIEW],
    [PERMISSIONS.MANAGE_REPORT]: [PERMISSIONS.VIEW_REPORT, PERMISSIONS.HANDLE_REPORT]
  }
  
  if (permissions.includes(requiredPermission)) {
    return true
  }
  
  for (const [parent, children] of Object.entries(parentPermissions)) {
    if (children.includes(requiredPermission) && permissions.includes(parent)) {
      return true
    }
  }
  
  return false
}

function authenticate(options = {}) {
  const { 
    requireAuth = true,
    permissions = [],
    allowSelf = false,
    resourceIdParam = 'userId'
  } = options
  
  return async (req, res, next) => {
    const token = req.header('Authorization')?.replace('Bearer ', '')
    
    if (!token) {
      if (!requireAuth) {
        return next()
      }
      logger.warn('认证失败：缺少Token', { ip: req.ip, path: req.path })
      return response.send(res, response.unauthorized('请先登录'))
    }
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      
      const [users] = await pool.execute(
        'SELECT id, username, email, nickname, avatar, bio, role, status, created_at FROM users WHERE id = ?',
        [decoded.userId]
      )
      
      if (users.length === 0) {
        logger.warn('认证失败：用户不存在', { userId: decoded.userId, ip: req.ip })
        return response.send(res, response.unauthorized('用户不存在'))
      }
      
      const user = users[0]
      
      if (user.status === 'banned') {
        logger.warn('认证失败：用户已被禁用', { 
          userId: user.id, 
          username: user.username,
          ip: req.ip 
        })
        return response.send(res, response.forbidden('账号已被禁用'))
      }
      
      req.user = user
      
      if (permissions.length > 0) {
        let hasAllPermissions = true
        
        for (const perm of permissions) {
          if (!hasPermission(user.role, perm)) {
            if (allowSelf) {
              const resourceId = req.params[resourceIdParam]
              if (resourceId && String(resourceId) === String(user.id)) {
                continue
              }
            }
            hasAllPermissions = false
            break
          }
        }
        
        if (!hasAllPermissions) {
          logger.warn('权限不足', { 
            userId: user.id,
            username: user.username,
            role: user.role,
            requiredPermissions: permissions,
            path: req.path
          })
          return response.send(res, response.forbidden('无权限访问该资源'))
        }
      }
      
      logger.info('认证成功', {
        userId: user.id,
        username: user.username,
        role: user.role,
        path: req.path,
        method: req.method
      })
      
      next()
      
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        logger.warn('Token已过期', { ip: req.ip, error: error.message })
        return response.send(res, response.unauthorized('登录已过期，请重新登录'))
      }
      
      if (error.name === 'JsonWebTokenError') {
        logger.warn('无效的Token', { ip: req.ip, error: error.message })
        return response.send(res, response.unauthorized('无效的登录凭证'))
      }
      
      logger.error('认证过程出错', { error: error.message, stack: error.stack })
      return response.send(res, response.serverError('认证失败'))
    }
  }
}

function authorize(...permissions) {
  return authenticate({
    requireAuth: true,
    permissions
  })
}

function optionalAuth() {
  return authenticate({
    requireAuth: false
  })
}

function requireRole(...roles) {
  return async (req, res, next) => {
    if (!req.user) {
      return response.send(res, response.unauthorized('请先登录'))
    }
    
    if (!roles.includes(req.user.role)) {
      logger.warn('角色权限不足', {
        userId: req.user.id,
        userRole: req.user.role,
        requiredRoles: roles,
        path: req.path
      })
      return response.send(res, response.forbidden('无权限访问'))
    }
    
    next()
  }
}

function checkSelfOrAdmin(resourceIdParam = 'userId') {
  return async (req, res, next) => {
    if (!req.user) {
      return response.send(res, response.unauthorized('请先登录'))
    }
    
    const resourceId = req.params[resourceIdParam]
    
    if (req.user.role === 'admin' || req.user.role === 'super_admin') {
      return next()
    }
    
    if (resourceId && String(resourceId) === String(req.user.id)) {
      return next()
    }
    
    logger.warn('非本人或管理员操作被拒绝', {
      userId: req.user.id,
      resourceId,
      path: req.path
    })
    
    return response.send(res, response.forbidden('无权限操作此资源'))
  }
}

const auth = authenticate({ requireAuth: true })
const adminAuth = authenticate({ 
  requireAuth: true, 
  permissions: [PERMISSIONS.MANAGE_USER, PERMISSIONS.MANAGE_MOVIE] 
})

module.exports = {
  authenticate,
  authorize,
  optionalAuth,
  requireRole,
  checkSelfOrAdmin,
  auth,
  adminAuth,
  hasPermission,
  PERMISSIONS,
  ROLE_PERMISSIONS
}
