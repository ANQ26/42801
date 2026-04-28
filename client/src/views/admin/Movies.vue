<template>
  <div class="movies-page">
    <div class="page-header flex-between">
      <h1 class="page-title">电影管理</h1>
      <el-button type="primary" @click="openCreateDialog">
        <el-icon><Plus /></el-icon>
        添加电影
      </el-button>
    </div>
    
    <div class="filter-section card p-20">
      <el-form :inline="true" :model="filters">
        <el-form-item label="关键词">
          <el-input
            v-model="filters.keyword"
            placeholder="搜索电影名称"
            clearable
            @keyup.enter="fetchMovies"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable>
            <el-option label="正在热映" value="showing" />
            <el-option label="即将上映" value="coming" />
            <el-option label="已下线" value="offline" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchMovies">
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
        :data="movies"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="title" label="电影名称" min-width="200">
          <template #default="{ row }">
            <div class="movie-info">
              <img :src="row.poster || defaultPoster" class="mini-poster" />
              <div>
                <p class="title">{{ row.title }}</p>
                <p class="original-title" v-if="row.original_title">{{ row.original_title }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="rating" label="评分" width="100">
          <template #default="{ row }">
            <span class="rating" :class="{ 'rating-good': row.rating >= 7 }">
              {{ row.rating > 0 ? row.rating.toFixed(1) : '-' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="view_count" label="浏览量" width="100" />
        <el-table-column prop="collect_count" label="收藏数" width="100" />
        <el-table-column prop="is_hot" label="热门" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.is_hot" type="danger" size="small">热门</el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="openEditDialog(row)">
              编辑
            </el-button>
            <el-button type="danger" text size="small" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="filters.page"
          v-model:page-size="filters.limit"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="fetchMovies"
          @current-change="fetchMovies"
        />
      </div>
    </div>
    
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑电影' : '添加电影'"
      width="700px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="movieFormRef"
        :model="movieForm"
        :rules="movieRules"
        label-width="100px"
      >
        <el-row :gutter="20">
          <el-col :span="16">
            <el-form-item label="电影名称" prop="title">
              <el-input v-model="movieForm.title" placeholder="请输入电影名称" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="状态" prop="status">
              <el-select v-model="movieForm.status" placeholder="请选择状态" style="width: 100%">
                <el-option label="正在热映" value="showing" />
                <el-option label="即将上映" value="coming" />
                <el-option label="已下线" value="offline" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="原片名">
          <el-input v-model="movieForm.original_title" placeholder="请输入原片名（选填）" />
        </el-form-item>
        
        <el-form-item label="海报链接">
          <el-input v-model="movieForm.poster" placeholder="请输入海报图片链接" />
        </el-form-item>
        
        <el-form-item label="简介">
          <el-input
            v-model="movieForm.description"
            type="textarea"
            :rows="4"
            placeholder="请输入电影简介"
          />
        </el-form-item>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="上映日期">
              <el-date-picker
                v-model="movieForm.release_date"
                type="date"
                placeholder="选择上映日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="片长（分钟）">
              <el-input-number v-model="movieForm.duration" :min="1" placeholder="请输入片长" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item label="导演">
          <el-input v-model="movieForm.director" placeholder="请输入导演" />
        </el-form-item>
        
        <el-form-item label="主演">
          <el-input v-model="movieForm.actors" placeholder="请输入主演，用逗号分隔" />
        </el-form-item>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="国家/地区">
              <el-input v-model="movieForm.country" placeholder="请输入国家/地区" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="语言">
              <el-input v-model="movieForm.language" placeholder="请输入语言" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="电影分类">
              <el-select
                v-model="movieForm.category_ids"
                multiple
                placeholder="请选择分类"
                style="width: 100%"
              >
                <el-option
                  v-for="category in categories"
                  :key="category.id"
                  :label="category.name"
                  :value="category.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="设为热门">
              <el-switch v-model="movieForm.is_hot" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitMovie">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as adminApi from '@/api/admin'
import * as movieApi from '@/api/movie'

const defaultPoster = 'https://picsum.photos/60/80?random=movie'

const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const movies = ref([])
const categories = ref([])
const total = ref(0)
const movieFormRef = ref(null)

const filters = reactive({
  keyword: '',
  status: '',
  page: 1,
  limit: 20
})

const movieForm = reactive({
  id: null,
  title: '',
  original_title: '',
  poster: '',
  description: '',
  release_date: '',
  duration: null,
  director: '',
  actors: '',
  country: '',
  language: '',
  status: 'showing',
  is_hot: false,
  category_ids: []
})

const movieRules = {
  title: [
    { required: true, message: '请输入电影名称', trigger: 'blur' }
  ],
  status: [
    { required: true, message: '请选择状态', trigger: 'change' }
  ]
}

const getStatusType = (status) => {
  const map = {
    showing: 'success',
    coming: 'warning',
    offline: 'info'
  }
  return map[status] || 'info'
}

const getStatusText = (status) => {
  const map = {
    showing: '正在热映',
    coming: '即将上映',
    offline: '已下线'
  }
  return map[status] || status
}

const resetFilters = () => {
  filters.keyword = ''
  filters.status = ''
  filters.page = 1
  fetchMovies()
}

const fetchMovies = async () => {
  loading.value = true
  try {
    const params = {
      page: filters.page,
      limit: filters.limit
    }
    
    if (filters.keyword) {
      params.keyword = filters.keyword
    }
    if (filters.status) {
      params.status = filters.status
    }
    
    const res = await movieApi.getMovieList(params)
    if (res.success) {
      movies.value = res.data.list
      total.value = res.data.total
    }
  } catch (error) {
    console.error('获取电影列表失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchCategories = async () => {
  try {
    const res = await movieApi.getCategories()
    if (res.success) {
      categories.value = res.data
    }
  } catch (error) {
    console.error('获取分类失败:', error)
  }
}

const resetMovieForm = () => {
  movieForm.id = null
  movieForm.title = ''
  movieForm.original_title = ''
  movieForm.poster = ''
  movieForm.description = ''
  movieForm.release_date = ''
  movieForm.duration = null
  movieForm.director = ''
  movieForm.actors = ''
  movieForm.country = ''
  movieForm.language = ''
  movieForm.status = 'showing'
  movieForm.is_hot = false
  movieForm.category_ids = []
}

const openCreateDialog = () => {
  isEdit.value = false
  resetMovieForm()
  dialogVisible.value = true
}

const openEditDialog = (row) => {
  isEdit.value = true
  movieForm.id = row.id
  movieForm.title = row.title || ''
  movieForm.original_title = row.original_title || ''
  movieForm.poster = row.poster || ''
  movieForm.description = row.description || ''
  movieForm.release_date = row.release_date || ''
  movieForm.duration = row.duration || null
  movieForm.director = row.director || ''
  movieForm.actors = row.actors || ''
  movieForm.country = row.country || ''
  movieForm.language = row.language || ''
  movieForm.status = row.status || 'showing'
  movieForm.is_hot = !!row.is_hot
  movieForm.category_ids = row.category_ids || []
  dialogVisible.value = true
}

const submitMovie = async () => {
  if (!movieFormRef.value) return
  
  await movieFormRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        const data = { ...movieForm }
        
        if (isEdit.value) {
          await adminApi.updateMovie(movieForm.id, data)
          ElMessage.success('更新成功')
        } else {
          await adminApi.createMovie(data)
          ElMessage.success('创建成功')
        }
        
        dialogVisible.value = false
        fetchMovies()
      } catch (error) {
        console.error('保存失败:', error)
      } finally {
        submitting.value = false
      }
    }
  })
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(`确定要删除电影「${row.title}」吗？此操作不可恢复。`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await adminApi.deleteMovie(row.id)
    ElMessage.success('删除成功')
    fetchMovies()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
    }
  }
}

onMounted(() => {
  fetchMovies()
  fetchCategories()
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
  .mini-poster {
    width: 50px;
    height: 70px;
    object-fit: cover;
    border-radius: 4px;
    flex-shrink: 0;
  }
  
  .movie-info {
    display: flex;
    align-items: center;
    gap: 12px;
    
    .title {
      font-weight: 500;
      margin-bottom: 2px;
    }
    
    .original-title {
      font-size: 12px;
      color: $text-secondary;
    }
  }
  
  .rating {
    font-weight: 600;
    
    &.rating-good {
      color: $success-color;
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
