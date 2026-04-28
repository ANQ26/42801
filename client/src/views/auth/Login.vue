<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="auth-header">
        <router-link to="/" class="logo">
          <el-icon class="logo-icon"><Film /></el-icon>
          <span class="logo-text">影评天下</span>
        </router-link>
        <h1>欢迎回来</h1>
        <p>登录您的账号，开始分享观影体验</p>
      </div>
      
      <el-form 
        ref="loginFormRef"
        :model="loginForm"
        :rules="loginRules"
        class="auth-form"
        @submit.prevent="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="loginForm.username"
            placeholder="用户名或邮箱"
            prefix-icon="User"
            size="large"
          />
        </el-form-item>
        
        <el-form-item prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="密码"
            prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        
        <el-form-item>
          <el-button 
            type="primary" 
            size="large" 
            :loading="loading"
            class="submit-btn"
            @click="handleLogin"
          >
            登录
          </el-button>
        </el-form-item>
      </el-form>
      
      <div class="auth-footer">
        <span>还没有账号？</span>
        <router-link to="/register" class="link">立即注册</router-link>
      </div>
      
      <div class="demo-info">
        <el-alert
          title="演示账号"
          type="info"
          :closable="false"
          show-icon
        >
          <p>管理员: admin / admin123</p>
          <p>普通用户需要自行注册</p>
        </el-alert>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loginFormRef = ref(null)
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules = {
  username: [
    { required: true, message: '请输入用户名或邮箱', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少6个字符', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  await loginFormRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      const success = await userStore.login(loginForm.username, loginForm.password)
      loading.value = false
      
      if (success) {
        const redirect = route.query.redirect || '/'
        router.push(redirect)
      }
    }
  })
}
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, $bg-color 0%, #e4e7ed 100%);
  padding: 20px;
}

.auth-container {
  width: 100%;
  max-width: 420px;
  background: $white;
  border-radius: 12px;
  padding: 40px;
  box-shadow: $shadow-light;
}

.auth-header {
  text-align: center;
  margin-bottom: 32px;
  
  .logo {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    color: $text-primary;
    
    &:hover {
      color: $primary-color;
    }
  }
  
  .logo-icon {
    font-size: 36px;
    color: $primary-color;
  }
  
  .logo-text {
    font-size: 24px;
    font-weight: 600;
  }
  
  h1 {
    font-size: 24px;
    color: $text-primary;
    margin-bottom: 8px;
  }
  
  p {
    color: $text-secondary;
    font-size: 14px;
  }
}

.auth-form {
  .submit-btn {
    width: 100%;
  }
}

.auth-footer {
  text-align: center;
  margin-top: 20px;
  color: $text-secondary;
  
  .link {
    color: $primary-color;
    margin-left: 4px;
    
    &:hover {
      text-decoration: underline;
    }
  }
}

.demo-info {
  margin-top: 24px;
}

@media (max-width: 480px) {
  .auth-container {
    padding: 24px;
  }
}
</style>
