import { apiRequest, apiDownload } from './apiClient.js'

export const peopleService = {
  async list(params = {}) {
    const query = new URLSearchParams(params)
    const queryString = query.toString()
    const result = await apiRequest(`/people${queryString ? `?${queryString}` : ''}`)
    return result.people
  },
  async create(person) {
    return (await apiRequest('/people', { method: 'POST', body: JSON.stringify(person) })).person
  },
  async update(person) {
    return (await apiRequest(`/people/${person.id}`, { method: 'PUT', body: JSON.stringify(person) })).person
  },
  remove: id => apiRequest(`/people/${id}`, { method: 'DELETE' }),
  async importCsv(file) {
    const form = new FormData()
    form.append('file', file)
    return apiRequest('/people/import', { method: 'POST', body: form })
  },
  downloadTemplate: () => apiDownload('/people/import-template', 'people-import-template.csv'),
}
