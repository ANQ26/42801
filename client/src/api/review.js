import request from '@/utils/request'

export function rateMovie(movieId, rating) {
  return request.put(`/reviews/rate/${movieId}`, { rating })
}

export function createReview(movieId, data) {
  return request.post(`/reviews/movie/${movieId}`, data)
}

export function getReviews(movieId, params) {
  return request.get(`/reviews/movie/${movieId}`, { params })
}

export function getUserReviews(params) {
  return request.get('/reviews/my', { params })
}

export function likeReview(reviewId) {
  return request.post(`/reviews/like/${reviewId}`)
}

export function unlikeReview(reviewId) {
  return request.delete(`/reviews/like/${reviewId}`)
}

export function reportReview(reviewId, reason) {
  return request.post(`/reviews/report/${reviewId}`, { reason })
}

export function deleteReview(reviewId) {
  return request.delete(`/reviews/${reviewId}`)
}
