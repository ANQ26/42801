import request from '@/utils/request'

export function getMovieList(params) {
  return request.get('/movies', { params })
}

export function getMovieDetail(id) {
  return request.get(`/movies/${id}`)
}

export function getHotMovies(params) {
  return request.get('/movies/hot', { params })
}

export function getTopRatedMovies(params) {
  return request.get('/movies/top-rated', { params })
}

export function getCategories() {
  return request.get('/movies/categories')
}

export function searchMovies(params) {
  return request.get('/movies/search', { params })
}

export function shareMovie(movieId, data) {
  return request.post(`/movies/${movieId}/share`, data)
}
