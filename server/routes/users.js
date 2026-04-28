const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { auth } = require('../middlewares/auth');
const userController = require('../controllers/userController');

router.get('/profile', auth, (req, res) => {
  res.json({
    success: true,
    data: req.user
  });
});

router.put('/profile', auth, [
  body('nickname')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('昵称长度不能超过50个字符'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('个人简介长度不能超过500个字符')
], userController.updateProfile);

router.get('/watch-history', auth, userController.getWatchHistory);
router.post('/watch-history/:movieId', auth, userController.addToWatchHistory);
router.delete('/watch-history/:movieId', auth, userController.removeFromWatchHistory);

router.get('/collections', auth, userController.getCollections);
router.post('/collections/:movieId', auth, userController.addToCollections);
router.delete('/collections/:movieId', auth, userController.removeFromCollections);

router.get('/want-to-watch', auth, userController.getWantToWatch);
router.post('/want-to-watch/:movieId', auth, userController.addWantToWatch);
router.delete('/want-to-watch/:movieId', auth, userController.removeWantToWatch);

router.get('/movie-status/:movieId', auth, userController.getUserStatus);

module.exports = router;
