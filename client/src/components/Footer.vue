<template>
  <footer class="footer">
    <div class="container">
      <div class="footer-content">
        <div class="footer-section">
          <div class="logo">
            <el-icon class="logo-icon"><Film /></el-icon>
            <span class="logo-text">影评天下</span>
          </div>
          <p class="description">分享你的观影体验，发现更多好电影</p>
        </div>
        
        <div class="footer-section">
          <h4>快速链接</h4>
          <ul>
            <li><router-link to="/">首页</router-link></li>
            <li><router-link to="/movies">电影列表</router-link></li>
            <li><router-link to="/search">搜索</router-link></li>
          </ul>
        </div>
        
        <div class="footer-section">
          <h4>关于我们</h4>
          <ul>
            <li><a href="#">关于影评天下</a></li>
            <li><a href="#">联系我们</a></li>
            <li><a href="#">隐私政策</a></li>
            <li><a href="#">用户协议</a></li>
          </ul>
        </div>
      </div>
      
      <div class="footer-bottom">
        <p>&copy; 2024 影评天下. All rights reserved.</p>
      </div>
    </div>
  </footer>
</template>

<script setup>
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.footer {
  background: #303133;
  color: #c0c4cc;
  padding: 40px 0 20px;
  margin-top: 40px;
}

.footer-content {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: 40px;
  margin-bottom: 30px;
}

.footer-section {
  h4 {
    color: $white;
    font-size: 16px;
    margin-bottom: 16px;
  }
  
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
    
    li {
      margin-bottom: 10px;
      
      a {
        color: #c0c4cc;
        
        &:hover {
          color: $primary-color;
        }
      }
    }
  }
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.logo-icon {
  font-size: 28px;
  color: $primary-color;
}

.logo-text {
  color: $white;
  font-size: 20px;
  font-weight: 600;
}

.description {
  line-height: 1.6;
}

.footer-bottom {
  border-top: 1px solid #4a4a4a;
  padding-top: 20px;
  text-align: center;
  font-size: 13px;
  color: #909399;
}

@media (max-width: 768px) {
  .footer-content {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}
</style>
