import { clsx, type ClassValue } from 'clsx'
import { API_ORIGIN } from '@/app/env'

/** Resolve relative `/uploads/...` paths against the API origin when deployed cross-domain. */
export function resolveMediaUrl(url?: string | null): string {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url
  }
  if (url.startsWith('/uploads/') && API_ORIGIN) {
    return `${API_ORIGIN}${url}`
  }
  return url
}

/** Merge Tailwind class names safely */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

/** Format ETB price */
export function formatPrice(amount: number | string, currency = 'ETB'): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  if (isNaN(num)) return '—'
  return `${num.toLocaleString('en-ET')} ${currency}`
}

/** Relative time (e.g. "2 days ago") */
export function timeAgo(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const diff = Date.now() - d.getTime()
  const mins  = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days  = Math.floor(diff / 86_400_000)
  const weeks = Math.floor(days / 7)
  const months = Math.floor(days / 30)

  if (mins  < 1)  return 'just now'
  if (mins  < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days  < 7)  return `${days}d ago`
  if (weeks < 4)  return `${weeks}w ago`
  if (months < 12) return `${months}mo ago`
  return d.toLocaleDateString('en-ET', { year: 'numeric', month: 'short' })
}

/** Format date for display */
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-ET', { year: 'numeric', month: 'long', day: 'numeric' })
}

/** Truncate text to n words */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trimEnd() + '…'
}

/** Build URL query string from object, skipping undefined/empty values */
export function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const q = new URLSearchParams()
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== '' && val !== false) {
      q.set(key, String(val))
    }
  }
  const str = q.toString()
  return str ? `?${str}` : ''
}

/** Get primary image URL or placeholder */
export function getPrimaryImage(images?: Array<{ url: string; thumbnailUrl?: string | null }>): string {
  if (images && images.length > 0 && images[0]) {
    return resolveMediaUrl(images[0].thumbnailUrl ?? images[0].url)
  }
  return '/placeholder-listing.svg'
}

/** Condition label map */
export const conditionLabels: Record<string, string> = {
  NEW:       'New',
  LIKE_NEW:  'Like New',
  GOOD:      'Good',
  FAIR:      'Fair',
  FOR_PARTS: 'For Parts',
}

export const conditionColors: Record<string, string> = {
  NEW:       'badge-green',
  LIKE_NEW:  'badge-blue',
  GOOD:      'badge-brand',
  FAIR:      'badge-yellow',
  FOR_PARTS: 'badge-red',
}
