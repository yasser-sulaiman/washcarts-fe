/**
 * Central env access. VITE_API_BASE_URL is required: without it the app would
 * call "undefined/..." on its first backend request, so fail clearly at boot.
 */
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL

if (!rawBaseUrl) {
  throw new Error('VITE_API_BASE_URL is required — see .env.example')
}

/** Backend origin (../backend/washcarts), trailing slashes removed. */
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '')

/** Absolute URL for a backend path, e.g. apiUrl('/v1/auth/login'). */
export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}
