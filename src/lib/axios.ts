import axios, { type InternalAxiosRequestConfig } from 'axios'
import { API_BASE_URL } from '@/config/env'
import { useSessionStore } from '@/store/session.store'
import type { TokenPairRes } from '@/features/auth/auth.types'

/**
 * Shared axios instance for the WashCarts backend (../backend/washcarts).
 * Adds the Bearer access token to every request and, on a 401, refreshes the
 * token pair once with the stored refresh token and retries the request.
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    Accept: 'application/json',
  },
})

const AUTH_PATHS = ['/v1/auth/']

api.interceptors.request.use((config) => {
  const token = useSessionStore.getState().accessToken
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshing: Promise<string | null> | null = null

/** Single-flight refresh: one /v1/auth/refresh call at a time. */
function refreshAccessToken(): Promise<string | null> {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = useSessionStore.getState().refreshToken
      if (!refreshToken) return null
      try {
        const res = await api.post('/v1/auth/refresh', { refreshToken })
        const tokens = res.data?.data as TokenPairRes | undefined
        if (!tokens?.accessToken) return null
        useSessionStore.getState().setTokens(tokens)
        return tokens.accessToken
      } catch {
        return null
      } finally {
        refreshing = null
      }
    })()
  }
  return refreshing
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean }

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error?.config as RetriableConfig | undefined
    const status = error?.response?.status
    const url = String(original?.url || '')
    const isAuthPath = AUTH_PATHS.some((p) => url.includes(p))

    if (status === 401 && original && !original._retry && !isAuthPath) {
      original._retry = true
      const token = await refreshAccessToken()
      if (token) {
        original.headers.Authorization = `Bearer ${token}`
        return api(original)
      }
      useSessionStore.getState().clear()
    }
    return Promise.reject(error)
  },
)

export { unwrap, unwrapList, extractApiErrorMessage } from '@/lib/api/response'
