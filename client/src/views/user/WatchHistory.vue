<template>
  <div class="history-page">
    <div class="page-header">
      <h1 class="page-title">观影历史</h1>
    </div>
    
    <div class="history-content card p-20">
      <div class="movie-grid" v-loading="loading">
        <div 
          v-for="item in historyList" 
          :key="item.id" 
          class="history-item"
        >
          <router-link 
            :to="{ name: 'MovieDetail', params: { id: item.movie_id } }"
            class="movie-link"
          >
            <img 
              :src="item.poster || defaultPoster" 
              :alt="item.title"
              class="poster"
            />
            <div class="info">
              <h3 class="title ellipsis">{{ item.title }}</h3>
              <div class="rating" v-if="item.rating > 0">
                <el-icon><Star /></el-icon>
                {{ item.rating }}
              </div>
              <p class="watch-date">
                观看于 {{ formatDate(item.watch_date || item.created_at) }}
              </p>
            </div>
          </router-link>
          
          <div class="actions">
            <el-button 
              type="danger" 
              text 
              size="small"
              @click="removeFromHistory(item)"
            >
              <el-icon><Delete /></el-icon>
              移除
            </el-button>
          </div>
        </div>
        
        <el-empty 
          v-if="historyList.length === 0 && !loading" 
          description="暂无观影历史"
          class="empty-state"
        >
          <template #description>
            <span>暂无观影历史</span>
            <router-link to="/movies" class="link">去看看电影</router-link>
          </template>
        </el-empty>
      </div>
      
      <div class="pagination-wrapper" v-if="total > 0">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="20"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="fetchHistory"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import * as userApi from '@/api/user'

const defaultPoster = 'https://picsum.photos/150/200?random=history'

const loading = ref(false)
const historyList = ref([])
const total = ref(0)
const currentPage = ref(1)

const formatDate = (date) => {
  if (!date) return ''
  return dayjs(date).format('YYYY年MM月DD日')
}

const fetchHistory = async () => {
  loading.value = true
  try {
    const res = await userApi.getWatchHistory({
      page: currentPage.value,
      limit: 20
    })
    if (res.success) {
      historyList.value = res.data.list
      total.value = res.data.total
    }
  } catch (error) {
    console.error('获取观影历史失败:', error)
  } finally {
    loading.value = false
  }
}

const removeFromHistory = async (item) => {
  try {
    await ElMessageBox.confirm('确定要从观影历史中移除吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await userApi.removeFromWatchHistory(item.movie_id)
    ElMessage.success('已从观影历史中移除')
    fetchHistory()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('移除失败:', error)
    }
  }
}

onMounted(() => {
  fetchHistory()
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.history-page {
  min-height: 100%;
}

.page-header {
  margin-bottom: 20px;
}

.page-title {
  font-size: 24px;
  font-weight: 600;
  color: $text-primary;
}

.movie-grid {
  min-height: 100px;
}

.history-item {
  display: flex;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid $border-lighter-color;
  gap: 16px;
  
  &:last-child {
    border-bottom: none;
  }
  
  &:hover {
    background: $bg-color;
  }
}

.movie-link {
  display: flex;
  flex: 1;
  gap: 16px;
  color: $text-primary;
  min-width: 0;
}

.poster {
  width: 80px;
  height: 110px;
  object-fit: cover;
  border-radius: 4px;
  flex-shrink: 0;
}

.info {
  flex: 1;
  min-width: 0;
}

.title {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 8px;
}

.rating {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  color: $warning-color;
  margin-bottom: 8px;
}

.watch-date {
  font-size: 13px;
  color: $text-secondary;
}

.empty-state {
  padding: 60px 0;
  
  .link {
    color: $primary-color;
    margin-left: 8px;
  }
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

@media (max-width: 768px) {
  .page-title {
    font-size: 20px;
  }
  
  .history-item {
    padding: 12px 0;
  }
  
  .poster {
    width: 60px;
    height: 85px;
  }
}
</style>
