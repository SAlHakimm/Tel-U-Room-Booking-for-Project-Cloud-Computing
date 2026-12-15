import { mockApi } from './mockApi.js'

// Satu-satunya tempat front-end berbicara dengan back-end, lewat HTTP.
// Saat di-deploy ke Vercel tanpa VITE_API_BASE_URL, otomatis memakai demo mode in-memory.
const isLocalHost =
  typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)
const BASE = import.meta.env.VITE_API_BASE_URL || (isLocalHost ? 'http://localhost:8000' : '')
export const IS_DEMO_MODE = !BASE
const SESSION_KEY = 'telu.session'
const LEGACY_USER_KEY = 'telu.user'

let authToken = null

export function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && parsed.user && parsed.token) {
      authToken = parsed.token
      return parsed
    }
    return null
  } catch {
    return null
  }
}

export function saveSession(session) {
  authToken = session?.token || null
  try {
    if (session) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } else {
      sessionStorage.removeItem(SESSION_KEY)
    }
    sessionStorage.removeItem(LEGACY_USER_KEY)
  } catch { /* penyimpanan sesi tidak tersedia */ }
}

export function clearSession() {
  authToken = null
  try {
    sessionStorage.removeItem(SESSION_KEY)
    sessionStorage.removeItem(LEGACY_USER_KEY)
  } catch { /* abaikan */ }
}

function formatError(detail, status) {
  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((item) => {
        if (typeof item === 'string') return item
        if (item && typeof item === 'object') {
          const loc = Array.isArray(item.loc)
            ? item.loc.filter((part) => part !== 'body').join('.')
            : ''
          const msg = item.msg || item.message || JSON.stringify(item)
          return loc ? `${loc}: ${msg}` : msg
        }
        return String(item)
      })
      .join('; ')
  }
  if (detail && typeof detail === 'object') {
    return detail.message || detail.msg || JSON.stringify(detail)
  }
  return `HTTP ${status}`
}

async function request(path, options = {}) {
  const token = authToken || loadSession()?.token
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  if (res.status === 204) return null
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(formatError(body.detail, res.status))
  return body
}

const qs = (params) => {
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  )
  const s = new URLSearchParams(clean).toString()
  return s ? `?${s}` : ''
}

const currentToken = () => authToken || loadSession()?.token

export const api = IS_DEMO_MODE
  ? {
      login: (email, password) => mockApi.login(email, password),
      logout: () => mockApi.logout(currentToken()),
      register: (payload) => mockApi.register(payload, currentToken()),

      listUsers: (filters = {}) => mockApi.listUsers(filters, currentToken()),
      createUser: (payload) => mockApi.createUser(payload, currentToken()),
      updateUser: (id, payload) => mockApi.updateUser(id, payload, currentToken()),
      deleteUser: (id) => mockApi.deleteUser(id, currentToken()),

      listRooms: (filters = {}) => mockApi.listRooms(filters),
      getRoom: (id) => mockApi.getRoom(id),
      createRoom: (payload) => mockApi.createRoom(payload, currentToken()),
      updateRoom: (id, payload) => mockApi.updateRoom(id, payload, currentToken()),
      deleteRoom: (id) => mockApi.deleteRoom(id, currentToken()),
      roomSchedule: (id, date) => mockApi.roomSchedule(id, date),

      listBookings: (filters = {}) => mockApi.listBookings(filters, currentToken()),
      createBooking: (payload) => mockApi.createBooking(payload, currentToken()),
      updateBooking: (id, payload) => mockApi.updateBooking(id, payload, currentToken()),
      cancelBooking: (id) => mockApi.cancelBooking(id, currentToken()),
      decide: (id, status, rejection_reason) =>
        mockApi.decide(id, status, rejection_reason, currentToken()),
      summary: (today) => mockApi.summary(today, currentToken()),
    }
  : {
      login: (email, password) =>
        request('/users/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
      logout: () => request('/users/logout', { method: 'POST' }),
      register: (payload) =>
        request('/users', { method: 'POST', body: JSON.stringify(payload) }),

      listUsers: (filters = {}) => request(`/users${qs(filters)}`),
      createUser: (payload) =>
        request('/users', { method: 'POST', body: JSON.stringify(payload) }),
      updateUser: (id, payload) =>
        request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
      deleteUser: (id) => request(`/users/${id}`, { method: 'DELETE' }),

      listRooms: (filters = {}) => request(`/rooms${qs(filters)}`),
      getRoom: (id) => request(`/rooms/${id}`),
      createRoom: (payload) => request('/rooms', { method: 'POST', body: JSON.stringify(payload) }),
      updateRoom: (id, payload) =>
        request(`/rooms/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
      deleteRoom: (id) => request(`/rooms/${id}`, { method: 'DELETE' }),
      roomSchedule: (id, date) => request(`/rooms/${id}/schedule${qs({ date })}`),

      listBookings: (filters = {}) => request(`/bookings${qs(filters)}`),
      createBooking: (payload) =>
        request('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
      updateBooking: (id, payload) =>
        request(`/bookings/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
      cancelBooking: (id) => request(`/bookings/${id}`, { method: 'DELETE' }),
      decide: (id, status, rejection_reason) =>
        request(`/bookings/${id}/status`, {
          method: 'PATCH',
          body: JSON.stringify(rejection_reason ? { status, rejection_reason } : { status }),
        }),
      summary: (today) => request(`/bookings/summary${qs({ today })}`),
    }
