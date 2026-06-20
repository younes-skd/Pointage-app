const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

function getToken() {
  return localStorage.getItem('auth_token')
}

async function request(path, options = {}) {
  const token = getToken()
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const isJson = res.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await res.json() : await res.text()

  if (!res.ok) {
    const message = (data && data.message) || `Erreur ${res.status}`
    if (res.status === 401) {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
    }
    throw new Error(message)
  }
  return data
}

// ─── Auth ────────────────────────────────────────────
export const apiLogin = (email, password) =>
  request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })

export const apiGetMe = () => request('/auth/me')

// ─── Users ───────────────────────────────────────────
export const getEmployees = () => request('/users')
export const addEmployee = (data) => request('/users', { method: 'POST', body: JSON.stringify(data) })
export const deleteEmployee = (id) => request(`/users/${id}`, { method: 'DELETE' })

// ─── Pointages ───────────────────────────────────────
export const getPointages = (filters = {}) => {
  const params = new URLSearchParams(filters).toString()
  return request(`/pointages${params ? `?${params}` : ''}`)
}
export const addPointage = (data) => request('/pointages', { method: 'POST', body: JSON.stringify(data) })
export const getTodayPointageForUser = () => request('/pointages/today')
export const getPointageQrToken = () => request('/pointages/qr-token')
export const verifyPointageQr = (scannedCode) =>
  request('/pointages/verify-qr', { method: 'POST', body: JSON.stringify({ scannedCode }) })

// ─── Congés ──────────────────────────────────────────
export const getConges = (filters = {}) => {
  const params = new URLSearchParams(filters).toString()
  return request(`/conges${params ? `?${params}` : ''}`)
}
export const addConge = (data) => request('/conges', { method: 'POST', body: JSON.stringify(data) })
export const updateCongeStatut = (id, statut) =>
  request(`/conges/${id}`, { method: 'PUT', body: JSON.stringify({ statut }) })

// ─── Stats ───────────────────────────────────────────
export const getDashboardStats = () => request('/stats')
export const getEmployeeStats = () => request('/stats/me')
