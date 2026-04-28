<template>
  <div class="reviews-page">
    <div class="page-header flex-between">
      <h1 class="page-title">评论审核</h1>
      <el-radio-group v-model="statusFilter" size="small" @change="fetchReviews">
        <el-radio-button value="pending">待审核</el-radio-button>
        <el-radio-button value="all">全部</el-radio-button>
      </el-radio-group>
    </div>
    
    <div class="reviews-list" v-loading="loading">
      <div 
        v-for="review in reviews" 
        :key="review.id" 
        class="review-card card"
      >
        <div class="review-header">
          <div class="user-info">
            <el-avatar :size="40" :src="review.avatar">
              <el-icon><User /></el-icon>
            </el-avatar>
            <div>
              <p class="nickname">
                {{ review.is_anonymous ? '匿名用户' : review.nickname }}
                <el-tag 
                  v-if="review.status === 'pending'" 
                  type="warning" 
                  size="small"
                  class="status-tag"
                >
                  待审核
                </el-tag>
                <el-tag 
                  v-else-if="review.status === 'rejected'" 
                  type="danger" 
                  size="small"
                  class="status-tag"
                >
                  已拒绝
                </el-tag>
              </p>
              <p class="time">{{ formatDateTime(review.created_at) }}</p>
            </div>
          </div>
          
          <div class="movie-info">
            <router-link 
              :to="{ name: 'MovieDetail', params: { id: review.movie_id } }"
              class="movie-link"
            >
              <img :src="review.poster || defaultPoster" class="mini-poster" />
              <span class="movie-title">{{ review.title }}</span>
            </router-link>
          </div>
        </div>
        
        <div class="review-content">
          <p>{{ review.content }}</p>
        </div>
        
        <div class="review-stats">
          <span><el-icon><Good /></el-icon> {{ review.like_count || 0 }} 点赞</span>
          <span><el-icon><ChatDotRound /></el-icon> {{ review.reply_count || 0 }} 回复</span>
        </div>
        
        <div class="review-actions" v-if="review.status === 'pending'">
          <el-button type="success" @click="handleAudit(review, 'approved')">
            <el-icon><Check /></el-icon>
            通过
          </el-button>
          <el-button type="danger" @click="handleAudit(review, 'rejected')">
            <el-icon><Close /></el-icon>
            拒绝
          </el-button>
        </div>
      </div>
      
      <el-empty 
        v-if="reviews.length === 0 && !loading" 
        :description="statusFilter === 'pending' ? '暂无待审核评论' : '暂无评论数据'"
        class="empty-state"
      />
      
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
import { ref, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import * as adminApi from '@/api/admin'

const defaultPoster = 'https://picsum.photos/50/70?random=review'

const loading = ref(false)
const reviews = ref([])
const total = ref(0)
const currentPage = ref(1)
const statusFilter = ref('pending')

const formatDateTime = (date) => {
  if (!date) return ''
  return dayjs(date).format('YYYY-MM-DD HH:mm')
}

const fetchReviews = async () => {
  loading.value = true
  try {
    let res
    if (statusFilter.value === 'pending') {
      res = await adminApi.getPendingReviews({
        page: currentPage.value,
        limit: 10
      })
    } else {
      res = {
        success: true,
        data: {
          list: [],
          total: 0
        }
      }
    }
    
    if (res.success) {
      reviews.value = res.data.list
      total.value = res.data.total
    }
  } catch (error) {
    console.error('获取评论列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleAudit = async (review, status) => {
  const action = status === 'approved' ? '通过' : '拒绝'
  try {
    await ElMessageBox.confirm(`确定要${action}这条评论吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: status === 'approved' ? 'success' : 'warning'
    })
    
    await adminApi.auditReview(review.id, status)
    ElMessage.success(`审核${action === '通过' ? '通过' : '已拒绝'}`)
    fetchReviews()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('审核失败:', error)
    }
  }
}

watch(statusFilter, () => {
  currentPage.value = 1
  fetchReviews()
})

onMounted(() => {
  fetchReviews()
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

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

.review-card {
  padding: 20px;
  margin-bottom: 16px;
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  
  .nickname {
    font-weight: 500;
    margin-bottom: 4px;
    
    .status-tag {
      margin-left: 8px;
    }
  }
  
  .time {
    font-size: 12px;
    color: $text-secondary;
  }
}

.movie-info {
  .movie-link {
    display: flex;
    align-items: center;
    gap: 8px;
    color: $text-primary;
    
    &:hover {
      color: $primary-color;
    }
  }
  
  .mini-poster {
    width: 40px;
    height: 56px;
    object-fit: cover;
    border-radius: 4px;
  }
  
  .movie-title {
    max-width: 120px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
  }
}

.review-content {
  margin-bottom: 12px;
  line-height: 1.6;
  color: $text-primary;
  font-size: 15px;
}

.review-stats {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: $text-secondary;
  margin-bottom: 16px;
  
  span {
    display: flex;
    align-items: center;
    gap: 4px;
  }
}

.review-actions {
  display: flex;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid $border-light-color;
}

.empty-state {
  padding: 60px 0;
  text-align: center;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}
</style>
