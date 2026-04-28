<template>
  <div class="dashboard-page">
    <div class="page-header">
      <h1 class="page-title">数据统计</h1>
    </div>
    
    <div class="stats-cards" v-loading="loading">
      <div class="stat-card">
        <div class="stat-icon user">
          <el-icon><User /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ statistics.users?.total_users || 0 }}</div>
          <div class="stat-label">用户总数</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon movie">
          <el-icon><Film /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ statistics.movies?.total_movies || 0 }}</div>
          <div class="stat-label">电影总数</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon review">
          <el-icon><ChatDotRound /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ statistics.reviews?.total_reviews || 0 }}</div>
          <div class="stat-label">评论总数</div>
        </div>
      </div>
      
      <div class="stat-card">
        <div class="stat-icon warning">
          <el-icon><Warning /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ statistics.reports?.pending_reports || 0 }}</div>
          <div class="stat-label">待处理举报</div>
        </div>
      </div>
    </div>
    
    <div class="dashboard-grid">
      <div class="panel card p-20">
        <h2 class="panel-title">用户统计</h2>
        <div class="stats-list">
          <div class="stat-item">
            <span class="label">活跃用户</span>
            <span class="value">{{ statistics.users?.active_users || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">被禁用用户</span>
            <span class="value danger">{{ statistics.users?.banned_users || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">管理员数量</span>
            <span class="value">{{ statistics.users?.admin_users || 0 }}</span>
          </div>
        </div>
      </div>
      
      <div class="panel card p-20">
        <h2 class="panel-title">电影统计</h2>
        <div class="stats-list">
          <div class="stat-item">
            <span class="label">总评分次数</span>
            <span class="value">{{ statistics.movies?.total_ratings || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">总浏览量</span>
            <span class="value">{{ statistics.movies?.total_views || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">总收藏数</span>
            <span class="value">{{ statistics.movies?.total_collections || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">平均评分</span>
            <span class="value">{{ statistics.movies?.avg_rating ? statistics.movies.avg_rating.toFixed(1) : 0 }}</span>
          </div>
        </div>
      </div>
      
      <div class="panel card p-20">
        <h2 class="panel-title">评论统计</h2>
        <div class="stats-list">
          <div class="stat-item">
            <span class="label">已通过评论</span>
            <span class="value">{{ statistics.reviews?.approved_reviews || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">待审核评论</span>
            <span class="value warning">{{ statistics.reviews?.pending_reviews || 0 }}</span>
          </div>
          <div class="stat-item">
            <span class="label">总点赞数</span>
            <span class="value">{{ statistics.reviews?.total_likes || 0 }}</span>
          </div>
        </div>
      </div>
      
      <div class="panel card p-20">
        <h2 class="panel-title">最近活动</h2>
        <div class="activity-list">
          <div 
            v-for="(activity, index) in recentActivities" 
            :key="index"
            class="activity-item"
          >
            <el-icon 
              class="activity-icon"
              :class="activity.type"
            >
              <User v-if="activity.type === 'user'" />
              <ChatDotRound v-else />
            </el-icon>
            <div class="activity-content">
              <p class="activity-text">
                <span class="title">{{ activity.title }}</span>
                <span class="action">{{ activity.action }}</span>
              </p>
              <p class="activity-time">{{ formatDateTime(activity.created_at) }}</p>
            </div>
          </div>
          <el-empty v-if="recentActivities.length === 0" description="暂无活动记录" :image-size="60" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import dayjs from 'dayjs'
import * as adminApi from '@/api/admin'

const loading = ref(false)
const statistics = ref({
  users: {},
  movies: {},
  reviews: {},
  reports: {}
})
const recentActivities = ref([])

const formatDateTime = (date) => {
  if (!date) return ''
  return dayjs(date).format('YYYY-MM-DD HH:mm')
}

const fetchStatistics = async () => {
  loading.value = true
  try {
    const res = await adminApi.getStatistics()
    if (res.success) {
      statistics.value = res.data
      recentActivities.value = res.data.recentActivities || []
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchStatistics()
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

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  background: $white;
  border-radius: 8px;
  box-shadow: $shadow-light;
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  
  &.user {
    background: rgba($primary-color, 0.1);
    color: $primary-color;
  }
  
  &.movie {
    background: rgba($success-color, 0.1);
    color: $success-color;
  }
  
  &.review {
    background: rgba($warning-color, 0.1);
    color: $warning-color;
  }
  
  &.warning {
    background: rgba($danger-color, 0.1);
    color: $danger-color;
  }
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: $text-primary;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: $text-secondary;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: $text-primary;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid $border-light-color;
}

.stats-list {
  .stat-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 0;
    border-bottom: 1px solid $border-lighter-color;
    
    &:last-child {
      border-bottom: none;
    }
    
    .label {
      color: $text-secondary;
    }
    
    .value {
      font-weight: 600;
      color: $text-primary;
      
      &.danger {
        color: $danger-color;
      }
      
      &.warning {
        color: $warning-color;
      }
    }
  }
}

.activity-list {
  .activity-item {
    display: flex;
    gap: 12px;
    padding: 12px 0;
    border-bottom: 1px solid $border-lighter-color;
    
    &:last-child {
      border-bottom: none;
    }
  }
  
  .activity-icon {
    font-size: 16px;
    padding: 6px;
    border-radius: 4px;
    
    &.user {
      background: rgba($primary-color, 0.1);
      color: $primary-color;
    }
    
    &.review {
      background: rgba($success-color, 0.1);
      color: $success-color;
    }
  }
  
  .activity-text {
    font-size: 14px;
    color: $text-primary;
    margin-bottom: 4px;
    
    .title {
      font-weight: 500;
    }
    
    .action {
      color: $text-secondary;
      margin-left: 4px;
    }
  }
  
  .activity-time {
    font-size: 12px;
    color: $text-placeholder;
  }
}

@media (max-width: 768px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
  
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  
  .stat-card {
    padding: 16px;
  }
  
  .stat-value {
    font-size: 22px;
  }
}
</style>
