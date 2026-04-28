<template>
  <router-link :to="{ name: 'MovieDetail', params: { id: movie.id } }" class="movie-card">
    <div class="poster-wrapper">
      <img 
        :src="movie.poster || defaultPoster" 
        :alt="movie.title"
        class="poster"
      />
      <div class="rating" v-if="movie.rating > 0">
        <el-icon><Star /></el-icon>
        {{ movie.rating }}
      </div>
    </div>
    <div class="info">
      <h3 class="title ellipsis">{{ movie.title }}</h3>
      <p class="meta" v-if="movie.release_date">
        {{ formatDate(movie.release_date) }}
      </p>
      <p class="meta" v-else-if="movie.duration">
        {{ movie.duration }}分钟
      </p>
      <div class="categories" v-if="movie.category_names?.length">
        <el-tag 
          v-for="(cat, index) in movie.category_names.slice(0, 2)" 
          :key="index"
          size="small"
          effect="plain"
        >
          {{ cat }}
        </el-tag>
      </div>
    </div>
  </router-link>
</template>

<script setup>
import { defineProps } from 'vue'
import dayjs from 'dayjs'

defineProps({
  movie: {
    type: Object,
    required: true
  }
})

const defaultPoster = 'https://picsum.photos/300/450?random=movie'

const formatDate = (date) => {
  if (!date) return ''
  return dayjs(date).format('YYYY年MM月DD日')
}
</script>

<style scoped lang="scss">
@use '@/styles/variables' as *;

.movie-card {
  display: block;
  background: $white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: $shadow-light;
  transition: transform 0.3s, box-shadow 0.3s;
  color: $text-primary;
  
  &:hover {
    transform: translateY(-4px);
    box-shadow: $shadow-dark;
    
    .title {
      color: $primary-color;
    }
  }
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

.info {
  padding: 12px;
}

.title {
  font-size: 15px;
  font-weight: 500;
  margin-bottom: 6px;
  line-height: 1.4;
}

.meta {
  font-size: 12px;
  color: $text-secondary;
  margin-bottom: 8px;
}

.categories {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
</style>
