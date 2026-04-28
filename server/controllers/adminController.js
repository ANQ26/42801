const { validationResult } = require('express-validator');
const { pool } = require('../config/database');
const bcrypt = require('bcryptjs');

const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, keyword, status, role } = req.query;
    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];

    if (keyword) {
      conditions.push('(username LIKE ? OR email LIKE ? OR nickname LIKE ?)');
      const keywordStr = `%${keyword}%`;
      values.push(keywordStr, keywordStr, keywordStr);
    }

    if (status) {
      conditions.push('status = ?');
      values.push(status);
    }

    if (role) {
      conditions.push('role = ?');
      values.push(role);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [users] = await pool.execute(`
      SELECT id, username, email, nickname, avatar, bio, role, status, created_at, updated_at
      FROM users
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [...values, parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(`
      SELECT COUNT(*) as total FROM users ${whereClause}
    `, values);

    res.json({
      success: true,
      data: {
        list: users,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { status } = req.body;

    if (userId == req.user.id) {
      return res.status(400).json({ 
        success: false, 
        message: '不能修改自己的状态' 
      });
    }

    const [users] = await pool.execute('SELECT id, role FROM users WHERE id = ?', [userId]);

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    if (users[0].role === 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: '不能修改其他管理员的状态' 
      });
    }

    await pool.execute(
      'UPDATE users SET status = ? WHERE id = ?',
      [status, userId]
    );

    res.json({
      success: true,
      message: status === 'active' ? '用户已启用' : '用户已禁用'
    });
  } catch (error) {
    next(error);
  }
};

const updateUserRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (userId == req.user.id) {
      return res.status(400).json({ 
        success: false, 
        message: '不能修改自己的角色' 
      });
    }

    const [users] = await pool.execute('SELECT id FROM users WHERE id = ?', [userId]);

    if (users.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '用户不存在' 
      });
    }

    await pool.execute(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, userId]
    );

    res.json({
      success: true,
      message: '用户角色已更新'
    });
  } catch (error) {
    next(error);
  }
};

const createMovie = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: errors.array()[0].msg 
      });
    }

    const { 
      title, originalTitle, poster, description, releaseDate, 
      duration, director, actors, country, language, 
      status, isHot, categoryIds
    } = req.body;

    const [result] = await pool.execute(`
      INSERT INTO movies 
      (title, original_title, poster, description, release_date, duration, 
       director, actors, country, language, status, is_hot)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title, originalTitle || null, poster || null, description || null, 
      releaseDate || null, duration || null, director || null, 
      actors || null, country || null, language || null, 
      status || 'showing', isHot ? 1 : 0
    ]);

    const movieId = result.insertId;

    if (categoryIds && Array.isArray(categoryIds) && categoryIds.length > 0) {
      for (const categoryId of categoryIds) {
        try {
          await pool.execute(
            'INSERT INTO movie_categories (movie_id, category_id) VALUES (?, ?)',
            [movieId, categoryId]
          );
        } catch (e) {
          if (e.code !== 'ER_DUP_ENTRY') throw e;
        }
      }
    }

    res.status(201).json({
      success: true,
      message: '电影创建成功',
      data: { id: movieId }
    });
  } catch (error) {
    next(error);
  }
};

const updateMovie = async (req, res, next) => {
  try {
    const { movieId } = req.params;

    const [movies] = await pool.execute('SELECT id FROM movies WHERE id = ?', [movieId]);

    if (movies.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '电影不存在' 
      });
    }

    const { 
      title, originalTitle, poster, description, releaseDate, 
      duration, director, actors, country, language, 
      status, isHot, categoryIds
    } = req.body;

    const updateFields = [];
    const updateValues = [];

    if (title !== undefined) { updateFields.push('title = ?'); updateValues.push(title); }
    if (originalTitle !== undefined) { updateFields.push('original_title = ?'); updateValues.push(originalTitle); }
    if (poster !== undefined) { updateFields.push('poster = ?'); updateValues.push(poster); }
    if (description !== undefined) { updateFields.push('description = ?'); updateValues.push(description); }
    if (releaseDate !== undefined) { updateFields.push('release_date = ?'); updateValues.push(releaseDate); }
    if (duration !== undefined) { updateFields.push('duration = ?'); updateValues.push(duration); }
    if (director !== undefined) { updateFields.push('director = ?'); updateValues.push(director); }
    if (actors !== undefined) { updateFields.push('actors = ?'); updateValues.push(actors); }
    if (country !== undefined) { updateFields.push('country = ?'); updateValues.push(country); }
    if (language !== undefined) { updateFields.push('language = ?'); updateValues.push(language); }
    if (status !== undefined) { updateFields.push('status = ?'); updateValues.push(status); }
    if (isHot !== undefined) { updateFields.push('is_hot = ?'); updateValues.push(isHot ? 1 : 0); }

    if (updateFields.length > 0) {
      updateValues.push(movieId);
      await pool.execute(
        `UPDATE movies SET ${updateFields.join(', ')} WHERE id = ?`,
        updateValues
      );
    }

    if (categoryIds !== undefined) {
      await pool.execute('DELETE FROM movie_categories WHERE movie_id = ?', [movieId]);
      
      if (Array.isArray(categoryIds) && categoryIds.length > 0) {
        for (const categoryId of categoryIds) {
          try {
            await pool.execute(
              'INSERT INTO movie_categories (movie_id, category_id) VALUES (?, ?)',
              [movieId, categoryId]
            );
          } catch (e) {
            if (e.code !== 'ER_DUP_ENTRY') throw e;
          }
        }
      }
    }

    res.json({
      success: true,
      message: '电影更新成功'
    });
  } catch (error) {
    next(error);
  }
};

const deleteMovie = async (req, res, next) => {
  try {
    const { movieId } = req.params;

    const [movies] = await pool.execute('SELECT id FROM movies WHERE id = ?', [movieId]);

    if (movies.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '电影不存在' 
      });
    }

    const [reviews] = await pool.execute('SELECT id FROM reviews WHERE movie_id = ?', [movieId]);
    for (const review of reviews) {
      await pool.execute('DELETE FROM likes WHERE review_id = ?', [review.id]);
      await pool.execute('DELETE FROM reports WHERE review_id = ?', [review.id]);
    }

    await pool.execute('DELETE FROM watch_history WHERE movie_id = ?', [movieId]);
    await pool.execute('DELETE FROM collections WHERE movie_id = ?', [movieId]);
    await pool.execute('DELETE FROM want_to_watch WHERE movie_id = ?', [movieId]);
    await pool.execute('DELETE FROM ratings WHERE movie_id = ?', [movieId]);
    await pool.execute('DELETE FROM reviews WHERE movie_id = ?', [movieId]);
    await pool.execute('DELETE FROM shares WHERE movie_id = ?', [movieId]);
    await pool.execute('DELETE FROM movie_categories WHERE movie_id = ?', [movieId]);
    await pool.execute('DELETE FROM movies WHERE id = ?', [movieId]);

    res.json({
      success: true,
      message: '电影已删除'
    });
  } catch (error) {
    next(error);
  }
};

const getPendingReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [reviews] = await pool.execute(`
      SELECT r.*, 
             u.id as user_id, u.nickname, u.avatar,
             m.id as movie_id, m.title, m.poster
      FROM reviews r
      LEFT JOIN users u ON r.user_id = u.id
      LEFT JOIN movies m ON r.movie_id = m.id
      WHERE r.status = 'pending'
      ORDER BY r.created_at ASC
      LIMIT ? OFFSET ?
    `, [parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(
      "SELECT COUNT(*) as total FROM reviews WHERE status = 'pending'"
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

const auditReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const { status } = req.body;

    const [reviews] = await pool.execute('SELECT * FROM reviews WHERE id = ?', [reviewId]);

    if (reviews.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '评论不存在' 
      });
    }

    if (reviews[0].status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        message: '该评论已审核过' 
      });
    }

    await pool.execute(`
      UPDATE reviews SET status = ? WHERE id = ?
    `, [status, reviewId]);

    res.json({
      success: true,
      message: status === 'approved' ? '评论已通过审核' : '评论已被拒绝'
    });
  } catch (error) {
    next(error);
  }
};

const getReports = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const offset = (page - 1) * limit;

    const conditions = [];
    const values = [];

    if (status) {
      conditions.push('r.status = ?');
      values.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [reports] = await pool.execute(`
      SELECT r.*, 
             ru.id as reporter_id, ru.nickname as reporter_nickname,
             re.content as review_content,
             mu.id as review_user_id, mu.nickname as review_user_nickname,
             m.id as movie_id, m.title as movie_title
      FROM reports r
      LEFT JOIN users ru ON r.reporter_id = ru.id
      LEFT JOIN reviews re ON r.review_id = re.id
      LEFT JOIN users mu ON re.user_id = mu.id
      LEFT JOIN movies m ON re.movie_id = m.id
      ${whereClause}
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `, [...values, parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(`
      SELECT COUNT(*) as total FROM reports ${whereClause}
    `, values);

    res.json({
      success: true,
      data: {
        list: reports,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const handleReport = async (req, res, next) => {
  try {
    const { reportId } = req.params;
    const { status, handleNote, deleteReview = false } = req.body;

    const [reports] = await pool.execute('SELECT * FROM reports WHERE id = ?', [reportId]);

    if (reports.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '举报记录不存在' 
      });
    }

    if (reports[0].status !== 'pending') {
      return res.status(400).json({ 
        success: false, 
        message: '该举报已处理过' 
      });
    }

    await pool.execute(`
      UPDATE reports SET status = ?, handler_id = ?, handle_note = ?, handled_at = NOW()
      WHERE id = ?
    `, [status, req.user.id, handleNote || null, reportId]);

    if (deleteReview && reports[0].review_id) {
      const reviewId = reports[0].review_id;
      const [reviewResult] = await pool.execute('SELECT * FROM reviews WHERE id = ?', [reviewId]);
      
      if (reviewResult.length > 0) {
        const review = reviewResult[0];
        
        if (review.parent_id) {
          await pool.execute(
            'UPDATE reviews SET reply_count = GREATEST(reply_count - 1, 0) WHERE id = ?',
            [review.parent_id]
          );
        }
        
        await pool.execute('DELETE FROM likes WHERE review_id = ?', [reviewId]);
        await pool.execute('DELETE FROM reports WHERE review_id = ?', [reviewId]);
        await pool.execute('DELETE FROM reviews WHERE parent_id = ?', [reviewId]);
        await pool.execute('DELETE FROM reviews WHERE id = ?', [reviewId]);
      }
    }

    res.json({
      success: true,
      message: '举报已处理'
    });
  } catch (error) {
    next(error);
  }
};

const getStatistics = async (req, res, next) => {
  try {
    const [userStats] = await pool.execute(`
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_users,
        COUNT(CASE WHEN status = 'banned' THEN 1 END) as banned_users,
        COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_users
      FROM users
    `);

    const [movieStats] = await pool.execute(`
      SELECT 
        COUNT(*) as total_movies,
        SUM(rating_count) as total_ratings,
        SUM(view_count) as total_views,
        SUM(collect_count) as total_collections,
        AVG(rating) as avg_rating
      FROM movies
    `);

    const [reviewStats] = await pool.execute(`
      SELECT 
        COUNT(*) as total_reviews,
        COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_reviews,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_reviews,
        SUM(like_count) as total_likes
      FROM reviews
    `);

    const [reportStats] = await pool.execute(`
      SELECT 
        COUNT(*) as total_reports,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_reports
      FROM reports
    `);

    const [recentActivities] = await pool.execute(`
      (
        SELECT 
          'user' as type,
          id,
          username as title,
          '新用户注册' as action,
          created_at
        FROM users
        ORDER BY created_at DESC
        LIMIT 5
      )
      UNION ALL
      (
        SELECT 
          'review' as type,
          id,
          content as title,
          '新评论' as action,
          created_at
        FROM reviews
        ORDER BY created_at DESC
        LIMIT 5
      )
      ORDER BY created_at DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      data: {
        users: userStats[0],
        movies: movieStats[0],
        reviews: reviewStats[0],
        reports: reportStats[0],
        recentActivities
      }
    });
  } catch (error) {
    next(error);
  }
};

const getSystemConfigs = async (req, res, next) => {
  try {
    const [configs] = await pool.execute(
      'SELECT * FROM system_configs ORDER BY id ASC'
    );

    const configMap = {};
    configs.forEach(config => {
      configMap[config.config_key] = {
        value: config.config_value,
        description: config.description
      };
    });

    res.json({
      success: true,
      data: configMap
    });
  } catch (error) {
    next(error);
  }
};

const updateSystemConfig = async (req, res, next) => {
  try {
    const { key } = req.params;
    const { value } = req.body;

    const [configs] = await pool.execute(
      'SELECT * FROM system_configs WHERE config_key = ?',
      [key]
    );

    if (configs.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '配置项不存在' 
      });
    }

    await pool.execute(
      'UPDATE system_configs SET config_value = ? WHERE config_key = ?',
      [value, key]
    );

    res.json({
      success: true,
      message: '配置已更新'
    });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, description, sortOrder } = req.body;

    const [result] = await pool.execute(
      'INSERT INTO categories (name, description, sort_order) VALUES (?, ?, ?)',
      [name, description || null, sortOrder || 0]
    );

    res.status(201).json({
      success: true,
      message: '分类创建成功',
      data: { id: result.insertId }
    });
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    const { name, description, sortOrder } = req.body;

    const [categories] = await pool.execute('SELECT id FROM categories WHERE id = ?', [categoryId]);

    if (categories.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '分类不存在' 
      });
    }

    await pool.execute(
      'UPDATE categories SET name = ?, description = ?, sort_order = ? WHERE id = ?',
      [name, description || null, sortOrder || 0, categoryId]
    );

    res.json({
      success: true,
      message: '分类更新成功'
    });
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const { categoryId } = req.params;

    const [categories] = await pool.execute('SELECT id FROM categories WHERE id = ?', [categoryId]);

    if (categories.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '分类不存在' 
      });
    }

    await pool.execute('DELETE FROM movie_categories WHERE category_id = ?', [categoryId]);
    await pool.execute('DELETE FROM categories WHERE id = ?', [categoryId]);

    res.json({
      success: true,
      message: '分类已删除'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  updateUserStatus,
  updateUserRole,
  createMovie,
  updateMovie,
  deleteMovie,
  getPendingReviews,
  auditReview,
  getReports,
  handleReport,
  getStatistics,
  getSystemConfigs,
  updateSystemConfig,
  createCategory,
  updateCategory,
  deleteCategory
};
