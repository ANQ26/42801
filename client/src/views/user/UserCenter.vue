<template>
  <div class="user-center">
    <Header />
    
    <main class="main-content">
      <div class="container">
        <div class="user-center-layout">
          <aside class="sidebar">
            <div class="user-card card">
              <div class="user-avatar">
                <el-avatar :size="80" :src="userStore.user?.avatar">
                  <el-icon><User /></el-icon>
                </el-avatar>
              </div>
              <div class="user-info">
                <h3 class="nickname">{{ userStore.user?.nickname || userStore.user?.username }}</h3>
                <p class="username">@{{ userStore.user?.username }}</p>
                <el-tag v-if="userStore.isAdmin" type="danger" size="small">管理员</el-tag>
              </div>
            </div>
            
            <el-menu
              :default-active="activeMenu"
              class="sidebar-menu card"
              router
            >
              <el-menu-item index="/user/profile">
                <el-icon><User /></el-icon>
                <span>个人信息</span>
              </el-menu-item>
              <el-menu-item index="/user/history">
                <el-icon><Clock /></el-icon>
                <span>观影历史</span>
              </el-menu-item>
              <el-menu-item index="/user/collections">
                <el-icon><Star /></el-icon>
                <span>我的收藏</span>
              </el-menu-item>
              <el-menu-item index="/user/want-to-watch">
                <el-icon><Plus /></el-icon>
                <span>想看列表</span>
              </el-menu-item>
              <el-menu-item index="/user/reviews">
                <el-icon><ChatDotRound /></el-icon>
                <span>我的评论</span>
              </el-menu-item>
              <el-menu-item index="/admin/dashboard" v-if="userStore.isAdmin">
                <el-icon><Setting /></el-icon>
                <span>后台管理</span>
              </el-menu-item>
            </el-menu>
          </aside>
          
          <div class="content-area">
            <router-view />
          </div>
        </div>
      </div>
    </main>
    
    <Footer />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Header from '@/components/Header.vue'
import Footer from '@/components/Footer.vue'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.user-center {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding: 24px 0;
}

.user-center-layout {
  display: flex;
  gap: 24px;
}

.sidebar {
  width: 240px;
  flex-shrink: 0;
}

.user-card {
  padding: 24px;
  text-align: center;
  margin-bottom: 16px;
}

.user-avatar {
  margin-bottom: 16px;
}

.user-info {
  .nickname {
    font-size: 18px;
    font-weight: 600;
    color: $text-primary;
    margin-bottom: 4px;
  }
  
  .username {
    font-size: 13px;
    color: $text-secondary;
    margin-bottom: 8px;
  }
}

.sidebar-menu {
  border: none;
  
  .el-menu-item {
    height: 48px;
    line-height: 48px;
    
    &.is-active {
      background-color: rgba($primary-color, 0.1);
      color: $primary-color;
    }
    
    &:hover {
      background-color: $bg-color;
    }
  }
}

.content-area {
  flex: 1;
  min-width: 0;
}

@media (max-width: 768px) {
  .main-content {
    padding: 16px 0;
  }
  
  .user-center-layout {
    flex-direction: column;
  }
  
  .sidebar {
    width: 100%;
  }
  
  .user-card {
    display: flex;
    align-items: center;
    gap: 16px;
    text-align: left;
    padding: 16px;
    
    .user-avatar {
      margin-bottom: 0;
    }
    
    .el-avatar {
      width: 50px !important;
      height: 50px !important;
    }
  }
  
  .sidebar-menu {
    display: flex;
    overflow-x: auto;
    
    .el-menu-item {
      flex-shrink: 0;
      padding: 0 16px;
    }
  }
}
</style>
