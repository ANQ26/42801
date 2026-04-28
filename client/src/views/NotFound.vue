<template>
  <div class="not-found">
    <div class="content">
      <h1 class="error-code">404</h1>
      <h2 class="error-title">页面不存在</h2>
      <p class="error-desc">抱歉，您访问的页面不存在或已被移除</p>
      <el-button type="primary" size="large" @click="goHome">
        <el-icon><House /></el-icon>
        返回首页
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

const goHome = () => {
  router.push('/')
}
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.not-found {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $bg-color;
  text-align: center;
  padding: 20px;
}

.content {
  max-width: 400px;
}

.error-code {
  font-size: 120px;
  font-weight: 700;
  color: $primary-color;
  line-height: 1;
  margin-bottom: 20px;
}

.error-title {
  font-size: 24px;
  color: $text-primary;
  margin-bottom: 12px;
}

.error-desc {
  color: $text-secondary;
  margin-bottom: 32px;
  line-height: 1.6;
}
</style>
