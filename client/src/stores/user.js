import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as authApi from '@/api/auth'
import * as userApi from '@/api/user'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))
  const router = useRouter()

  const isLoggedIn = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(() => user.value?.role === 'admin')

  async function login(username, password) {
    try {
      const res = await authApi.login({ username, password })
      if (res.success) {
        token.value = res.data.token
        user.value = res.data.user
        localStorage.setItem('token', res.data.token)
        localStorage.setItem('user', JSON.stringify(res.data.user))
        ElMessage.success('登录成功')
        return true
      }
      return false
    } catch (error) {
      ElMessage.error(error.response?.data?.message || '登录失败')
      return false
    }
  }

  async function register(username, email, password, nickname) {
    try {
      const res = await authApi.register({ username, email, password, nickname })
      if (res.success) {
        token.value = res.data.token
        user.value = res.data.user
        localStorage.setItem('token', res.data.token)
        localStorage.setItem('user', JSON.stringify(res.data.user))
        ElMessage.success('注册成功')
        return true
      }
      return false
    } catch (error) {
      ElMessage.error(error.response?.data?.message || '注册失败')
      return false
    }
  }

  async function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    ElMessage.success('已退出登录')
    router.push({ name: 'Home' })
  }

  async function fetchUserInfo() {
    try {
      const res = await authApi.getCurrentUser()
      if (res.success) {
        user.value = res.data
        localStorage.setItem('user', JSON.stringify(res.data))
      }
    } catch (error) {
      console.error('获取用户信息失败:', error)
    }
  }

  async function updateProfile(data) {
    try {
      const res = await userApi.updateProfile(data)
      if (res.success) {
        user.value = { ...user.value, ...res.data }
        localStorage.setItem('user', JSON.stringify(user.value))
        ElMessage.success('个人信息更新成功')
        return true
      }
      return false
    } catch (error) {
      ElMessage.error(error.response?.data?.message || '更新失败')
      return false
    }
  }

  async function changePassword(oldPassword, newPassword) {
    try {
      const res = await authApi.changePassword({ oldPassword, newPassword })
      if (res.success) {
        ElMessage.success('密码修改成功')
        return true
      }
      return false
    } catch (error) {
      ElMessage.error(error.response?.data?.message || '密码修改失败')
      return false
    }
  }

  return {
    token,
    user,
    isLoggedIn,
    isAdmin,
    login,
    register,
    logout,
    fetchUserInfo,
    updateProfile,
    changePassword
  }
})
