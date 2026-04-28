const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const { authenticate, checkSelfOrAdmin, PERMISSIONS } = require('../middlewares/permission');
const response = require('../utils/response');
const userController = require('../controllers/userController');

router.use(authenticate());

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

const validateMovieIdParam = [
  param('movieId')
    .notEmpty()
    .withMessage('电影ID不能为空')
    .isInt({ min: 1 })
    .withMessage('电影ID必须是有效的正整数')
    .toInt()
];

router.get('/profile', (req, res) => {
  const { maskUserResponse } = require('../utils/security');
  response.send(res, response.success(maskUserResponse(req.user)));
});

router.put('/profile', [
  body('nickname')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('昵称长度不能超过50个字符'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('个人简介长度不能超过500个字符'),
  body('avatar')
    .optional()
    .trim()
    .isURL()
    .withMessage('头像链接格式不正确')
], (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.updateProfile);

router.get('/watch-history', validatePagination, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.getWatchHistory);

router.post('/watch-history/:movieId', validateMovieIdParam, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.addToWatchHistory);

router.delete('/watch-history/:movieId', validateMovieIdParam, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.removeFromWatchHistory);

router.get('/collections', validatePagination, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.getCollections);

router.post('/collections/:movieId', validateMovieIdParam, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.addToCollections);

router.delete('/collections/:movieId', validateMovieIdParam, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.removeFromCollections);

router.get('/want-to-watch', validatePagination, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.getWantToWatch);

router.post('/want-to-watch/:movieId', validateMovieIdParam, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.addWantToWatch);

router.delete('/want-to-watch/:movieId', validateMovieIdParam, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.removeWantToWatch);

router.get('/movie-status/:movieId', validateMovieIdParam, (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return response.send(res, response.badRequest(errors.array()[0].msg));
  }
  
  next();
}, userController.getUserStatus);

module.exports = router;
