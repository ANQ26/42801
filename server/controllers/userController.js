const { validationResult } = require('express-validator');
const { pool } = require('../config/database');

const updateProfile = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        message: errors.array()[0].msg 
      });
    }

    const { nickname, bio, avatar } = req.body;

    const updateFields = [];
    const updateValues = [];

    if (nickname !== undefined) {
      updateFields.push('nickname = ?');
      updateValues.push(nickname);
    }
    if (bio !== undefined) {
      updateFields.push('bio = ?');
      updateValues.push(bio);
    }
    if (avatar !== undefined) {
      updateFields.push('avatar = ?');
      updateValues.push(avatar);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: '没有要更新的内容' 
      });
    }

    updateValues.push(req.user.id);

    await pool.execute(
      `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );

    const [users] = await pool.execute(
      'SELECT id, username, email, nickname, avatar, bio, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      message: '个人信息更新成功',
      data: users[0]
    });
  } catch (error) {
    next(error);
  }
};

const getWatchHistory = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [history] = await pool.execute(`
      SELECT wh.*, 
             m.id as movie_id, m.title, m.poster, m.rating, m.duration,
             u.nickname as user_nickname, u.avatar as user_avatar
      FROM watch_history wh
      LEFT JOIN movies m ON wh.movie_id = m.id
      LEFT JOIN users u ON wh.user_id = u.id
      WHERE wh.user_id = ?
      ORDER BY wh.created_at DESC
      LIMIT ? OFFSET ?
    `, [req.user.id, parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM watch_history WHERE user_id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      data: {
        list: history,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const addToWatchHistory = async (req, res, next) => {
  try {
    const { movieId } = req.params;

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

    const [existing] = await pool.execute(
      'SELECT id FROM watch_history WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );

    if (existing.length > 0) {
      await pool.execute(
        'UPDATE watch_history SET watch_date = CURDATE(), created_at = CURRENT_TIMESTAMP WHERE user_id = ? AND movie_id = ?',
        [req.user.id, movieId]
      );
    } else {
      await pool.execute(
        'INSERT INTO watch_history (user_id, movie_id, watch_date) VALUES (?, ?, CURDATE())',
        [req.user.id, movieId]
      );
    }

    await pool.execute(
      'UPDATE movies SET view_count = view_count + 1 WHERE id = ?',
      [movieId]
    );

    res.json({
      success: true,
      message: '已添加到观影历史'
    });
  } catch (error) {
    next(error);
  }
};

const removeFromWatchHistory = async (req, res, next) => {
  try {
    const { movieId } = req.params;

    await pool.execute(
      'DELETE FROM watch_history WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );

    res.json({
      success: true,
      message: '已从观影历史中移除'
    });
  } catch (error) {
    next(error);
  }
};

const getCollections = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [collections] = await pool.execute(`
      SELECT c.*, 
             m.id as movie_id, m.title, m.poster, m.rating, m.duration, m.release_date,
             u.nickname as user_nickname
      FROM collections c
      LEFT JOIN movies m ON c.movie_id = m.id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.user_id = ?
      ORDER BY c.created_at DESC
      LIMIT ? OFFSET ?
    `, [req.user.id, parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM collections WHERE user_id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      data: {
        list: collections,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const addToCollections = async (req, res, next) => {
  try {
    const { movieId } = req.params;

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

    const [existing] = await pool.execute(
      'SELECT id FROM collections WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: '已收藏该电影' 
      });
    }

    await pool.execute(
      'INSERT INTO collections (user_id, movie_id) VALUES (?, ?)',
      [req.user.id, movieId]
    );

    await pool.execute(
      'UPDATE movies SET collect_count = collect_count + 1 WHERE id = ?',
      [movieId]
    );

    res.json({
      success: true,
      message: '收藏成功'
    });
  } catch (error) {
    next(error);
  }
};

const removeFromCollections = async (req, res, next) => {
  try {
    const { movieId } = req.params;

    await pool.execute(
      'DELETE FROM collections WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );

    await pool.execute(
      'UPDATE movies SET collect_count = GREATEST(collect_count - 1, 0) WHERE id = ?',
      [movieId]
    );

    res.json({
      success: true,
      message: '已取消收藏'
    });
  } catch (error) {
    next(error);
  }
};

const getWantToWatch = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const [wantList] = await pool.execute(`
      SELECT w.*, 
             m.id as movie_id, m.title, m.poster, m.rating, m.duration, m.release_date,
             u.nickname as user_nickname
      FROM want_to_watch w
      LEFT JOIN movies m ON w.movie_id = m.id
      LEFT JOIN users u ON w.user_id = u.id
      WHERE w.user_id = ?
      ORDER BY w.created_at DESC
      LIMIT ? OFFSET ?
    `, [req.user.id, parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM want_to_watch WHERE user_id = ?',
      [req.user.id]
    );

    res.json({
      success: true,
      data: {
        list: wantList,
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const addWantToWatch = async (req, res, next) => {
  try {
    const { movieId } = req.params;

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

    const [existing] = await pool.execute(
      'SELECT id FROM want_to_watch WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: '已标记想看' 
      });
    }

    await pool.execute(
      'INSERT INTO want_to_watch (user_id, movie_id) VALUES (?, ?)',
      [req.user.id, movieId]
    );

    await pool.execute(
      'UPDATE movies SET want_count = want_count + 1 WHERE id = ?',
      [movieId]
    );

    res.json({
      success: true,
      message: '标记想看成功'
    });
  } catch (error) {
    next(error);
  }
};

const removeWantToWatch = async (req, res, next) => {
  try {
    const { movieId } = req.params;

    await pool.execute(
      'DELETE FROM want_to_watch WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );

    await pool.execute(
      'UPDATE movies SET want_count = GREATEST(want_count - 1, 0) WHERE id = ?',
      [movieId]
    );

    res.json({
      success: true,
      message: '已取消标记'
    });
  } catch (error) {
    next(error);
  }
};

const getUserStatus = async (req, res, next) => {
  try {
    const { movieId } = req.params;

    const status = {
      isWatched: false,
      isCollected: false,
      isWanted: false,
      userRating: null
    };

    const [watched] = await pool.execute(
      'SELECT id FROM watch_history WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );
    status.isWatched = watched.length > 0;

    const [collected] = await pool.execute(
      'SELECT id FROM collections WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );
    status.isCollected = collected.length > 0;

    const [wanted] = await pool.execute(
      'SELECT id FROM want_to_watch WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );
    status.isWanted = wanted.length > 0;

    const [ratings] = await pool.execute(
      'SELECT rating FROM ratings WHERE user_id = ? AND movie_id = ?',
      [req.user.id, movieId]
    );
    if (ratings.length > 0) {
      status.userRating = ratings[0].rating;
    }

    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateProfile,
  getWatchHistory,
  addToWatchHistory,
  removeFromWatchHistory,
  getCollections,
  addToCollections,
  removeFromCollections,
  getWantToWatch,
  addWantToWatch,
  removeWantToWatch,
  getUserStatus
};
