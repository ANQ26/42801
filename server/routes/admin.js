const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { adminAuth } = require('../middlewares/auth');
const adminController = require('../controllers/adminController');

router.use(adminAuth);

router.get('/users', adminController.getUsers);

router.put('/users/:userId/status', adminController.updateUserStatus);

router.put('/users/:userId/role', adminController.updateUserRole);

router.post('/movies', [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('电影标题不能为空')
], adminController.createMovie);

router.put('/movies/:movieId', adminController.updateMovie);

router.delete('/movies/:movieId', adminController.deleteMovie);

router.get('/reviews/pending', adminController.getPendingReviews);

router.put('/reviews/:reviewId/audit', adminController.auditReview);

router.get('/reports', adminController.getReports);

router.put('/reports/:reportId/handle', adminController.handleReport);

router.get('/statistics', adminController.getStatistics);

router.get('/configs', adminController.getSystemConfigs);

router.put('/configs/:key', adminController.updateSystemConfig);

router.post('/categories', adminController.createCategory);

router.put('/categories/:categoryId', adminController.updateCategory);

router.delete('/categories/:categoryId', adminController.deleteCategory);

module.exports = router;
