const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { auth } = require('../middlewares/auth');
const authController = require('../controllers/authController');

router.post('/register', [
  body('username')
    .trim()
    .isLength({ min: 3, max: 50 })
    .withMessage('用户名长度应为3-50个字符'),
  body('email')
    .isEmail()
    .withMessage('请输入有效的邮箱地址'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('密码长度至少为6个字符')
], authController.register);

router.post('/login', [
  body('username')
    .notEmpty()
    .withMessage('用户名或邮箱不能为空'),
  body('password')
    .notEmpty()
    .withMessage('密码不能为空')
], authController.login);

router.get('/me', auth, authController.getCurrentUser);

router.put('/password', auth, [
  body('oldPassword')
    .notEmpty()
    .withMessage('原密码不能为空'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('新密码长度至少为6个字符')
], authController.changePassword);

module.exports = router;
