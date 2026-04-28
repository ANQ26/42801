const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  let statusCode = err.statusCode || 500;
  let message = err.message || '服务器内部错误';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = '数据验证失败';
  }

  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 400;
    if (err.message.includes('username')) {
      message = '用户名已存在';
    } else if (err.message.includes('email')) {
      message = '邮箱已被注册';
    } else {
      message = '数据已存在';
    }
  }

  if (err.code === 'ER_NO_DEFAULT_FOR_FIELD') {
    statusCode = 400;
    message = '缺少必要字段';
  }

  if (process.env.NODE_ENV === 'development') {
    res.status(statusCode).json({
      success: false,
      message,
      error: err.message,
      stack: err.stack
    });
  } else {
    res.status(statusCode).json({
      success: false,
      message
    });
  }
};

module.exports = errorHandler;
