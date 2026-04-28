const { validationResult } = require('express-validator');
const { pool } = require('../config/database');

const getMovieList = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      categoryId, 
      status, 
      sort = 'created_at',
      order = 'desc',
      keyword
    } = req.query;

    const offset = (page - 1) * limit;
    const conditions = [];
    const values = [];

    if (categoryId) {
      conditions.push(`m.id IN (SELECT movie_id FROM movie_categories WHERE category_id = ?)`);
      values.push(categoryId);
    }

    if (status) {
      conditions.push('m.status = ?');
      values.push(status);
    }

    if (keyword) {
      conditions.push('(m.title LIKE ? OR m.original_title LIKE ? OR m.description LIKE ?)');
      const keywordStr = `%${keyword}%`;
      values.push(keywordStr, keywordStr, keywordStr);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const validSortFields = ['created_at', 'rating', 'view_count', 'collect_count', 'release_date'];
    const sortField = validSortFields.includes(sort) ? sort : 'created_at';
    const orderDirection = order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const [movies] = await pool.execute(`
      SELECT m.*, 
             GROUP_CONCAT(c.id SEPARATOR ',') as category_ids,
             GROUP_CONCAT(c.name SEPARATOR ',') as category_names
      FROM movies m
      LEFT JOIN movie_categories mc ON m.id = mc.movie_id
      LEFT JOIN categories c ON mc.category_id = c.id
      ${whereClause}
      GROUP BY m.id
      ORDER BY m.${sortField} ${orderDirection}
      LIMIT ? OFFSET ?
    `, [...values, parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(`
      SELECT COUNT(DISTINCT m.id) as total 
      FROM movies m
      ${categoryId ? 'LEFT JOIN movie_categories mc ON m.id = mc.movie_id' : ''}
      ${whereClause}
    `, values);

    res.json({
      success: true,
      data: {
        list: movies.map(movie => ({
          ...movie,
          category_ids: movie.category_ids ? movie.category_ids.split(',').map(Number) : [],
          category_names: movie.category_names ? movie.category_names.split(',') : []
        })),
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

const getMovieDetail = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [movies] = await pool.execute(`
      SELECT m.*, 
             GROUP_CONCAT(c.id SEPARATOR ',') as category_ids,
             GROUP_CONCAT(c.name SEPARATOR ',') as category_names
      FROM movies m
      LEFT JOIN movie_categories mc ON m.id = mc.movie_id
      LEFT JOIN categories c ON mc.category_id = c.id
      WHERE m.id = ?
      GROUP BY m.id
    `, [id]);

    if (movies.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '电影不存在' 
      });
    }

    const movie = {
      ...movies[0],
      category_ids: movies[0].category_ids ? movies[0].category_ids.split(',').map(Number) : [],
      category_names: movies[0].category_names ? movies[0].category_names.split(',') : []
    };

    if (req.user) {
      const [watched] = await pool.execute(
        'SELECT id FROM watch_history WHERE user_id = ? AND movie_id = ?',
        [req.user.id, id]
      );
      const [collected] = await pool.execute(
        'SELECT id FROM collections WHERE user_id = ? AND movie_id = ?',
        [req.user.id, id]
      );
      const [wanted] = await pool.execute(
        'SELECT id FROM want_to_watch WHERE user_id = ? AND movie_id = ?',
        [req.user.id, id]
      );
      const [ratings] = await pool.execute(
        'SELECT rating FROM ratings WHERE user_id = ? AND movie_id = ?',
        [req.user.id, id]
      );

      movie.userStatus = {
        isWatched: watched.length > 0,
        isCollected: collected.length > 0,
        isWanted: wanted.length > 0,
        userRating: ratings.length > 0 ? ratings[0].rating : null
      };
    }

    res.json({
      success: true,
      data: movie
    });
  } catch (error) {
    next(error);
  }
};

const getHotMovies = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const [movies] = await pool.execute(`
      SELECT m.*, 
             GROUP_CONCAT(c.id SEPARATOR ',') as category_ids,
             GROUP_CONCAT(c.name SEPARATOR ',') as category_names
      FROM movies m
      LEFT JOIN movie_categories mc ON m.id = mc.movie_id
      LEFT JOIN categories c ON mc.category_id = c.id
      WHERE m.is_hot = 1 AND m.status = 'showing'
      GROUP BY m.id
      ORDER BY m.rating DESC, m.view_count DESC
      LIMIT ?
    `, [parseInt(limit)]);

    res.json({
      success: true,
      data: movies.map(movie => ({
        ...movie,
        category_ids: movie.category_ids ? movie.category_ids.split(',').map(Number) : [],
        category_names: movie.category_names ? movie.category_names.split(',') : []
      }))
    });
  } catch (error) {
    next(error);
  }
};

const getTopRatedMovies = async (req, res, next) => {
  try {
    const { limit = 20 } = req.query;

    const [movies] = await pool.execute(`
      SELECT m.*, 
             GROUP_CONCAT(c.id SEPARATOR ',') as category_ids,
             GROUP_CONCAT(c.name SEPARATOR ',') as category_names
      FROM movies m
      LEFT JOIN movie_categories mc ON m.id = mc.movie_id
      LEFT JOIN categories c ON mc.category_id = c.id
      WHERE m.rating_count > 0
      GROUP BY m.id
      ORDER BY m.rating DESC, m.rating_count DESC
      LIMIT ?
    `, [parseInt(limit)]);

    res.json({
      success: true,
      data: movies.map(movie => ({
        ...movie,
        category_ids: movie.category_ids ? movie.category_ids.split(',').map(Number) : [],
        category_names: movie.category_names ? movie.category_names.split(',') : []
      }))
    });
  } catch (error) {
    next(error);
  }
};

const getCategories = async (req, res, next) => {
  try {
    const [categories] = await pool.execute(
      'SELECT * FROM categories ORDER BY sort_order ASC, id ASC'
    );

    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    next(error);
  }
};

const searchMovies = async (req, res, next) => {
  try {
    const { keyword, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    if (!keyword || keyword.trim() === '') {
      return res.status(400).json({ 
        success: false, 
        message: '请输入搜索关键词' 
      });
    }

    const keywordStr = `%${keyword.trim()}%`;

    const [movies] = await pool.execute(`
      SELECT m.*, 
             GROUP_CONCAT(c.id SEPARATOR ',') as category_ids,
             GROUP_CONCAT(c.name SEPARATOR ',') as category_names
      FROM movies m
      LEFT JOIN movie_categories mc ON m.id = mc.movie_id
      LEFT JOIN categories c ON mc.category_id = c.id
      WHERE m.title LIKE ? OR m.original_title LIKE ? OR m.description LIKE ? OR m.director LIKE ?
      GROUP BY m.id
      ORDER BY 
        CASE 
          WHEN m.title LIKE ? THEN 1
          WHEN m.original_title LIKE ? THEN 2
          ELSE 3
        END,
        m.rating DESC
      LIMIT ? OFFSET ?
    `, [keywordStr, keywordStr, keywordStr, keywordStr, keywordStr, keywordStr, parseInt(limit), parseInt(offset)]);

    const [countResult] = await pool.execute(`
      SELECT COUNT(*) as total 
      FROM movies 
      WHERE title LIKE ? OR original_title LIKE ? OR description LIKE ? OR director LIKE ?
    `, [keywordStr, keywordStr, keywordStr, keywordStr]);

    res.json({
      success: true,
      data: {
        list: movies.map(movie => ({
          ...movie,
          category_ids: movie.category_ids ? movie.category_ids.split(',').map(Number) : [],
          category_names: movie.category_names ? movie.category_names.split(',') : []
        })),
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        keyword: keyword.trim()
      }
    });
  } catch (error) {
    next(error);
  }
};

const shareMovie = async (req, res, next) => {
  try {
    const { movieId } = req.params;
    const { platform, shareText } = req.body;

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

    await pool.execute(
      'INSERT INTO shares (user_id, movie_id, platform, share_text) VALUES (?, ?, ?, ?)',
      [req.user.id, movieId, platform || 'web', shareText || '']
    );

    res.json({
      success: true,
      message: '分享记录已保存'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMovieList,
  getMovieDetail,
  getHotMovies,
  getTopRatedMovies,
  getCategories,
  searchMovies,
  shareMovie
};
