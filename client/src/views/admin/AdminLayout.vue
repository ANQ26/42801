<template>
  <div class="admin-layout">
    <aside class="sidebar">
      <div class="sidebar-header">
        <el-icon class="logo-icon"><Film /></el-icon>
        <span class="logo-text">后台管理</span>
      </div>
      
      <el-menu
        :default-active="activeMenu"
        class="sidebar-menu"
        router
      >
        <el-menu-item index="/admin/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <span>数据统计</span>
        </el-menu-item>
        
        <el-sub-menu index="movie-management">
          <template #title>
            <el-icon><Film /></el-icon>
            <span>电影管理</span>
          </template>
          <el-menu-item index="/admin/movies">电影列表</el-menu-item>
          <el-menu-item index="/admin/categories">分类管理</el-menu-item>
        </el-sub-menu>
        
        <el-menu-item index="/admin/users">
          <el-icon><User /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
        
        <el-menu-item index="/admin/reviews">
          <el-icon><ChatDotRound /></el-icon>
          <span>评论审核</span>
          <el-badge v-if="pendingReviewCount > 0" :value="pendingReviewCount" class="menu-badge" />
        </el-menu-item>
        
        <el-menu-item index="/admin/reports">
          <el-icon><Warning /></el-icon>
          <span>举报管理</span>
          <el-badge v-if="pendingReportCount > 0" :value="pendingReportCount" class="menu-badge" />
        </el-menu-item>
        
        <el-menu-item index="/admin/configs">
          <el-icon><Setting /></el-icon>
          <span>系统配置</span>
        </el-menu-item>
      </el-menu>
    </aside>
    
    <div class="main-area">
      <header class="header">
        <div class="header-left">
          <router-link to="/" class="home-link">
            <el-icon><House /></el-icon>
            <span>返回前台</span>
          </router-link>
        </div>
        
        <div class="header-right">
          <div class="user-info">
            <el-avatar :size="32" :src="userStore.user?.avatar">
              <el-icon><User /></el-icon>
            </el-avatar>
            <span class="nickname">{{ userStore.user?.nickname || userStore.user?.username }}</span>
          </div>
          <el-button text @click="userStore.logout">
            <el-icon><SwitchButton /></el-icon>
            退出登录
          </el-button>
        </div>
      </header>
      
      <main class="main-content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import * as adminApi from '@/api/admin'

const route = useRoute()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)
const pendingReviewCount = ref(0)
const pendingReportCount = ref(0)

const fetchPendingCounts = async () => {
  try {
    const [reviewRes, reportRes] = await Promise.all([
      adminApi.getPendingReviews({ limit: 1 }),
      adminApi.getReports({ status: 'pending', limit: 1 })
    ])
    
    if (reviewRes.success) {
      pendingReviewCount.value = reviewRes.data.total
    }
    if (reportRes.success) {
      pendingReportCount.value = reportRes.data.total
    }
  } catch (error) {
    console.error('获取待处理数量失败:', error)
  }
}

let fetchInterval = null

onMounted(() => {
  fetchPendingCounts()
  fetchInterval = setInterval(fetchPendingCounts, 60000)
})

onUnmounted(() => {
  if (fetchInterval) {
    clearInterval(fetchInterval)
  }
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.admin-layout {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: 220px;
  background: #304156;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  
  .logo-icon {
    font-size: 28px;
    color: $primary-color;
  }
  
  .logo-text {
    font-size: 18px;
    font-weight: 600;
    color: $white;
  }
}

.sidebar-menu {
  border: none;
  background: transparent;
  flex: 1;
  
  .el-menu-item,
  .el-sub-menu__title {
    color: #bfcbd9;
    
    &:hover {
      background: rgba(255, 255, 255, 0.05);
    }
    
    &.is-active {
      color: $white;
      background: $primary-color;
    }
  }
  
  .el-menu-item {
    position: relative;
    
    .menu-badge {
      position: absolute;
      top: 50%;
      right: 20px;
      transform: translateY(-50%);
    }
  }
  
  .el-sub-menu__title.is-active {
    color: $white;
  }
  
  .el-sub-menu .el-menu-item {
    background: #1f2d3d;
  }
}

.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: $bg-color;
  min-width: 0;
}

.header {
  height: 60px;
  background: $white;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  flex-shrink: 0;
}

.header-left {
  .home-link {
    display: flex;
    align-items: center;
    gap: 4px;
    color: $text-secondary;
    
    &:hover {
      color: $primary-color;
    }
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  
  .nickname {
    color: $text-primary;
    font-weight: 500;
  }
}

.main-content {
  flex: 1;
  padding: 20px;
  overflow: auto;
}

@media (max-width: 1024px) {
  .sidebar {
    width: 64px;
    
    .sidebar-header {
      .logo-text {
        display: none;
      }
    }
    
    .sidebar-menu {
      .el-menu-item span,
      .el-sub-menu__title span {
        display: none;
      }
    }
  }
}
</style>
