<template>
  <div class="movie-detail-page">
    <Header />
    
    <main class="main-content">
      <div class="container">
        <div class="movie-detail card" v-loading="loading">
          <template v-if="movie">
            <div class="movie-header">
              <div class="poster-wrapper">
                <img 
                  :src="movie.poster || defaultPoster" 
                  :alt="movie.title"
                  class="poster"
                />
              </div>
              
              <div class="movie-info">
                <h1 class="title">{{ movie.title }}</h1>
                <p class="original-title" v-if="movie.original_title">{{ movie.original_title }}</p>
                
                <div class="rating-section" v-if="movie.rating > 0">
                  <div class="rating-display">
                    <span class="rating-value">{{ movie.rating }}</span>
                    <div class="rating-stars">
                      <el-rate 
                        :model-value="movie.rating" 
                        disabled
                        :show-text="false"
                      />
                    </div>
                    <span class="rating-count">{{ movie.rating_count }}人评分</span>
                  </div>
                </div>
                
                <div class="meta-list">
                  <div class="meta-item" v-if="movie.release_date">
                    <span class="meta-label">上映日期：</span>
                    <span>{{ formatDate(movie.release_date) }}</span>
                  </div>
                  <div class="meta-item" v-if="movie.duration">
                    <span class="meta-label">片长：</span>
                    <span>{{ movie.duration }}分钟</span>
                  </div>
                  <div class="meta-item" v-if="movie.director">
                    <span class="meta-label">导演：</span>
                    <span>{{ movie.director }}</span>
                  </div>
                  <div class="meta-item" v-if="movie.actors">
                    <span class="meta-label">主演：</span>
                    <span>{{ movie.actors }}</span>
                  </div>
                  <div class="meta-item" v-if="movie.country">
                    <span class="meta-label">国家/地区：</span>
                    <span>{{ movie.country }}</span>
                  </div>
                  <div class="meta-item" v-if="movie.category_names?.length">
                    <span class="meta-label">类型：</span>
                    <el-tag 
                      v-for="(cat, index) in movie.category_names" 
                      :key="index"
                      size="small"
                    >
                      {{ cat }}
                    </el-tag>
                  </div>
                </div>
                
                <div class="action-buttons" v-if="userStore.isLoggedIn">
                  <el-button 
                    :type="userStatus.isWanted ? 'success' : 'primary'"
                    :icon="userStatus.isWanted ? 'Check' : 'Plus'"
                    @click="toggleWantToWatch"
                  >
                    {{ userStatus.isWanted ? '已标记想看' : '标记想看' }}
                  </el-button>
                  <el-button 
                    :type="userStatus.isCollected ? 'warning' : ''"
                    :icon="userStatus.isCollected ? 'Star' : 'Star'"
                    @click="toggleCollection"
                  >
                    {{ userStatus.isCollected ? '已收藏' : '收藏' }}
                  </el-button>
                  <el-button @click="handleShare">
                    <el-icon><Share /></el-icon>
                    分享
                  </el-button>
                </div>
                
                <div class="action-buttons" v-else>
                  <el-button type="primary" @click="$router.push('/login')">
                    登录后体验更多功能
                  </el-button>
                </div>
              </div>
            </div>
            
            <div class="movie-section">
              <h2 class="section-title">剧情简介</h2>
              <p class="description">{{ movie.description || '暂无简介' }}</p>
            </div>
            
            <div class="movie-section" v-if="userStore.isLoggedIn">
              <h2 class="section-title">我的评分</h2>
              <div class="my-rating">
                <el-rate
                  v-model="myRating"
                  :max="5"
                  :allow-half="true"
                  show-text
                  :texts="['很差', '较差', '还行', '推荐', '力荐']"
                  @change="handleRate"
                />
                <span class="rating-hint" v-if="myRating > 0">
                  您的评分：{{ myRating }} 星
                </span>
              </div>
            </div>
            
            <div class="movie-section">
              <h2 class="section-title">
                影评
                <span class="count">({{ reviewTotal }})</span>
              </h2>
              
              <div class="review-form" v-if="userStore.isLoggedIn">
                <el-input
                  v-model="reviewContent"
                  type="textarea"
                  :rows="3"
                  placeholder="分享你的观影感受..."
                  maxlength="500"
                  show-word-limit
                />
                <div class="review-actions">
                  <el-checkbox v-model="isAnonymous">匿名发布</el-checkbox>
                  <el-button type="primary" :loading="submittingReview" @click="submitReview">
                    发布评论
                  </el-button>
                </div>
              </div>
              
              <div class="review-login-tip" v-else>
                <el-alert
                  type="info"
                  :closable="false"
                  show-icon
                >
                  <template #title>
                    登录后可以发表评论
                    <router-link to="/login" class="link">立即登录</router-link>
                  </template>
                </el-alert>
              </div>
              
              <div class="reviews-list" v-loading="loadingReviews">
                <div v-if="reviews.length === 0 && !loadingReviews" class="no-reviews">
                  <el-empty description="暂无评论，快来抢沙发吧！" />
                </div>
                
                <div v-for="review in reviews" :key="review.id" class="review-item">
                  <div class="review-header">
                    <el-avatar :size="40" :src="review.avatar">
                      <el-icon><User /></el-icon>
                    </el-avatar>
                    <div class="review-user-info">
                      <span class="nickname">{{ review.is_anonymous ? '匿名用户' : review.nickname }}</span>
                      <span class="time">{{ formatDateTime(review.created_at) }}</span>
                    </div>
                  </div>
                  
                  <div class="review-content">{{ review.content }}</div>
                  
                  <div class="review-actions">
                    <el-button 
                      :type="review.isLiked ? 'primary' : ''"
                      :icon="review.isLiked ? 'GoodFilled' : 'Good'"
                      text
                      size="small"
                      @click="toggleLike(review)"
                    >
                      {{ review.like_count || 0 }}
                    </el-button>
                    <el-button 
                      icon="ChatDotRound"
                      text
                      size="small"
                      @click="replyTo(review)"
                    >
                      回复 ({{ review.reply_count || 0 }})
                    </el-button>
                    <el-button 
                      icon="Warning"
                      text
                      size="small"
                      @click="showReportDialog(review)"
                    >
                      举报
                    </el-button>
                    <el-button 
                      v-if="userStore.isLoggedIn && (review.user_id === userStore.user?.id || userStore.isAdmin)"
                      icon="Delete"
                      text
                      size="small"
                      type="danger"
                      @click="deleteReview(review)"
                    >
                      删除
                    </el-button>
                  </div>
                  
                  <div class="review-replies" v-if="review.replies?.length > 0">
                    <div 
                      v-for="reply in review.replies" 
                      :key="reply.id" 
                      class="reply-item"
                    >
                      <span class="reply-nickname">{{ reply.nickname }}</span>
                      <span v-if="reply.parent_nickname"> 回复 </span>
                      <span class="reply-parent" v-if="reply.parent_nickname">{{ reply.parent_nickname }}</span>
                      <span class="reply-colon">：</span>
                      <span class="reply-content">{{ reply.content }}</span>
                      <span class="reply-time">{{ formatDateTime(reply.created_at) }}</span>
                    </div>
                  </div>
                  
                  <div class="reply-form" v-if="replyingTo === review.id">
                    <el-input
                      v-model="replyContent"
                      placeholder="回复评论..."
                      size="small"
                    >
                      <template #append>
                        <el-button type="primary" size="small" @click="submitReply(review)">回复</el-button>
                      </template>
                    </el-input>
                  </div>
                </div>
                
                <div class="pagination-wrapper" v-if="reviewTotal > 0">
                  <el-pagination
                    v-model:current-page="reviewPage"
                    :page-size="20"
                    :total="reviewTotal"
                    layout="prev, pager, next"
                    @current-change="fetchReviews"
                  />
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </main>
    
    <el-dialog v-model="reportDialogVisible" title="举报评论" width="400px">
      <el-input
        v-model="reportReason"
        type="textarea"
        :rows="4"
        placeholder="请输入举报原因..."
        maxlength="500"
      />
      <template #footer>
        <el-button @click="reportDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submittingReport" @click="submitReport">提交举报</el-button>
      </template>
    </el-dialog>
    
    <Footer />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import Header from '@/components/Header.vue'
import Footer from '@/components/Footer.vue'
import { useUserStore } from '@/stores/user'
import * as movieApi from '@/api/movie'
import * as reviewApi from '@/api/review'
import * as userApi from '@/api/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const defaultPoster = 'https://picsum.photos/300/450?random=movie'

const loading = ref(false)
const loadingReviews = ref(false)
const movie = ref(null)
const movies = ref([])
const categories = ref([])

const userStatus = reactive({
  isWatched: false,
  isCollected: false,
  isWanted: false,
  userRating: null
})

const myRating = ref(0)

const reviews = ref([])
const reviewTotal = ref(0)
const reviewPage = ref(1)
const reviewContent = ref('')
const isAnonymous = ref(false)
const submittingReview = ref(false)
const replyingTo = ref(null)
const replyContent = ref('')

const reportDialogVisible = ref(false)
const currentReportReview = ref(null)
const reportReason = ref('')
const submittingReport = ref(false)

const formatDate = (date) => {
  if (!date) return ''
  return dayjs(date).format('YYYY年MM月DD日')
}

const formatDateTime = (date) => {
  if (!date) return ''
  return dayjs(date).format('YYYY-MM-DD HH:mm')
}

const fetchMovieDetail = async () => {
  loading.value = true
  try {
    const res = await movieApi.getMovieDetail(route.params.id)
    if (res.success) {
      movie.value = res.data
      
      if (res.data.userStatus) {
        Object.assign(userStatus, res.data.userStatus)
        myRating.value = userStatus.userRating || 0
      }
      
      if (userStore.isLoggedIn) {
        fetchUserStatus()
      }
    }
  } catch (error) {
    console.error('获取电影详情失败:', error)
    if (error.response?.status === 404) {
      router.push('/not-found')
    }
  } finally {
    loading.value = false
  }
}

const fetchUserStatus = async () => {
  try {
    const res = await userApi.getUserStatus(route.params.id)
    if (res.success) {
      Object.assign(userStatus, res.data)
      myRating.value = userStatus.userRating || 0
    }
  } catch (error) {
    console.error('获取用户状态失败:', error)
  }
}

const fetchReviews = async () => {
  loadingReviews.value = true
  try {
    const res = await reviewApi.getReviews(route.params.id, { page: reviewPage.value })
    if (res.success) {
      reviews.value = res.data.list
      reviewTotal.value = res.data.total
    }
  } catch (error) {
    console.error('获取评论失败:', error)
  } finally {
    loadingReviews.value = false
  }
}

const toggleWantToWatch = async () => {
  try {
    if (userStatus.isWanted) {
      await userApi.removeWantToWatch(route.params.id)
      userStatus.isWanted = false
      ElMessage.success('已取消标记想看')
    } else {
      await userApi.addWantToWatch(route.params.id)
      userStatus.isWanted = true
      ElMessage.success('已标记想看')
    }
  } catch (error) {
    console.error('操作失败:', error)
  }
}

const toggleCollection = async () => {
  try {
    if (userStatus.isCollected) {
      await userApi.removeFromCollections(route.params.id)
      userStatus.isCollected = false
      ElMessage.success('已取消收藏')
    } else {
      await userApi.addToCollections(route.params.id)
      userStatus.isCollected = true
      ElMessage.success('收藏成功')
    }
  } catch (error) {
    console.error('操作失败:', error)
  }
}

const handleShare = async () => {
  try {
    await movieApi.shareMovie(route.params.id, { platform: 'web' })
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: movie.value.title,
          text: `推荐电影：${movie.value.title}`,
          url: window.location.href
        })
      } catch (err) {
        if (err.name !== 'AbortError') {
          await navigator.clipboard.writeText(window.location.href)
          ElMessage.success('链接已复制到剪贴板')
        }
      }
    } else {
      await navigator.clipboard.writeText(window.location.href)
      ElMessage.success('链接已复制到剪贴板')
    }
  } catch (error) {
    console.error('分享失败:', error)
  }
}

const handleRate = async () => {
  try {
    const res = await reviewApi.rateMovie(route.params.id, myRating.value)
    if (res.success) {
      userStatus.userRating = myRating.value
      ElMessage.success('评分成功')
      fetchMovieDetail()
    }
  } catch (error) {
    console.error('评分失败:', error)
  }
}

const submitReview = async () => {
  if (!reviewContent.value.trim()) {
    ElMessage.warning('请输入评论内容')
    return
  }
  
  submittingReview.value = true
  try {
    const res = await reviewApi.createReview(route.params.id, {
      content: reviewContent.value.trim(),
      isAnonymous: isAnonymous.value
    })
    if (res.success) {
      ElMessage.success(res.message)
      reviewContent.value = ''
      isAnonymous.value = false
      reviewPage.value = 1
      fetchReviews()
    }
  } catch (error) {
    console.error('发布评论失败:', error)
  } finally {
    submittingReview.value = false
  }
}

const toggleLike = async (review) => {
  try {
    if (review.isLiked) {
      await reviewApi.unlikeReview(review.id)
      review.isLiked = false
      review.like_count = Math.max(0, (review.like_count || 0) - 1)
    } else {
      await reviewApi.likeReview(review.id)
      review.isLiked = true
      review.like_count = (review.like_count || 0) + 1
    }
  } catch (error) {
    console.error('点赞失败:', error)
  }
}

const replyTo = (review) => {
  if (!userStore.isLoggedIn) {
    router.push('/login')
    return
  }
  replyingTo.value = replyingTo.value === review.id ? null : review.id
  replyContent.value = ''
}

const submitReply = async (review) => {
  if (!replyContent.value.trim()) {
    ElMessage.warning('请输入回复内容')
    return
  }
  
  try {
    const res = await reviewApi.createReview(route.params.id, {
      content: replyContent.value.trim(),
      parentId: review.id
    })
    if (res.success) {
      ElMessage.success(res.message)
      replyingTo.value = null
      replyContent.value = ''
      review.reply_count = (review.reply_count || 0) + 1
      fetchReviews()
    }
  } catch (error) {
    console.error('回复失败:', error)
  }
}

const showReportDialog = (review) => {
  if (!userStore.isLoggedIn) {
    router.push('/login')
    return
  }
  currentReportReview.value = review
  reportReason.value = ''
  reportDialogVisible.value = true
}

const submitReport = async () => {
  if (!reportReason.value.trim()) {
    ElMessage.warning('请输入举报原因')
    return
  }
  
  submittingReport.value = true
  try {
    await reviewApi.reportReview(currentReportReview.value.id, reportReason.value.trim())
    ElMessage.success('举报已提交，我们会尽快处理')
    reportDialogVisible.value = false
  } catch (error) {
    console.error('举报失败:', error)
  } finally {
    submittingReport.value = false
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

watch(() => route.params.id, () => {
  fetchMovieDetail()
  reviewPage.value = 1
  fetchReviews()
})

onMounted(() => {
  fetchMovieDetail()
  fetchReviews()
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.movie-detail-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding: 24px 0;
}

.movie-detail {
  padding: 32px;
}

.movie-header {
  display: flex;
  gap: 32px;
  margin-bottom: 32px;
}

.poster-wrapper {
  width: 240px;
  flex-shrink: 0;
}

.poster {
  width: 100%;
  aspect-ratio: 2/3;
  object-fit: cover;
  border-radius: 8px;
}

.movie-info {
  flex: 1;
}

.title {
  font-size: 32px;
  font-weight: 600;
  color: $text-primary;
  margin-bottom: 8px;
}

.original-title {
  font-size: 16px;
  color: $text-secondary;
  margin-bottom: 16px;
}

.rating-section {
  margin-bottom: 24px;
  padding: 16px;
  background: linear-gradient(135deg, #fff5f5 0%, #fff0f0 100%);
  border-radius: 8px;
}

.rating-display {
  display: flex;
  align-items: center;
  gap: 12px;
}

.rating-value {
  font-size: 36px;
  font-weight: 700;
  color: $danger-color;
}

.rating-stars {
  display: flex;
  align-items: center;
}

.rating-count {
  font-size: 14px;
  color: $text-secondary;
}

.meta-list {
  margin-bottom: 24px;
}

.meta-item {
  display: flex;
  align-items: flex-start;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 8px;
}

.meta-label {
  color: $text-secondary;
  min-width: 72px;
}

.action-buttons {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.movie-section {
  margin-top: 32px;
  padding-top: 32px;
  border-top: 1px solid $border-light-color;
}

.section-title {
  font-size: 20px;
  font-weight: 600;
  color: $text-primary;
  margin-bottom: 16px;
  
  .count {
    font-size: 14px;
    color: $text-secondary;
    font-weight: normal;
  }
}

.description {
  line-height: 1.8;
  color: $text-secondary;
}

.my-rating {
  display: flex;
  align-items: center;
  gap: 16px;
  
  .rating-hint {
    color: $text-secondary;
    font-size: 14px;
  }
}

.review-form {
  margin-bottom: 24px;
}

.review-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
}

.review-login-tip {
  margin-bottom: 24px;
  
  .link {
    color: $primary-color;
    margin-left: 8px;
  }
}

.reviews-list {
  min-height: 100px;
}

.no-reviews {
  padding: 40px 0;
}

.review-item {
  padding: 20px 0;
  border-bottom: 1px solid $border-lighter-color;
  
  &:last-child {
    border-bottom: none;
  }
}

.review-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.review-user-info {
  display: flex;
  flex-direction: column;
}

.nickname {
  font-weight: 500;
  color: $text-primary;
}

.time {
  font-size: 12px;
  color: $text-placeholder;
}

.review-content {
  line-height: 1.6;
  color: $text-primary;
  margin-bottom: 12px;
}

.review-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.review-replies {
  margin-top: 12px;
  padding-left: 52px;
}

.reply-item {
  padding: 8px 0;
  font-size: 13px;
  
  .reply-nickname {
    color: $primary-color;
    font-weight: 500;
  }
  
  .reply-parent {
    color: $primary-color;
  }
  
  .reply-content {
    color: $text-primary;
  }
  
  .reply-time {
    margin-left: 8px;
    color: $text-placeholder;
  }
}

.reply-form {
  margin-top: 12px;
  padding-left: 52px;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

@media (max-width: 768px) {
  .main-content {
    padding: 16px 0;
  }
  
  .movie-detail {
    padding: 16px;
  }
  
  .movie-header {
    flex-direction: column;
    gap: 20px;
  }
  
  .poster-wrapper {
    width: 100%;
    max-width: 240px;
    margin: 0 auto;
  }
  
  .title {
    font-size: 24px;
  }
  
  .action-buttons {
    flex-direction: column;
    
    .el-button {
      width: 100%;
    }
  }
}
</style>
