const API_ROOT = '/api'
let csrfToken = ''

export function clearCsrfToken() { csrfToken = '' }

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

async function getCsrfToken() {
  const response = await fetch(`${API_ROOT}/auth/csrf`, { credentials: 'same-origin' })
  const data = await response.json()
  if (!response.ok) throw new ApiError(data.error || 'Could not start a secure session.', response.status)
  csrfToken = data.csrf_token
  return csrfToken
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const headers = new Headers(options.headers || {})
  headers.set('Accept', 'application/json')
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    if (!csrfToken) await getCsrfToken()
    headers.set('X-CSRF-Token', csrfToken)
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  }
  const response = await fetch(`${API_ROOT}${path}`, { ...options, method, headers, credentials: 'same-origin' })
  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await response.json() : null
  if (data?.csrf_token) csrfToken = data.csrf_token
  if (!response.ok) throw new ApiError(data?.error || `Request failed (${response.status}).`, response.status, data?.code, data)
  return data
}

export async function apiDownload(path, filename) {
  const response = await fetch(`${API_ROOT}${path}`, { credentials: 'same-origin' })
  if (!response.ok) throw new ApiError('Could not download the file.', response.status)
  const blob = await response.blob()
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}
