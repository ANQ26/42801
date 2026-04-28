const express = require('express');
const router = express.Router();
const { auth, optionalAuth } = require('../middlewares/auth');
const movieController = require('../controllers/movieController');

router.get('/', movieController.getMovieList);

router.get('/categories', movieController.getCategories);

router.get('/hot', movieController.getHotMovies);

router.get('/top-rated', movieController.getTopRatedMovies);

router.get('/search', movieController.searchMovies);

router.get('/:id', optionalAuth, movieController.getMovieDetail);

router.post('/:movieId/share', auth, movieController.shareMovie);

module.exports = router;
