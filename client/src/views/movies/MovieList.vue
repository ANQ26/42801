<template>
  <div class="movie-list-page">
    <Header />
    
    <main class="main-content">
      <div class="container">
        <div class="page-header">
          <h1 class="page-title">电影列表</h1>
        </div>
        
        <div class="filter-section card p-20">
          <div class="filter-item">
            <span class="filter-label">分类：</span>
            <el-radio-group v-model="filters.categoryId" @change="handleFilterChange">
              <el-radio-button :value="null">全部</el-radio-button>
              <el-radio-button 
                v-for="category in categories" 
                :key="category.id"
                :value="category.id"
              >
                {{ category.name }}
              </el-radio-button>
            </el-radio-group>
          </div>
          
          <div class="filter-item">
            <span class="filter-label">状态：</span>
            <el-radio-group v-model="filters.status" @change="handleFilterChange">
              <el-radio-button :value="null">全部</el-radio-button>
              <el-radio-button value="showing">正在热映</el-radio-button>
              <el-radio-button value="coming">即将上映</el-radio-button>
            </el-radio-group>
          </div>
          
          <div class="filter-item">
            <span class="filter-label">排序：</span>
            <el-select v-model="filters.sort" @change="handleFilterChange" placeholder="排序方式">
              <el-option label="最新上映" value="release_date" />
              <el-option label="评分最高" value="rating" />
              <el-option label="最多人气" value="view_count" />
              <el-option label="最多收藏" value="collect_count" />
            </el-select>
          </div>
        </div>
        
        <div class="movie-list-section">
          <div class="movie-grid" v-loading="loading">
            <MovieCard v-for="movie in movies" :key="movie.id" :movie="movie" />
            
            <el-empty 
              v-if="movies.length === 0 && !loading" 
              description="暂无电影数据" 
              class="empty-state"
            />
          </div>
          
          <div class="pagination-wrapper" v-if="total > 0">
            <el-pagination
              v-model:current-page="filters.page"
              v-model:page-size="filters.limit"
              :page-sizes="[12, 24, 48]"
              :total="total"
              layout="total, sizes, prev, pager, next, jumper"
              @size-change="handleFilterChange"
              @current-change="handleFilterChange"
            />
          </div>
        </div>
      </div>
    </main>
    
    <Footer />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import Header from '@/components/Header.vue'
import Footer from '@/components/Footer.vue'
import MovieCard from '@/components/MovieCard.vue'
import * as movieApi from '@/api/movie'

const route = useRoute()

const loading = ref(false)
const movies = ref([])
const categories = ref([])
const total = ref(0)

const filters = reactive({
  categoryId: null,
  status: null,
  sort: 'release_date',
  page: 1,
  limit: 12
})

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

const fetchMovies = async () => {
  loading.value = true
  try {
    const params = {
      page: filters.page,
      limit: filters.limit,
      sort: filters.sort,
      order: 'desc'
    }
    
    if (filters.categoryId) {
      params.categoryId = filters.categoryId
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

const handleFilterChange = () => {
  filters.page = 1
  fetchMovies()
}

watch(() => route.query.categoryId, (newVal) => {
  if (newVal) {
    filters.categoryId = parseInt(newVal)
    fetchMovies()
  }
})

onMounted(() => {
  if (route.query.categoryId) {
    filters.categoryId = parseInt(route.query.categoryId)
  }
  fetchCategories()
  fetchMovies()
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.movie-list-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding: 24px 0;
}

.page-header {
  margin-bottom: 24px;
}

.page-title {
  font-size: 28px;
  font-weight: 600;
  color: $text-primary;
}

.filter-section {
  margin-bottom: 24px;
}

.filter-item {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  
  &:last-child {
    margin-bottom: 0;
  }
}

.filter-label {
  color: $text-secondary;
  font-weight: 500;
  min-width: 48px;
}

.movie-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 20px;
  min-height: 200px;
}

.empty-state {
  grid-column: 1 / -1;
  padding: 80px 0;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 32px;
}

@media (max-width: 768px) {
  .main-content {
    padding: 16px 0;
  }
  
  .page-title {
    font-size: 22px;
  }
  
  .filter-item {
    flex-wrap: wrap;
  }
  
  .movie-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
}
</style>
