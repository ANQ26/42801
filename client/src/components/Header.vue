<template>
  <header class="header">
    <div class="container header-content">
      <router-link to="/" class="logo">
        <el-icon class="logo-icon"><Film /></el-icon>
        <span class="logo-text">影评天下</span>
      </router-link>
      
      <div class="search-box">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索电影、导演..."
          prefix-icon="Search"
          @keyup.enter="handleSearch"
          class="search-input"
        />
      </div>
      
      <nav class="nav-menu">
        <router-link to="/" class="nav-item">首页</router-link>
        <router-link to="/movies" class="nav-item">电影</router-link>
        <el-dropdown v-if="userStore.isLoggedIn" trigger="click">
          <span class="nav-item user-dropdown">
            <el-avatar :size="32" :src="userStore.user?.avatar">
              <el-icon><User /></el-icon>
            </el-avatar>
            <span class="nickname">{{ userStore.user?.nickname || userStore.user?.username }}</span>
            <el-icon><ArrowDown /></el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <router-link to="/user/profile">
                <el-dropdown-item>
                  <el-icon><User /></el-icon>
                  个人中心
                </el-dropdown-item>
              </router-link>
              <router-link to="/user/collections">
                <el-dropdown-item>
                  <el-icon><Star /></el-icon>
                  我的收藏
                </el-dropdown-item>
              </router-link>
              <router-link v-if="userStore.isAdmin" to="/admin/dashboard">
                <el-dropdown-item>
                  <el-icon><Setting /></el-icon>
                  后台管理
                </el-dropdown-item>
              </router-link>
              <el-dropdown-item divided @click="handleLogout">
                <el-icon><SwitchButton /></el-icon>
                退出登录
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <template v-else>
          <router-link to="/login" class="nav-item">登录</router-link>
          <router-link to="/register" class="nav-item btn-primary">注册</router-link>
        </template>
      </nav>
    </div>
  </header>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()
const searchKeyword = ref('')

const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push({ 
      name: 'Search', 
      query: { keyword: searchKeyword.value } 
    })
  }
}

const handleLogout = () => {
  userStore.logout()
}
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.header {
  height: $header-height;
  background: $white;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 1000;
}

.header-content {
  height: 100%;
  display: flex;
  align-items: center;
  gap: 20px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  color: $text-primary;
  font-size: 20px;
  font-weight: 600;
  
  &:hover {
    color: $primary-color;
  }
}

.logo-icon {
  font-size: 28px;
  color: $primary-color;
}

.search-box {
  flex: 1;
  max-width: 400px;
}

.nav-menu {
  display: flex;
  align-items: center;
  gap: 24px;
}

.nav-item {
  color: $text-secondary;
  font-size: 15px;
  transition: color 0.3s;
  
  &.router-link-active {
    color: $primary-color;
  }
  
  &:hover {
    color: $primary-color;
  }
  
  &.btn-primary {
    background: $primary-color;
    color: $white;
    padding: 6px 16px;
    border-radius: 4px;
    
    &:hover {
      background: darken($primary-color, 10%);
      color: $white;
    }
  }
}

.user-dropdown {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  
  .nickname {
    max-width: 100px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

@media (max-width: 768px) {
  .search-box {
    display: none;
  }
  
  .nav-menu {
    gap: 12px;
  }
  
  .logo-text {
    display: none;
  }
}
</style>
