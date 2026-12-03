export const isDev = import.meta.env.DEV
export const API_BASE = import.meta.env.VITE_API_URL ?? '/api/v1'
export const API_ORIGIN = API_BASE.startsWith('http')
  ? API_BASE.replace(/\/api\/v\d+\/?$/, '')
  : ''
