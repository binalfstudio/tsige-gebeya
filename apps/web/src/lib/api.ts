// =============================================================
// API Client
// Typed Axios instance that reads tokens from localStorage,
// auto-refreshes on 401, and formats errors consistently.
// NEVER exposes AI keys or secrets — all AI calls go via backend.
// =============================================================

import axios, { AxiosError } from 'axios'
import { API_BASE } from '@/app/env'

const BASE_URL = API_BASE

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

// ── Token storage ─────────────────────────────────────────────

const TOKEN_KEY   = 'em_access_token'
const REFRESH_KEY = 'em_refresh_token'

export const tokenStorage = {
  getAccess:      ()  => localStorage.getItem(TOKEN_KEY),
  getRefresh:     ()  => localStorage.getItem(REFRESH_KEY),
  setTokens: (a: string, r: string) => {
    localStorage.setItem(TOKEN_KEY,   a)
    localStorage.setItem(REFRESH_KEY, r)
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

// ── Request interceptor — attach Bearer token ─────────────────

api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess()
  if (token) config.headers['Authorization'] = `Bearer ${token}`
  return config
})

// ── Response interceptor — refresh on 401 ────────────────────

let isRefreshing = false
let refreshQueue: Array<(token: string) => void> = []

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as typeof error.config & { _retry?: boolean }

    if (error.response?.status === 401 && !original._retry) {
      const refresh = tokenStorage.getRefresh()
      if (!refresh) {
        tokenStorage.clear()
        window.dispatchEvent(new Event('auth:logout'))
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve) => {
          refreshQueue.push((token) => {
            if (original.headers) original.headers['Authorization'] = `Bearer ${token}`
            resolve(api(original))
          })
        })
      }

      original._retry = true
      isRefreshing = true

      try {
        const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken: refresh })
        const { accessToken, refreshToken } = (data as { data: { accessToken: string; refreshToken: string } }).data
        tokenStorage.setTokens(accessToken, refreshToken)
        refreshQueue.forEach((cb) => cb(accessToken))
        refreshQueue = []
        if (original.headers) original.headers['Authorization'] = `Bearer ${accessToken}`
        return api(original)
      } catch {
        tokenStorage.clear()
        window.dispatchEvent(new Event('auth:logout'))
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  },
)

// ── Typed API response helpers ────────────────────────────────

export interface ApiError {
  code:    string
  message: string
  details?: unknown
}

export function getApiError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: ApiError } | undefined
    if (data?.error) return data.error
    return { code: 'NETWORK_ERROR', message: err.message }
  }
  return { code: 'UNKNOWN_ERROR', message: 'An unexpected error occurred.' }
}

export interface PaginationMeta {
  page:            number
  limit:           number
  total:           number
  totalPages:      number
  hasNextPage:     boolean
  hasPreviousPage: boolean
}
