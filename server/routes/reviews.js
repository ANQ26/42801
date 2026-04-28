const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { auth, optionalAuth } = require('../middlewares/auth');
const reviewController = require('../controllers/reviewController');

router.put('/rate/:movieId', auth, [
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('评分必须在1-5之间')
], reviewController.rateMovie);

router.post('/movie/:movieId', auth, [
  body('content')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('评论内容长度应为1-500个字符')
], reviewController.createReview);

router.get('/movie/:movieId', optionalAuth, reviewController.getReviews);

router.get('/my', auth, reviewController.getUserReviews);

router.post('/like/:reviewId', auth, reviewController.likeReview);
router.delete('/like/:reviewId', auth, reviewController.unlikeReview);

router.post('/report/:reviewId', auth, [
  body('reason')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('举报原因不能为空且不能超过500个字符')
], reviewController.reportReview);

router.delete('/:reviewId', auth, reviewController.deleteReview);

module.exports = router;
