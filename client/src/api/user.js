import request from '@/utils/request'

export function updateProfile(data) {
  return request.put('/users/profile', data)
}

export function getWatchHistory(params) {
  return request.get('/users/watch-history', { params })
}

export function addToWatchHistory(movieId) {
  return request.post(`/users/watch-history/${movieId}`)
}

export function removeFromWatchHistory(movieId) {
  return request.delete(`/users/watch-history/${movieId}`)
}

export function getCollections(params) {
  return request.get('/users/collections', { params })
}

export function addToCollections(movieId) {
  return request.post(`/users/collections/${movieId}`)
}

export function removeFromCollections(movieId) {
  return request.delete(`/users/collections/${movieId}`)
}

export function getWantToWatch(params) {
  return request.get('/users/want-to-watch', { params })
}

export function addWantToWatch(movieId) {
  return request.post(`/users/want-to-watch/${movieId}`)
}

export function removeWantToWatch(movieId) {
  return request.delete(`/users/want-to-watch/${movieId}`)
}

export function getUserStatus(movieId) {
  return request.get(`/users/movie-status/${movieId}`)
}
