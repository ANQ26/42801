# 影评天下 - 电影评论网站系统

一个功能完善的电影评论网站系统，支持用户注册登录、电影浏览、评论互动、后台管理等功能。

## 技术栈

### 前端
- **框架**: Vue 3 (Composition API)
- **路由**: Vue Router 4
- **状态管理**: Pinia
- **UI 组件库**: Element Plus
- **HTTP 客户端**: Axios
- **构建工具**: Vite
- **样式**: SCSS

### 后端
- **框架**: Express.js
- **数据库**: MySQL
- **认证**: JWT (JSON Web Token)
- **密码加密**: bcryptjs
- **数据验证**: express-validator

## 功能特性

### 用户端功能
1. **用户认证**
   - 用户注册、登录、退出
   - JWT Token 认证
   - 密码加密存储

2. **个人中心**
   - 个人信息管理（修改昵称、简介）
   - 密码修改
   - 观影历史记录
   - 收藏列表管理
   - 想看列表管理
   - 我的评论管理

3. **电影浏览**
   - 首页热门推荐
   - 高分榜单
   - 电影列表（分类筛选、状态筛选、排序）
   - 电影详情页
   - 模糊搜索功能
   - 电影分类导航

4. **评论互动**
   - 星级评分（1-5星）
   - 发表评论（支持匿名）
   - 评论回复
   - 点赞功能
   - 举报功能
   - 标记想看/已看
   - 分享电影

### 后台管理功能
1. **数据统计**
   - 用户统计（总数、活跃、禁用、管理员）
   - 电影统计（总数、评分、浏览、收藏）
   - 评论统计（总数、通过、待审核、点赞）
   - 举报统计
   - 最近活动记录

2. **电影管理**
   - 电影列表（搜索、筛选、分页）
   - 添加电影
   - 编辑电影
   - 删除电影
   - 设为热门

3. **分类管理**
   - 分类列表
   - 添加分类
   - 编辑分类
   - 删除分类

4. **用户管理**
   - 用户列表（搜索、筛选、分页）
   - 启用/禁用用户
   - 设置/取消管理员

5. **评论审核**
   - 待审核评论列表
   - 通过评论
   - 拒绝评论

6. **举报管理**
   - 举报列表（状态筛选）
   - 处理举报（可删除评论）
   - 驳回举报

7. **系统配置**
   - 配置项列表
   - 编辑配置值

## 项目结构

```
42801/
├── server/                          # 后端项目
│   ├── config/
│   │   └── database.js              # 数据库连接配置
│   ├── controllers/
│   │   ├── adminController.js       # 后台管理控制器
│   │   ├── authController.js        # 认证控制器
│   │   ├── movieController.js       # 电影控制器
│   │   ├── reviewController.js      # 评论控制器
│   │   └── userController.js        # 用户控制器
│   ├── middlewares/
│   │   ├── auth.js                  # 认证中间件
│   │   └── errorHandler.js          # 错误处理中间件
│   ├── routes/
│   │   ├── admin.js                 # 后台路由
│   │   ├── auth.js                  # 认证路由
│   │   ├── movies.js                # 电影路由
│   │   ├── reviews.js               # 评论路由
│   │   └── users.js                 # 用户路由
│   ├── scripts/
│   │   └── initDatabase.js          # 数据库初始化脚本
│   ├── .env.example                 # 环境变量示例
│   ├── app.js                       # 应用入口
│   └── package.json                 # 后端依赖配置
│
├── client/                          # 前端项目
│   ├── src/
│   │   ├── api/
│   │   │   ├── admin.js             # 后台管理 API
│   │   │   ├── auth.js              # 认证 API
│   │   │   ├── movie.js             # 电影 API
│   │   │   ├── review.js            # 评论 API
│   │   │   └── user.js              # 用户 API
│   │   ├── components/
│   │   │   ├── Footer.vue           # 页脚组件
│   │   │   ├── Header.vue           # 页眉组件
│   │   │   └── MovieCard.vue        # 电影卡片组件
│   │   ├── stores/
│   │   │   └── user.js              # 用户状态管理
│   │   ├── styles/
│   │   │   ├── index.scss           # 全局样式
│   │   │   └── variables.scss       # SCSS 变量
│   │   ├── utils/
│   │   │   └── request.js           # Axios 封装
│   │   ├── views/
│   │   │   ├── admin/
│   │   │   │   ├── AdminLayout.vue  # 后台布局
│   │   │   │   ├── Categories.vue   # 分类管理
│   │   │   │   ├── Configs.vue      # 系统配置
│   │   │   │   ├── Dashboard.vue    # 数据统计
│   │   │   │   ├── Movies.vue       # 电影管理
│   │   │   │   ├── Reports.vue      # 举报管理
│   │   │   │   ├── Reviews.vue      # 评论审核
│   │   │   │   └── Users.vue        # 用户管理
│   │   │   ├── auth/
│   │   │   │   ├── Login.vue        # 登录页
│   │   │   │   └── Register.vue     # 注册页
│   │   │   ├── movies/
│   │   │   │   ├── MovieDetail.vue  # 电影详情页
│   │   │   │   └── MovieList.vue    # 电影列表页
│   │   │   ├── user/
│   │   │   │   ├── Collections.vue  # 我的收藏
│   │   │   │   ├── MyReviews.vue    # 我的评论
│   │   │   │   ├── Profile.vue      # 个人信息
│   │   │   │   ├── UserCenter.vue   # 用户中心布局
│   │   │   │   ├── WantToWatch.vue  # 想看列表
│   │   │   │   └── WatchHistory.vue # 观影历史
│   │   │   ├── Home.vue             # 首页
│   │   │   ├── NotFound.vue         # 404 页面
│   │   │   └── Search.vue           # 搜索页面
│   │   ├── router/
│   │   │   └── index.js             # 路由配置
│   │   ├── App.vue                  # 根组件
│   │   └── main.js                  # 应用入口
│   ├── index.html
│   ├── vite.config.js               # Vite 配置
│   └── package.json                 # 前端依赖配置
│
└── README.md
```

## 安装与运行

### 环境要求
- Node.js >= 16.0.0
- MySQL >= 5.7
- npm 或 yarn

### 后端安装

1. 进入后端目录
```bash
cd server
```

2. 安装依赖
```bash
npm install
```

3. 配置环境变量
复制 `.env.example` 为 `.env` 并修改配置：
```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的MySQL密码
DB_NAME=movie_review_db
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
```

4. 初始化数据库
```bash
npm run init-db
```
这将创建数据库、表结构和初始数据。

5. 启动后端服务
```bash
# 开发模式（带热重载）
npm run dev

# 生产模式
npm start
```

后端服务将在 `http://localhost:3000` 运行。

### 前端安装

1. 进入前端目录
```bash
cd client
```

2. 安装依赖
```bash
npm install
```

3. 启动开发服务器
```bash
npm run dev
```

前端服务将在 `http://localhost:5173` 运行。

4. 构建生产版本
```bash
npm run build
```

## 默认账号

- **管理员账号**: `admin` / `admin123`
- **普通用户**: 需要自行注册

## 数据库表结构

系统包含以下数据表：

| 表名 | 说明 |
|------|------|
| users | 用户表 |
| categories | 电影分类表 |
| movies | 电影表 |
| movie_categories | 电影分类关联表 |
| watch_history | 观影历史表 |
| collections | 收藏表 |
| want_to_watch | 想看表 |
| ratings | 评分表 |
| reviews | 评论表 |
| likes | 点赞表 |
| reports | 举报表 |
| shares | 分享记录表 |
| system_configs | 系统配置表 |

## API 接口

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录
- `GET /api/auth/me` - 获取当前用户信息
- `PUT /api/auth/password` - 修改密码

### 用户接口
- `PUT /api/users/profile` - 更新个人信息
- `GET /api/users/watch-history` - 获取观影历史
- `POST/DELETE /api/users/watch-history/:movieId` - 添加/移除观影历史
- `GET/POST/DELETE /api/users/collections/:movieId` - 收藏管理
- `GET/POST/DELETE /api/users/want-to-watch/:movieId` - 想看管理
- `GET /api/users/movie-status/:movieId` - 获取用户对电影的状态

### 电影接口
- `GET /api/movies` - 电影列表
- `GET /api/movies/:id` - 电影详情
- `GET /api/movies/hot` - 热门电影
- `GET /api/movies/top-rated` - 高分电影
- `GET /api/movies/categories` - 电影分类
- `GET /api/movies/search` - 搜索电影

### 评论接口
- `PUT /api/reviews/rate/:movieId` - 评分
- `POST/GET /api/reviews/movie/:movieId` - 发表/获取评论
- `GET /api/reviews/my` - 我的评论
- `POST/DELETE /api/reviews/like/:reviewId` - 点赞/取消点赞
- `POST /api/reviews/report/:reviewId` - 举报评论
- `DELETE /api/reviews/:reviewId` - 删除评论

### 后台管理接口
需要管理员权限

- `GET /api/admin/statistics` - 数据统计
- `GET/PUT/DELETE /api/admin/movies` - 电影管理
- `GET/PUT/DELETE /api/admin/categories` - 分类管理
- `GET/PUT /api/admin/users` - 用户管理
- `GET/PUT /api/admin/reviews/pending` - 待审核评论
- `GET/PUT /api/admin/reports` - 举报管理
- `GET/PUT /api/admin/configs` - 系统配置

## 响应式适配

前端已适配以下设备：
- 桌面端 (>= 1024px)
- 平板端 (768px - 1023px)
- 移动端 (< 768px)

## 许可证

MIT License
