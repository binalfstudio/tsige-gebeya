// =============================================================
// API Client for React Native
// Uses axios. Tokens stored in expo-secure-store (encrypted).
// On 401: auto-refresh, then retry original request.
//
// API URL resolution order:
//   1. EXPO_PUBLIC_API_URL  (env — used for preview/production builds)
//   2. app.json → expo.extra.apiUrl (local development default)
//   3. http://10.0.2.2:4000/api/v1 (Android emulator → host localhost)
// For physical device testing, set EXPO_PUBLIC_API_URL to your
// machine's LAN IP, e.g. EXPO_PUBLIC_API_URL=http://192.168.1.20:4000/api/v1
// =============================================================

import axios, { AxiosError } from 'axios'
import * as SecureStore from 'expo-secure-store'
import Constants from 'expo-constants'

// Static dot notation is required so Babel's inline-env plugin substitutes EXPO_PUBLIC_API_URL in release builds.
const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL
const EXTRA_API_URL = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl

// Dynamic host extraction (dev only): Expo communicates the host IP via hostUri
let dynamicApiUrl: string | undefined
const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest2?.extra?.expoGo?.debuggerHost || (Constants as any).manifest?.debuggerHost
if (__DEV__ && hostUri) {
  const host = hostUri.split(':')[0]
  if (host && !host.startsWith('192.168.56.')) {
    dynamicApiUrl = `http://${host}:4000/api/v1`
  }
}

// Ignore VirtualBox / unusable network adapters
const cleanEnvUrl = (ENV_API_URL && !ENV_API_URL.includes('192.168.56.')) ? ENV_API_URL : undefined

const API_URL = cleanEnvUrl ?? dynamicApiUrl ?? EXTRA_API_URL ?? 'https://tsige-api.onrender.com/api/v1'

export { API_URL }

// ── Session-expiry notification ───────────────────────────────
// The API layer cannot touch the React tree, so it exposes a hook
// that the app wires up (see main.tsx) to drop the cached user and
// return the UI to a logged-out state when a refresh attempt fails.

type SessionExpiredHandler = () => void
let sessionExpiredHandler: SessionExpiredHandler | null = null

export function setSessionExpiredHandler(handler: SessionExpiredHandler | null): void {
  sessionExpiredHandler = handler
}

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 65000,
})

// ── Token storage ─────────────────────────────────────────────

const ACCESS_KEY  = 'em_access_token'
const REFRESH_KEY = 'em_refresh_token'

export const tokenStorage = {
  getAccess:  () => SecureStore.getItemAsync(ACCESS_KEY),
  getRefresh: () => SecureStore.getItemAsync(REFRESH_KEY),
  setTokens:  async (access: string, refresh: string) => {
    await SecureStore.setItemAsync(ACCESS_KEY,  access)
    await SecureStore.setItemAsync(REFRESH_KEY, refresh)
  },
  clear: async () => {
    await SecureStore.deleteItemAsync(ACCESS_KEY)
    await SecureStore.deleteItemAsync(REFRESH_KEY)
  },
}

// ── Request interceptor — attach token ────────────────────────

api.interceptors.request.use(async (config) => {
  const token = await tokenStorage.getAccess()
  if (token) config.headers['Authorization'] = `Bearer ${token}`
  return config
})

// ── Response interceptor — refresh on 401 ────────────────────

let isRefreshing = false
let queue: Array<(token: string) => void> = []

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as typeof error.config & { _retry?: boolean }

    if (error.response?.status === 401 && !original._retry) {
      const refresh = await tokenStorage.getRefresh()
      if (!refresh) {
        await tokenStorage.clear()
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve) => {
          queue.push((token) => {
            if (original.headers) original.headers['Authorization'] = `Bearer ${token}`
            resolve(api(original))
          })
        })
      }

      original._retry = true
      isRefreshing = true

      try {
        const { data } = await axios.post<{ data: { accessToken: string; refreshToken: string } }>(
          `${API_URL}/auth/refresh`,
          { refreshToken: refresh },
        )
        const { accessToken, refreshToken } = data.data
        await tokenStorage.setTokens(accessToken, refreshToken)
        queue.forEach((cb) => cb(accessToken))
        queue = []
        if (original.headers) original.headers['Authorization'] = `Bearer ${accessToken}`
        return api(original)
      } catch {
        await tokenStorage.clear()
        // Refresh failed — the session is over. Notify the app so it can
        // reset to a logged-out state (e.g. return the user to guest view).
        sessionExpiredHandler?.()
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  },
)

// ── Typed error helper ────────────────────────────────────────

export interface ApiError { code: string; message: string }

export function getApiError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    const d = err.response?.data as { error?: ApiError } | undefined
    if (d?.error) return d.error
    return { code: 'NETWORK_ERROR', message: err.message }
  }
  return { code: 'UNKNOWN', message: 'An unexpected error occurred.' }
}
