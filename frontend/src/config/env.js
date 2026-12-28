/**
 * Twelve-Factor App (Config - Frontend)
 * Seluruh konfigurasi environment dibaca dari import.meta.env (Vite)
 * agar tidak ada konfigurasi lingkungan yang di-hardcode di kode sumber.
 */
const isLocalHost =
  typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)

const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim()

export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'TelU Room Booking',
  appEnv: import.meta.env.VITE_APP_ENV || (isLocalHost ? 'development' : 'production'),
  apiBaseUrl: (rawApiBaseUrl || (isLocalHost ? 'http://localhost:8000' : '')).replace(/\/$/, ''),
  debug: String(import.meta.env.VITE_DEBUG || 'false').toLowerCase() === 'true',
}
