const { validationResult } = require('express-validator');
const { pool } = require('../config/database');

const rateMovie = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: errors.array()[0].msg 
      });
    }

    const { movieId } = req.params;
    const { rating } = req.body;

    const [movies] = await pool.execute(
      'SELECT id FROM movies WHERE id = ?',
      [movieId]
    );

    if (movies.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '电影不存在' 
      });
    }

    const [existingRatings] = await pool.execute(
      'SELECT id, rating FROM ratings WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );

    if (existingRatings.length > 0) {
      await pool.execute(
        'UPDATE ratings SET rating = ? WHERE user_id = ? AND movie_id = ?',
        [rating, req.user.id, movieId]
      );
    } else {
      await pool.execute(
        'INSERT INTO ratings (user_id, movie_id, rating) VALUES (?, ?, ?)',
        [req.user.id, movieId, rating]
      );
    }

    const [avgResult] = await pool.execute(`
      SELECT AVG(rating) as avg_rating, COUNT(*) as count
      FROM ratings WHERE movie_id = ?
    `, [movieId]);

    const avgRating = avgResult[0].avg_rating || 0;
    const ratingCount = avgResult[0].count;

    await pool.execute(
      'UPDATE movies SET rating = ?, rating_count = ? WHERE id = ?',
      [parseFloat(avgRating.toFixed(1)), ratingCount, movieId]
    );

    res.json({
      success: true,
      message: existingRatings.length > 0 ? '评分已更新' : '评分成功',
      data: { rating, avgRating: parseFloat(avgRating.toFixed(1)), ratingCount }
    });
  } catch (error) {
    next(error);
  }
};

const createReview = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: errors.array()[0].msg 
      });
    }

    const { movieId } = req.params;
    const { content, parentId, isAnonymous = false } = req.body;

    const [movies] = await pool.execute(
      'SELECT id FROM movies WHERE id = ?',
      [movieId]
    );

    if (movies.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '电影不存在' 
      });
    }

    if (parentId) {
      const [parentReviews] = await pool.execute(
        'SELECT id, movie_id, parent_id FROM reviews WHERE id = ?',
        [parentId]
      );

      if (parentReviews.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: '父评论不存在' 
        });
      }

      if (parentReviews[0].movie_id !== parseInt(movieId)) {
        return res.status(400).json({ 
          success: false, 
          message: '父评论不属于该电影' 
        });
      }
    }

    const [configs] = await pool.execute(
      "SELECT config_value FROM system_configs WHERE config_key = 'comment_need_audit'"
    );
    
    const needAudit = configs.length > 0 ? configs[0].config_value === 'true' : true;

    const [result] = await pool.execute(`
      INSERT INTO reviews (user_id, movie_id, parent_id, content, is_anonymous, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [req.user.id, movieId, parentId || null, content, isAnonymous, needAudit ? 'pending' : 'approved']);

    if (parentId) {
      await pool.execute(
        'UPDATE reviews SET reply_count = reply_count + 1 WHERE id = ?',
        [parentId]
      );
    }

    res.json({
      success: true,
      message: needAudit ? '评论已提交，等待审核' : '评论发布成功',
      data: {
        id: result.insertId,
        status: needAudit ? 'pending' : 'approved'
      }
    });
  } catch (error) {
    next(error);
  }
};

const getReviews = async (req, res, next) => {
  try {
    const { movieId } = req.params;
    const { page = 1, limit = 20, sort = 'created_at' } = req.query;
    const offset = (page - 1) * limit;

    const validSortFields = ['created_at', 'like_count'];
    const sortField = validSortFields.includes(sort) ? sort : 'created_at';

    const [reviews] = await pool.execute(`
      SELECT r.*, 
             u.id as user_id, u.nickname, u.avatar,
             r.rating as user_rating
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.movie_id = ? AND r.parent_id IS NULL AND r.status = 'approved'
      ORDER BY r.${sortField} DESC
      LIMIT ? OFFSET ?
    `, [movieId, parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(`
      SELECT COUNT(*) as total FROM reviews 
      WHERE movie_id = ? AND parent_id IS NULL AND status = 'approved'
    `, [movieId]);

    for (const review of reviews) {
      const [replies] = await pool.execute(`
        SELECT r.*, 
               u.id as user_id, u.nickname, u.avatar,
               pu.nickname as parent_nickname
        FROM reviews r
        LEFT JOIN users u ON r.user_id = u.id
        LEFT JOIN reviews pr ON r.parent_id = pr.id
        LEFT JOIN users pu ON pr.user_id = pu.id
        WHERE r.parent_id = ? AND r.status = 'approved'
        ORDER BY r.created_at ASC
        LIMIT 5
      `, [review.id]);

      review.replies = replies;

      if (req.user) {
        const [likes] = await pool.execute(
          'SELECT id FROM likes WHERE user_id = ? AND review_id = ?',
          [req.user.id, review.id]
        );
        review.isLiked = likes.length > 0;
      }
    }

    res.json({
      success: true,
      data: {
        list: reviews,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const likeReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;

    const [reviews] = await pool.execute(
      'SELECT id FROM reviews WHERE id = ?',
      [reviewId]
    );

    if (reviews.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '评论不存在' 
      });
    }

    const [existingLikes] = await pool.execute(
      'SELECT id FROM likes WHERE user_id = ? AND review_id = ?',
      [req.user.id, reviewId]
    );

    if (existingLikes.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: '已点赞该评论' 
      });
    }

    await pool.execute(
      'INSERT INTO likes (user_id, review_id) VALUES (?, ?)',
      [req.user.id, reviewId]
    );

    await pool.execute(
      'UPDATE reviews SET like_count = like_count + 1 WHERE id = ?',
      [reviewId]
    );

    res.json({
      success: true,
      message: '点赞成功'
    });
  } catch (error) {
    next(error);
  }
};

const unlikeReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;

    await pool.execute(
      'DELETE FROM likes WHERE user_id = ? AND review_id = ?',
      [req.user.id, reviewId]
    );

    await pool.execute(
      'UPDATE reviews SET like_count = GREATEST(like_count - 1, 0) WHERE id = ?',
      [reviewId]
    );

    res.json({
      success: true,
      message: '已取消点赞'
    });
  } catch (error) {
    next(error);
  }
};

const reportReview = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: errors.array()[0].msg 
      });
    }

    const { reviewId } = req.params;
    const { reason } = req.body;

    const [reviews] = await pool.execute(
      'SELECT id FROM reviews WHERE id = ?',
      [reviewId]
    );

    if (reviews.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '评论不存在' 
      });
    }

    const [existingReports] = await pool.execute(
      'SELECT id FROM reports WHERE reporter_id = ? AND review_id = ? AND status = "pending"',
      [req.user.id, reviewId]
    );

    if (existingReports.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: '您已举报过该评论，正在处理中' 
      });
    }

    await pool.execute(
      'INSERT INTO reports (reporter_id, review_id, reason) VALUES (?, ?, ?)',
      [req.user.id, reviewId, reason]
    );

    res.json({
      success: true,
      message: '举报已提交，我们会尽快处理'
    });
  } catch (error) {
    next(error);
  }
};

const deleteReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;

    const [reviews] = await pool.execute(
      'SELECT * FROM reviews WHERE id = ?',
      [reviewId]
    );

    if (reviews.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '评论不存在' 
      });
    }

    const review = reviews[0];

    if (review.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: '无权限删除该评论' 
      });
    }

    if (review.parent_id) {
      await pool.execute(
        'UPDATE reviews SET reply_count = GREATEST(reply_count - 1, 0) WHERE id = ?',
        [review.parent_id]
      );
    }

    const [childReviews] = await pool.execute(
      'SELECT id FROM reviews WHERE parent_id = ?',
      [reviewId]
    );

    for (const child of childReviews) {
      await pool.execute('DELETE FROM likes WHERE review_id = ?', [child.id]);
    }

    await pool.execute('DELETE FROM likes WHERE review_id = ?', [reviewId]);
    await pool.execute('DELETE FROM reports WHERE review_id = ?', [reviewId]);
    await pool.execute('DELETE FROM reviews WHERE parent_id = ?', [reviewId]);
    await pool.execute('DELETE FROM reviews WHERE id = ?', [reviewId]);

    res.json({
      success: true,
      message: '评论已删除'
    });
  } catch (error) {
    next(error);
  }
};

const getUserReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [reviews] = await pool.execute(`
      SELECT r.*, 
             m.id as movie_id, m.title, m.poster,
             u.id as user_id, u.nickname, u.avatar
      FROM reviews r
      LEFT JOIN movies m ON r.movie_id = m.id
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `, [req.user.id, parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM reviews WHERE user_id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      data: {
        list: reviews,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  rateMovie,
  createReview,
  getReviews,
  likeReview,
  unlikeReview,
  reportReview,
  deleteReview,
  getUserReviews
};
