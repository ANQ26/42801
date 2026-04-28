const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { authenticate, authorize, PERMISSIONS } = require('../middlewares/permission');
const response = require('../utils/response');
const authController = require('../controllers/authController');

router.post('/register', [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('用户名不能为空')
    .isLength({ min: 3, max: 50 })
    .withMessage('用户名长度应为3-50个字符')
    .matches(/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/)
    .withMessage('用户名只能包含字母、数字、下划线和中文'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('邮箱不能为空')
    .isEmail()
    .withMessage('请输入有效的邮箱地址')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('密码不能为空')
    .isLength({ min: 6, max: 128 })
    .withMessage('密码长度应为6-128个字符')
    .matches(/^(?=.*[a-zA-Z])(?=.*[0-9])/)
    .withMessage('密码需包含至少一个字母和一个数字')
], (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(
      errors.array()[0].msg,
      errors.array()
    ));
  }
  
  next();
}, authController.register);

router.post('/login', [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('用户名或邮箱不能为空'),
  body('password')
    .notEmpty()
    .withMessage('密码不能为空')
], (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, authController.login);

router.get('/me', authenticate(), authController.getCurrentUser);

router.put('/password', authenticate(), [
  body('oldPassword')
    .notEmpty()
    .withMessage('原密码不能为空'),
  body('newPassword')
    .notEmpty()
    .withMessage('新密码不能为空')
    .isLength({ min: 6, max: 128 })
    .withMessage('密码长度应为6-128个字符')
    .matches(/^(?=.*[a-zA-Z])(?=.*[0-9])/)
    .withMessage('密码需包含至少一个字母和一个数字')
], (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, authController.changePassword);

module.exports = router;
