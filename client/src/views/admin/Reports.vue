<template>
  <div class="reports-page">
    <div class="page-header">
      <h1 class="page-title">举报管理</h1>
    </div>
    
    <div class="filter-section card p-20">
      <el-form :inline="true" :model="filters">
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable @change="fetchReports">
            <el-option label="待处理" value="pending" />
            <el-option label="已处理" value="resolved" />
            <el-option label="已驳回" value="dismissed" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchReports">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </div>
    
    <div class="table-section card">
      <el-table
        v-loading="loading"
        :data="reports"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="举报人" width="150">
          <template #default="{ row }">
            <div class="user-info">
              <el-avatar :size="32" :src="row.reporter_avatar">
                <el-icon><User /></el-icon>
              </el-avatar>
              <span>{{ row.reporter_nickname }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="被举报内容" min-width="200">
          <template #default="{ row }">
            <div class="report-content">
              <p class="movie-title" v-if="row.movie_title">
                电影: {{ row.movie_title }}
              </p>
              <p class="review-content">{{ row.review_content }}</p>
              <p class="review-user" v-if="row.review_user_nickname">
                评论者: {{ row.review_user_nickname }}
              </p>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="举报原因" min-width="150">
          <template #default="{ row }">
            {{ row.reason }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="举报时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === 'pending'">
              <el-button type="success" text size="small" @click="handleResolve(row)">
                处理
              </el-button>
              <el-button type="warning" text size="small" @click="handleDismiss(row)">
                驳回
              </el-button>
            </template>
            <template v-else>
              <span class="text-muted">已处理</span>
            </template>
          </template>
        </el-table-column>
      </el-table>
      
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="filters.page"
          v-model:page-size="filters.limit"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="total, sizes, prev, pager, next"
          @size-change="fetchReports"
          @current-change="fetchReports"
        />
      </div>
    </div>
    
    <el-dialog
      v-model="handleDialogVisible"
      title="处理举报"
      width="400px"
    >
      <el-form label-width="80px">
        <el-form-item label="处理方式">
          <el-radio-group v-model="handleForm.action">
            <el-radio value="resolve">通过举报（删除评论）</el-radio>
            <el-radio value="dismiss">驳回举报</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="处理备注">
          <el-input
            v-model="handleForm.note"
            type="textarea"
            :rows="3"
            placeholder="请输入处理备注（选填）"
          />
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="handleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitHandle">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import * as adminApi from '@/api/admin'

const loading = ref(false)
const submitting = ref(false)
const reports = ref([])
const total = ref(0)
const handleDialogVisible = ref(false)
const currentReport = ref(null)

const filters = reactive({
  status: '',
  page: 1,
  limit: 20
})

const handleForm = reactive({
  action: 'resolve',
  note: ''
})

const getStatusType = (status) => {
  const map = {
    pending: 'warning',
    resolved: 'success',
    dismissed: 'info'
  }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = {
    pending: '待处理',
    resolved: '已处理',
    dismissed: '已驳回'
  }
  return map[status] || status
}

const formatDateTime = (date) => {
  if (!date) return ''
  return dayjs(date).format('YYYY-MM-DD HH:mm')
}

const resetFilters = () => {
  filters.status = ''
  filters.page = 1
  fetchReports()
}

const fetchReports = async () => {
  loading.value = true
  try {
    const params = {
      page: filters.page,
      limit: filters.limit
    }
    
    if (filters.status) {
      params.status = filters.status
    }
    
    const res = await adminApi.getReports(params)
    if (res.success) {
      reports.value = res.data.list
      total.value = res.data.total
    }
  } catch (error) {
    console.error('获取举报列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleResolve = (row) => {
  currentReport.value = row
  handleForm.action = 'resolve'
  handleForm.note = ''
  handleDialogVisible.value = true
}

const handleDismiss = (row) => {
  currentReport.value = row
  handleForm.action = 'dismiss'
  handleForm.note = ''
  handleDialogVisible.value = true
}

const submitHandle = async () => {
  if (!currentReport.value) return
  
  submitting.value = true
  try {
    const status = handleForm.action === 'resolve' ? 'resolved' : 'dismissed'
    const deleteReview = handleForm.action === 'resolve'
    
    await adminApi.handleReport(currentReport.value.id, {
      status,
      handleNote: handleForm.note,
      deleteReview
    })
    
    ElMessage.success('处理成功')
    handleDialogVisible.value = false
    fetchReports()
  } catch (error) {
    console.error('处理失败:', error)
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchReports()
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

.filter-section {
  margin-bottom: 20px;
}

.table-section {
  .user-info {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .report-content {
    .movie-title {
      font-size: 12px;
      color: $primary-color;
      margin-bottom: 4px;
    }
    
    .review-content {
      font-size: 13px;
      color: $text-primary;
      margin-bottom: 4px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .review-user {
      font-size: 12px;
      color: $text-secondary;
    }
  }
  
  .text-muted {
    color: $text-placeholder;
  }
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  padding: 16px;
}
</style>
