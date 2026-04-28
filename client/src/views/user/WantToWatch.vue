<template>
  <div class="want-page">
    <div class="page-header">
      <h1 class="page-title">想看列表</h1>
    </div>
    
    <div class="want-content card p-20">
      <div class="movie-grid" v-loading="loading">
        <div 
          v-for="item in wantList" 
          :key="item.id" 
          class="want-item"
        >
          <router-link 
            :to="{ name: 'MovieDetail', params: { id: item.movie_id } }"
            class="movie-card"
          >
            <div class="poster-wrapper">
              <img 
                :src="item.poster || defaultPoster" 
                :alt="item.title"
                class="poster"
              />
              <div class="rating" v-if="item.rating > 0">
                <el-icon><Star /></el-icon>
                {{ item.rating }}
              </div>
              <el-tag type="warning" size="small" class="want-tag">想看</el-tag>
            </div>
            <div class="info">
              <h3 class="title ellipsis">{{ item.title }}</h3>
              <p class="date">添加于 {{ formatDate(item.created_at) }}</p>
            </div>
          </router-link>
          
          <div class="actions">
            <el-button 
              type="primary" 
              text 
              size="small"
              @click="markAsWatched(item)"
            >
              <el-icon><Check /></el-icon>
              已观看
            </el-button>
            <el-button 
              type="danger" 
              text 
              size="small"
              @click="removeFromWantList(item)"
            >
              <el-icon><Delete /></el-icon>
              移除
            </el-button>
          </div>
        </div>
        
        <el-empty 
          v-if="wantList.length === 0 && !loading" 
          description="暂无想看的电影"
          class="empty-state"
        >
          <template #description>
            <span>暂无想看的电影</span>
            <router-link to="/movies" class="link">去发现更多</router-link>
          </template>
        </el-empty>
      </div>
      
      <div class="pagination-wrapper" v-if="total > 0">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="12"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="fetchWantList"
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

const defaultPoster = 'https://picsum.photos/300/450?random=want'

const loading = ref(false)
const wantList = ref([])
const total = ref(0)
const currentPage = ref(1)

const formatDate = (date) => {
  if (!date) return ''
  return dayjs(date).format('YYYY年MM月DD日')
}

const fetchWantList = async () => {
  loading.value = true
  try {
    const res = await userApi.getWantToWatch({
      page: currentPage.value,
      limit: 12
    })
    if (res.success) {
      wantList.value = res.data.list
      total.value = res.data.total
    }
  } catch (error) {
    console.error('获取想看列表失败:', error)
  } finally {
    loading.value = false
  }
}

const markAsWatched = async (item) => {
  try {
    await userApi.addToWatchHistory(item.movie_id)
    await userApi.removeWantToWatch(item.movie_id)
    ElMessage.success('已标记为已观看')
    fetchWantList()
  } catch (error) {
    console.error('操作失败:', error)
  }
}

const removeFromWantList = async (item) => {
  try {
    await ElMessageBox.confirm('确定要从想看列表中移除吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await userApi.removeWantToWatch(item.movie_id)
    ElMessage.success('已从想看列表中移除')
    fetchWantList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('移除失败:', error)
    }
  }
}

onMounted(() => {
  fetchWantList()
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.want-page {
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
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 20px;
  min-height: 100px;
}

.want-item {
  position: relative;
}

.movie-card {
  display: block;
  background: $white;
  border-radius: 8px;
  overflow: hidden;
  color: $text-primary;
}

.poster-wrapper {
  position: relative;
  aspect-ratio: 2/3;
  overflow: hidden;
}

.poster {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.rating {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(245, 108, 108, 0.9);
  color: $white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 2px;
}

.want-tag {
  position: absolute;
  top: 8px;
  left: 8px;
}

.info {
  padding: 12px;
}

.title {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 4px;
}

.date {
  font-size: 12px;
  color: $text-secondary;
}

.actions {
  display: flex;
  gap: 8px;
  padding: 0 12px 12px;
}

.empty-state {
  grid-column: 1 / -1;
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
  
  .movie-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
}
</style>
