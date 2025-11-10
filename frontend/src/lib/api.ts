import axios from 'axios'
import { Event, User, Ticket, Order, Vacancy, Match, Promotion, MediaFile } from '@/types'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// API service functions
export const eventsApi = {
  getAll: (params?: any) => api.get('/events', { params }),
  getById: (id: string) => api.get(`/events/${id}`),
  search: (query: string) => api.get('/events/search', { params: { q: query } }),
  create: (data: any) => api.post('/events', data),
  update: (id: string, data: any) => api.patch(`/events/${id}`, data),
  delete: (id: string) => api.delete(`/events/${id}`),
  getStats: () => api.get('/events/stats'),
}

export const ticketsApi = {
  book: (data: any) => api.post('/tickets/book', data),
  getAll: (params?: any) => api.get('/tickets', { params }),
  getById: (id: string) => api.get(`/tickets/${id}`),
  generatePDF: (id: string) => api.post(`/tickets/${id}/pdf`),
  use: (id: string) => api.post(`/tickets/${id}/use`),
  getEventTickets: (eventId: string) => api.get(`/tickets/event/${eventId}`),
}

export const ordersApi = {
  getAll: (params?: any) => api.get('/orders', { params }),
  getById: (id: string) => api.get(`/orders/${id}`),
  cancel: (id: string) => api.post(`/orders/${id}/cancel`),
  processPayment: (invoiceId: string) => api.post(`/orders/payment/${invoiceId}`),
  getStats: () => api.get('/orders/stats'),
}

export const usersApi = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data: any) => api.patch('/users/profile', data),
  updateLocation: (data: { lat: number; lng: number }) => api.patch('/users/location', data),
  getByTelegramId: (telegramId: string) => api.get(`/users/telegram/${telegramId}`),
  getById: (id: string) => api.get(`/users/${id}`),
  updateRole: (id: string, role: string) => api.patch(`/users/${id}/role`, { role }),
  verifyUser: (id: string) => api.patch(`/users/${id}/verify`),
}

export const tinderApi = {
  getNearby: (params?: any) => api.get('/tinder/nearby', { params }),
  swipe: (data: any) => api.post('/tinder/swipe', data),
  getMatches: (params?: any) => api.get('/tinder/matches', { params }),
  getMutualMatches: () => api.get('/tinder/matches/mutual'),
  getStats: () => api.get('/tinder/stats'),
  unmatch: (matchId: string) => api.delete(`/tinder/matches/${matchId}`),
  blockUser: (userId: string) => api.post(`/tinder/block/${userId}`),
}

export const vacanciesApi = {
  getAll: (params?: any) => api.get('/vacancies', { params }),
  getById: (id: string) => api.get(`/vacancies/${id}`),
  create: (data: any) => api.post('/vacancies', data),
  update: (id: string, data: any) => api.post(`/vacancies/${id}`, data),
  delete: (id: string) => api.delete(`/vacancies/${id}`),
  apply: (id: string, data: any) => api.post(`/vacancies/${id}/apply`, data),
  getApplications: (id: string) => api.get(`/vacancies/${id}/applications`),
  getUserApplications: () => api.get('/vacancies/applications'),
  updateApplication: (id: string, data: any) => api.post(`/vacancies/applications/${id}`, data),
  getStats: () => api.get('/vacancies/stats'),
}

export const promotionsApi = {
  getAll: (params?: any) => api.get('/promotions', { params }),
  getById: (id: string) => api.get(`/promotions/${id}`),
  create: (data: any) => api.post('/promotions', data),
  update: (id: string, data: any) => api.post(`/promotions/${id}`, data),
  delete: (id: string) => api.delete(`/promotions/${id}`),
  recordSale: (id: string, data: any) => api.post(`/promotions/${id}/sale`, data),
  getStats: () => api.get('/promotions/stats'),
  getEventPromotions: (eventId: string) => api.get(`/promotions/event/${eventId}`),
}

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsersStats: () => api.get('/admin/users'),
  getRevenueStats: () => api.get('/admin/revenue'),
  getEventStats: () => api.get('/admin/events'),
  getPromoterStats: () => api.get('/admin/promoters'),
  getSystemHealth: () => api.get('/admin/health'),
}

export const mediaApi = {
  getAll: (params?: any) => api.get('/media', { params }),
  getById: (id: string) => api.get(`/media/${id}`),
  create: (data: any) => api.post('/media', data),
  update: (id: string, data: any) => api.post(`/media/${id}`, data),
  delete: (id: string) => api.delete(`/media/${id}`),
  upload: (file: File, fileName?: string) => {
    const formData = new FormData()
    formData.append('file', file)
    if (fileName) formData.append('fileName', fileName)
    return api.post('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
  getEventMedia: (eventId: string) => api.get(`/media/event/${eventId}`),
  getStats: () => api.get('/media/stats'),
}

export const paymentsApi = {
  createInvoice: (data: any) => api.post('/payments/create-invoice', data),
  processWebhook: (data: any) => api.post('/payments/webhook', data),
  refund: (orderId: string, reason?: string) => api.post(`/payments/refund/${orderId}`, { reason }),
  getStats: () => api.post('/payments/stats'),
}

export const authApi = {
  telegram: (data: any) => api.post('/auth/telegram', data),
  verifyToken: (token: string) => api.post('/auth/verify', { token }),
}

export default api