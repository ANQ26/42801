<template>
  <div class="reviews-page">
    <div class="page-header">
      <h1 class="page-title">我的评论</h1>
    </div>
    
    <div class="reviews-content card p-20">
      <div class="reviews-list" v-loading="loading">
        <div 
          v-for="review in reviews" 
          :key="review.id" 
          class="review-item"
        >
          <div class="movie-info">
            <router-link 
              :to="{ name: 'MovieDetail', params: { id: review.movie_id } }"
              class="movie-link"
            >
              <img 
                :src="review.poster || defaultPoster" 
                :alt="review.title"
                class="movie-poster"
              />
              <div class="movie-detail">
                <h3 class="movie-title">{{ review.title }}</h3>
                <p class="review-time">{{ formatDateTime(review.created_at) }}</p>
                <el-tag 
                  v-if="review.status === 'pending'" 
                  size="small"
                  type="warning"
                >
                  审核中
                </el-tag>
                <el-tag 
                  v-else-if="review.status === 'rejected'" 
                  size="small"
                  type="danger"
                >
                  未通过审核
                </el-tag>
              </div>
            </router-link>
          </div>
          
          <div class="review-content">
            <p>{{ review.content }}</p>
          </div>
          
          <div class="review-actions">
            <span class="like-count">
              <el-icon><Good /></el-icon>
              {{ review.like_count || 0 }}
            </span>
            <span class="reply-count">
              <el-icon><ChatDotRound /></el-icon>
              {{ review.reply_count || 0 }}
            </span>
            <el-button 
              type="danger" 
              text 
              size="small"
              @click="deleteReview(review)"
            >
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </div>
        </div>
        
        <el-empty 
          v-if="reviews.length === 0 && !loading" 
          description="暂无评论"
          class="empty-state"
        >
          <template #description>
            <span>暂无评论</span>
            <router-link to="/movies" class="link">去看看电影</router-link>
          </template>
        </el-empty>
      </div>
      
      <div class="pagination-wrapper" v-if="total > 0">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="10"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="fetchReviews"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import * as reviewApi from '@/api/review'

const defaultPoster = 'https://picsum.photos/100/140?random=review'

const loading = ref(false)
const reviews = ref([])
const total = ref(0)
const currentPage = ref(1)

const formatDateTime = (date) => {
  if (!date) return ''
  return dayjs(date).format('YYYY年MM月DD日 HH:mm')
}

const fetchReviews = async () => {
  loading.value = true
  try {
    const res = await reviewApi.getUserReviews({
      page: currentPage.value,
      limit: 10
    })
    if (res.success) {
      reviews.value = res.data.list
      total.value = res.data.total
    }
  } catch (error) {
    console.error('获取评论失败:', error)
  } finally {
    loading.value = false
  }
}

const deleteReview = async (review) => {
  try {
    await ElMessageBox.confirm('确定要删除这条评论吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await reviewApi.deleteReview(review.id)
    ElMessage.success('删除成功')
    fetchReviews()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
    }
  }
}

onMounted(() => {
  fetchReviews()
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.reviews-page {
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

.reviews-list {
  min-height: 100px;
}

.review-item {
  padding: 20px 0;
  border-bottom: 1px solid $border-lighter-color;
  
  &:last-child {
    border-bottom: none;
  }
}

.movie-info {
  margin-bottom: 12px;
}

.movie-link {
  display: flex;
  gap: 12px;
  color: $text-primary;
}

.movie-poster {
  width: 60px;
  height: 85px;
  object-fit: cover;
  border-radius: 4px;
  flex-shrink: 0;
}

.movie-detail {
  flex: 1;
}

.movie-title {
  font-size: 16px;
  font-weight: 500;
  margin-bottom: 4px;
}

.review-time {
  font-size: 13px;
  color: $text-secondary;
  margin-bottom: 8px;
}

.review-content {
  padding-left: 72px;
  margin-bottom: 12px;
  line-height: 1.6;
  color: $text-primary;
}

.review-actions {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-left: 72px;
}

.like-count,
.reply-count {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: $text-secondary;
}

.empty-state {
  padding: 60px 0;
  text-align: center;
  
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
  
  .review-content {
    padding-left: 0;
  }
  
  .review-actions {
    padding-left: 0;
  }
}
</style>
