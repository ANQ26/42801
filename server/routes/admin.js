const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticate, authorize, requireRole, PERMISSIONS } = require('../middlewares/permission');
const response = require('../utils/response');
const adminController = require('../controllers/adminController');

router.use(authenticate({ requireAuth: true }));
router.use(requireRole('admin', 'super_admin'));
router.use(authorize(PERMISSIONS.MANAGE_USER, PERMISSIONS.MANAGE_MOVIE));

const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('页码必须大于0')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('每页数量应在1-100之间')
    .toInt()
];

const validateIdParam = (paramName = 'id') => [
  param(paramName)
    .notEmpty()
    .withMessage('ID不能为空')
    .isInt({ min: 1 })
    .withMessage('ID必须是有效的正整数')
    .toInt()
];

const validateParams = (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg, errors.array()));
  }
  
  next();
};

router.get('/users', [
  ...validatePagination,
  query('keyword').optional().trim(),
  query('status').optional().isIn(['active', 'banned']).withMessage('状态值无效'),
  query('role').optional().isIn(['user', 'admin']).withMessage('角色值无效')
], validateParams, adminController.getUsers);

router.put('/users/:userId/status', [
  ...validateIdParam('userId'),
  body('status')
    .notEmpty()
    .withMessage('状态不能为空')
    .isIn(['active', 'banned'])
    .withMessage('状态值必须是 active 或 banned')
], validateParams, adminController.updateUserStatus);

router.put('/users/:userId/role', [
  ...validateIdParam('userId'),
  body('role')
    .notEmpty()
    .withMessage('角色不能为空')
    .isIn(['user', 'admin'])
    .withMessage('角色值必须是 user 或 admin')
], validateParams, adminController.updateUserRole);

router.post('/movies', [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('电影标题不能为空')
    .isLength({ max: 200 })
    .withMessage('电影标题长度不能超过200个字符'),
  body('original_title')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('原片名长度不能超过200个字符'),
  body('poster')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('海报链接长度不能超过500个字符'),
  body('description')
    .optional()
    .trim(),
  body('release_date')
    .optional()
    .isDate()
    .withMessage('上映日期格式不正确'),
  body('duration')
    .optional()
    .isInt({ min: 1 })
    .withMessage('片长必须大于0')
    .toInt(),
  body('director')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('导演名称长度不能超过200个字符'),
  body('actors')
    .optional()
    .trim(),
  body('country')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('国家长度不能超过100个字符'),
  body('language')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('语言长度不能超过50个字符'),
  body('status')
    .optional()
    .isIn(['showing', 'coming', 'offline'])
    .withMessage('状态值无效'),
  body('is_hot')
    .optional()
    .isBoolean()
    .withMessage('is_hot 必须是布尔值')
    .toBoolean(),
  body('category_ids')
    .optional()
    .isArray()
    .withMessage('分类ID必须是数组')
], validateParams, adminController.createMovie);

router.put('/movies/:movieId', [
  ...validateIdParam('movieId'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('电影标题不能为空')
    .isLength({ max: 200 })
    .withMessage('电影标题长度不能超过200个字符'),
  body('status')
    .optional()
    .isIn(['showing', 'coming', 'offline'])
    .withMessage('状态值无效'),
  body('is_hot')
    .optional()
    .isBoolean()
    .withMessage('is_hot 必须是布尔值')
    .toBoolean()
], validateParams, adminController.updateMovie);

router.delete('/movies/:movieId', validateIdParam('movieId'), validateParams, adminController.deleteMovie);

router.get('/reviews/pending', validatePagination, validateParams, adminController.getPendingReviews);

router.put('/reviews/:reviewId/audit', [
  ...validateIdParam('reviewId'),
  body('status')
    .notEmpty()
    .withMessage('状态不能为空')
    .isIn(['approved', 'rejected'])
    .withMessage('状态值必须是 approved 或 rejected')
], validateParams, adminController.auditReview);

router.get('/reports', [
  ...validatePagination,
  query('status')
    .optional()
    .isIn(['pending', 'resolved', 'dismissed'])
    .withMessage('状态值无效')
], validateParams, adminController.getReports);

router.put('/reports/:reportId/handle', [
  ...validateIdParam('reportId'),
  body('status')
    .notEmpty()
    .withMessage('状态不能为空')
    .isIn(['resolved', 'dismissed'])
    .withMessage('状态值必须是 resolved 或 dismissed'),
  body('handleNote')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('处理备注长度不能超过500个字符'),
  body('deleteReview')
    .optional()
    .isBoolean()
    .withMessage('deleteReview 必须是布尔值')
    .toBoolean()
], validateParams, adminController.handleReport);

router.get('/statistics', adminController.getStatistics);

router.get('/configs', adminController.getSystemConfigs);

router.put('/configs/:key', [
  param('key')
    .notEmpty()
    .withMessage('配置键不能为空')
    .trim()
    .isLength({ max: 100 })
    .withMessage('配置键长度不能超过100个字符'),
  body('value')
    .notEmpty()
    .withMessage('配置值不能为空')
], validateParams, adminController.updateSystemConfig);

router.post('/categories', [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('分类名称不能为空')
    .isLength({ max: 50 })
    .withMessage('分类名称长度不能超过50个字符'),
  body('description')
    .optional()
    .trim(),
  body('sortOrder')
    .optional()
    .isInt()
    .withMessage('排序值必须是整数')
    .toInt()
], validateParams, adminController.createCategory);

router.put('/categories/:categoryId', [
  ...validateIdParam('categoryId'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('分类名称不能为空')
    .isLength({ max: 50 })
    .withMessage('分类名称长度不能超过50个字符'),
  body('sortOrder')
    .optional()
    .isInt()
    .withMessage('排序值必须是整数')
    .toInt()
], validateParams, adminController.updateCategory);

router.delete('/categories/:categoryId', validateIdParam('categoryId'), validateParams, adminController.deleteCategory);

module.exports = router;
