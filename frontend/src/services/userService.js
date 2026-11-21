import { apiRequest } from './apiClient.js'

export const userService = {
  async list() { return (await apiRequest('/users')).users },
  create: user => apiRequest('/users', { method: 'POST', body: JSON.stringify(user) }),
  toggle: id => apiRequest(`/users/${id}/status`, { method: 'PATCH' }),
  resetPassword: (id, password) => apiRequest(`/users/${id}/reset-password`, { method: 'POST', body: JSON.stringify({ password }) }),
  employeeDetails: () => apiRequest('/admin/employees'),
  audit: () => apiRequest('/admin/audit'),
}
