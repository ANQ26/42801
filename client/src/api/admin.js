import request from '@/utils/request'

export function getUsers(params) {
  return request.get('/admin/users', { params })
}

export function updateUserStatus(userId, status) {
  return request.put(`/admin/users/${userId}/status`, { status })
}

export function updateUserRole(userId, role) {
  return request.put(`/admin/users/${userId}/role`, { role })
}

export function createMovie(data) {
  return request.post('/admin/movies', data)
}

export function updateMovie(movieId, data) {
  return request.put(`/admin/movies/${movieId}`, data)
}

export function deleteMovie(movieId) {
  return request.delete(`/admin/movies/${movieId}`)
}

export function getPendingReviews(params) {
  return request.get('/admin/reviews/pending', { params })
}

export function auditReview(reviewId, status) {
  return request.put(`/admin/reviews/${reviewId}/audit`, { status })
}

export function getReports(params) {
  return request.get('/admin/reports', { params })
}

export function handleReport(reportId, data) {
  return request.put(`/admin/reports/${reportId}/handle`, data)
}

export function getStatistics() {
  return request.get('/admin/statistics')
}

export function getSystemConfigs() {
  return request.get('/admin/configs')
}

export function updateSystemConfig(key, value) {
  return request.put(`/admin/configs/${key}`, { value })
}

export function createCategory(data) {
  return request.post('/admin/categories', data)
}

export function updateCategory(categoryId, data) {
  return request.put(`/admin/categories/${categoryId}`, data)
}

export function deleteCategory(categoryId) {
  return request.delete(`/admin/categories/${categoryId}`)
}
