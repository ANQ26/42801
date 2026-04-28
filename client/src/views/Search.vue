<template>
  <div class="search-page">
    <Header />
    
    <main class="main-content">
      <div class="container">
        <div class="search-header">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索电影、导演、演员..."
            size="large"
            class="search-input"
            @keyup.enter="handleSearch"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
            <template #append>
              <el-button type="primary" @click="handleSearch" :loading="loading">
                搜索
              </el-button>
            </template>
          </el-input>
        </div>
        
        <div class="search-results" v-if="hasSearched">
          <div class="results-header">
            <h2 class="results-title">
              搜索 "<span class="keyword">{{ searchKeyword }}</span>" 的结果
              <span class="count" v-if="total > 0">（共 {{ total }} 条）</span>
            </h2>
          </div>
          
          <div class="movie-grid" v-loading="loading">
            <MovieCard v-for="movie in movies" :key="movie.id" :movie="movie" />
            
            <el-empty 
              v-if="movies.length === 0 && !loading" 
              description="没有找到相关电影"
              class="empty-state"
            >
              <template #image>
                <el-icon class="empty-icon"><Search /></el-icon>
              </template>
            </el-empty>
          </div>
          
          <div class="pagination-wrapper" v-if="total > 0">
            <el-pagination
              v-model:current-page="currentPage"
              :page-size="20"
              :total="total"
              layout="total, prev, pager, next"
              @current-change="fetchResults"
            />
          </div>
        </div>
        
        <div class="search-tips" v-else>
          <el-empty description="输入关键词开始搜索电影">
            <template #image>
              <el-icon class="empty-icon"><Film /></el-icon>
            </template>
          </el-empty>
        </div>
      </div>
    </main>
    
    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import Header from '@/components/Header.vue'
import Footer from '@/components/Footer.vue'
import MovieCard from '@/components/MovieCard.vue'
import * as movieApi from '@/api/movie'

const route = useRoute()

const searchKeyword = ref('')
const loading = ref(false)
const movies = ref([])
const total = ref(0)
const currentPage = ref(1)
const hasSearched = ref(false)

const handleSearch = () => {
  if (!searchKeyword.value.trim()) return
  currentPage.value = 1
  hasSearched.value = true
  fetchResults()
}

const fetchResults = async () => {
  if (!searchKeyword.value.trim()) return
  
  loading.value = true
  try {
    const res = await movieApi.searchMovies({
      keyword: searchKeyword.value.trim(),
      page: currentPage.value,
      limit: 20
    })
    if (res.success) {
      movies.value = res.data.list
      total.value = res.data.total
    }
  } catch (error) {
    console.error('搜索失败:', error)
  } finally {
    loading.value = false
  }
}

watch(() => route.query.keyword, (newVal) => {
  if (newVal && newVal !== searchKeyword.value) {
    searchKeyword.value = newVal
    currentPage.value = 1
    hasSearched.value = true
    fetchResults()
  }
})

onMounted(() => {
  if (route.query.keyword) {
    searchKeyword.value = route.query.keyword
    hasSearched.value = true
    fetchResults()
  }
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.search-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding: 24px 0;
}

.search-header {
  margin-bottom: 32px;
}

.search-input {
  max-width: 600px;
  margin: 0 auto;
}

.search-results {
  min-height: 200px;
}

.results-header {
  margin-bottom: 24px;
}

.results-title {
  font-size: 18px;
  color: $text-primary;
  
  .keyword {
    color: $primary-color;
    font-weight: 600;
  }
  
  .count {
    font-size: 14px;
    color: $text-secondary;
    font-weight: normal;
    margin-left: 8px;
  }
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

.empty-icon {
  font-size: 64px;
  color: $text-placeholder;
}

.search-tips {
  padding: 80px 0;
  text-align: center;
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
  
  .movie-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
}
</style>
