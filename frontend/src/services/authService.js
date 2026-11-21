import { apiRequest, clearCsrfToken } from './apiClient.js'

export const authService = {
  me: () => apiRequest('/auth/me'),
  login: credentials => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  async logout() {
    try { return await apiRequest('/auth/logout', { method: 'POST' }) }
    finally { clearCsrfToken() }
  },
  requestReset: username => apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ username }) }),
  changePassword: payload => apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
}
