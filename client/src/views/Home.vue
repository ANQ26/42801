<template>
  <div class="home">
    <Header />
    
    <main class="main-content">
      <section class="hero-section">
        <div class="container">
          <div class="hero-content">
            <h1>发现好电影，分享真感受</h1>
            <p>千万影迷在这里分享观影体验，发现更多精彩电影</p>
            <div class="search-big">
              <el-input
                v-model="searchKeyword"
                placeholder="搜索电影、导演、演员..."
                size="large"
                class="search-input"
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
                <template #append>
                  <el-button type="primary" @click="handleSearch">搜索</el-button>
                </template>
              </el-input>
            </div>
          </div>
        </div>
      </section>
      
      <section class="section">
        <div class="container">
          <div class="section-header flex-between">
            <h2 class="section-title">
              <el-icon><Hot /></el-icon>
              热门推荐
            </h2>
            <router-link to="/movies" class="more">查看更多 <el-icon><ArrowRight /></el-icon></router-link>
          </div>
          
          <div class="movie-grid" v-loading="loadingHot">
            <MovieCard v-for="movie in hotMovies" :key="movie.id" :movie="movie" />
            <el-empty v-if="hotMovies.length === 0 && !loadingHot" description="暂无电影数据" />
          </div>
        </div>
      </section>
      
      <section class="section">
        <div class="container">
          <div class="section-header flex-between">
            <h2 class="section-title">
              <el-icon><Trophy /></el-icon>
              高分榜
            </h2>
          </div>
          
          <div class="movie-grid" v-loading="loadingTop">
            <MovieCard v-for="movie in topMovies" :key="movie.id" :movie="movie" />
          </div>
        </div>
      </section>
      
      <section class="section categories-section">
        <div class="container">
          <div class="section-header">
            <h2 class="section-title">
              <el-icon><Menu /></el-icon>
              电影分类
            </h2>
          </div>
          
          <div class="categories-grid">
            <router-link 
              v-for="category in categories" 
              :key="category.id"
              :to="{ name: 'MovieList', query: { categoryId: category.id } }"
              class="category-card"
            >
              <el-icon class="category-icon"><Film /></el-icon>
              <span class="category-name">{{ category.name }}</span>
            </router-link>
          </div>
        </div>
      </section>
    </main>
    
    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Header from '@/components/Header.vue'
import Footer from '@/components/Footer.vue'
import MovieCard from '@/components/MovieCard.vue'
import * as movieApi from '@/api/movie'

const router = useRouter()

const searchKeyword = ref('')
const loadingHot = ref(false)
const loadingTop = ref(false)
const hotMovies = ref([])
const topMovies = ref([])
const categories = ref([])

const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push({ 
      name: 'Search', 
      query: { keyword: searchKeyword.value } 
    })
  }
}

const fetchHotMovies = async () => {
  loadingHot.value = true
  try {
    const res = await movieApi.getHotMovies({ limit: 8 })
    if (res.success) {
      hotMovies.value = res.data
    }
  } catch (error) {
    console.error('获取热门电影失败:', error)
  } finally {
    loadingHot.value = false
  }
}

const fetchTopMovies = async () => {
  loadingTop.value = true
  try {
    const res = await movieApi.getTopRatedMovies({ limit: 8 })
    if (res.success) {
      topMovies.value = res.data
    }
  } catch (error) {
    console.error('获取高分电影失败:', error)
  } finally {
    loadingTop.value = false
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

onMounted(() => {
  fetchHotMovies()
  fetchTopMovies()
  fetchCategories()
})
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.home {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
}

.hero-section {
  background: linear-gradient(135deg, $primary-color 0%, #667eea 100%);
  padding: 80px 0;
  color: $white;
  text-align: center;
}

.hero-content {
  max-width: 600px;
  margin: 0 auto;
  
  h1 {
    font-size: 36px;
    margin-bottom: 16px;
  }
  
  p {
    font-size: 16px;
    opacity: 0.9;
    margin-bottom: 32px;
  }
}

.search-big {
  max-width: 500px;
  margin: 0 auto;
}

.section {
  padding: 50px 0;
}

.section-header {
  margin-bottom: 30px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 24px;
  font-weight: 600;
  color: $text-primary;
  
  .el-icon {
    color: $primary-color;
  }
}

.more {
  color: $text-secondary;
  display: flex;
  align-items: center;
  gap: 4px;
  
  &:hover {
    color: $primary-color;
  }
}

.movie-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 20px;
}

.categories-section {
  background: $white;
}

.categories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 16px;
}

.category-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px;
  background: $bg-color;
  border-radius: 8px;
  color: $text-primary;
  transition: all 0.3s;
  
  &:hover {
    background: $primary-color;
    color: $white;
    
    .category-icon {
      color: $white;
    }
  }
}

.category-icon {
  font-size: 32px;
  color: $primary-color;
  transition: color 0.3s;
}

.category-name {
  font-size: 14px;
  font-weight: 500;
}

@media (max-width: 768px) {
  .hero-section {
    padding: 40px 20px;
  }
  
  .hero-content {
    h1 {
      font-size: 24px;
    }
    
    p {
      font-size: 14px;
    }
  }
  
  .section {
    padding: 30px 0;
  }
  
  .movie-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  
  .categories-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
</style>
