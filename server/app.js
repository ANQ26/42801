const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const { testConnection } = require('./config/database');
const response = require('./utils/response');
const { createLogger } = require('./utils/logger');

const { generalLimiter, sensitiveLimiter, loginLimiter, registerLimiter, commentLimiter } = require('./middlewares/rateLimiter');
const { defaultProtector, strictProtector } = require('./middlewares/duplicateSubmit');
const { defaultLogMiddleware, sensitiveLogMiddleware } = require('./middlewares/operationLog');
const { enhancedErrorHandler, notFoundHandler } = require('./middlewares/enhancedErrorHandler');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const movieRoutes = require('./routes/movies');
const reviewRoutes = require('./routes/reviews');
const adminRoutes = require('./routes/admin');

const logger = createLogger('app', 'system');

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

app.set('trust proxy', true);

app.use(helmet({
  contentSecurityPolicy: NODE_ENV === 'production',
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  noSniff: true,
  xssFilter: true,
  hidePoweredBy: true,
  permittedCrossDomainPolicies: { policy: 'none' }
}));

app.disable('x-powered-by');

app.use(cors({
  origin: function(origin, callback) {
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || '*').split(',').map(o => o.trim());
    
    if (allowedOrigins.includes('*') || !origin) {
      return callback(null, true);
    }
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    logger.warn('CORS 阻止请求', { origin, allowedOrigins });
    return callback(new Error('Not allowed by CORS'), false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'X-Nonce'],
  exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset', 'Retry-After'],
  maxAge: 86400
}));

app.use(express.json({ 
  limit: '10mb',
  strict: true,
  type: ['application/json', 'application/*+json']
}));

app.use(express.urlencoded({ 
  extended: true, 
  limit: '10mb',
  parameterLimit: 1000
}));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

if (NODE_ENV !== 'test') {
  app.use(generalLimiter);
}

app.use(defaultLogMiddleware);

app.get('/', (req, res) => {
  response.send(res, response.success({
    service: '影评天下 API',
    version: '2.0.0',
    environment: NODE_ENV,
    timestamp: new Date().toISOString(),
    documentation: {
      auth: '/api/auth',
      users: '/api/users',
      movies: '/api/movies',
      reviews: '/api/reviews',
      admin: '/api/admin'
    }
  }, 'API 服务正常运行'));
});

app.get('/health', (req, res) => {
  response.send(res, response.success({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    pid: process.pid
  }));
});

app.get('/api/health', (req, res) => {
  response.send(res, response.success({
    status: 'healthy',
    timestamp: new Date().toISOString()
  }));
});

app.use('/api/auth', loginLimiter);
app.use('/api/auth/register', registerLimiter);
app.use('/api/auth', authRoutes);

app.use('/api/users', strictProtector);
app.use('/api/users', userRoutes);

app.use('/api/movies', movieRoutes);

app.use('/api/reviews', commentLimiter);
app.use('/api/reviews', strictProtector);
app.use('/api/reviews', reviewRoutes);

app.use('/api/admin', sensitiveLimiter);
app.use('/api/admin', sensitiveLogMiddleware);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);

app.use(enhancedErrorHandler);

process.on('uncaughtException', (err) => {
  logger.fatal('未捕获的异常', {
    error: err.message,
    stack: err.stack
  });
  
  setTimeout(() => {
    process.exit(1);
  }, 1000);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('未处理的 Promise 拒绝', {
    reason: reason?.message || String(reason),
    stack: reason?.stack
  });
});

process.on('SIGTERM', () => {
  logger.info('收到 SIGTERM 信号，准备关闭服务');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('收到 SIGINT 信号，准备关闭服务');
  process.exit(0);
});

async function startServer() {
  try {
    console.log('========================================');
    console.log('🎬 影评天下 API 服务启动中...');
    console.log('========================================');
    
    logger.info('正在测试数据库连接...');
    await testConnection();
    logger.info('数据库连接成功');
    
    app.listen(PORT, () => {
      console.log('');
      console.log('✅ 服务启动成功！');
      console.log(`📍 服务地址: http://localhost:${PORT}`);
      console.log(`🔧 环境: ${NODE_ENV}`);
      console.log(`📊 状态检查: http://localhost:${PORT}/health`);
      console.log('');
      console.log('💡 默认管理员账号: admin / admin123');
      console.log('========================================');
      
      logger.info('服务启动完成', {
        port: PORT,
        environment: NODE_ENV
      });
    });
  } catch (error) {
    logger.fatal('服务启动失败', {
      error: error.message,
      stack: error.stack
    });
    
    console.error('');
    console.error('❌ 服务启动失败:');
    console.error(error.message);
    console.error('');
    console.error('请检查:');
    console.error('1. MySQL 服务是否已启动');
    console.error('2. 数据库配置是否正确 (.env 文件)');
    console.error('3. 端口是否被占用');
    console.error('');
    
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
