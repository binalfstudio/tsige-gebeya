import i18n from '@/localization'

/** BCP-47 locale matching the active app language. */
export function currentLocale(): string {
  return i18n.language === 'am' ? 'am-ET' : 'en-ET'
}

/** Format ETB (or any currency) using the active locale's number format. */
export function formatPrice(amount: number | string, currency = 'ETB'): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  if (Number.isNaN(num)) return '—'
  try {
    const formatted = new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 2 }).format(num)
    return `${formatted} ${currency}`
  } catch {
    return `${num.toLocaleString()} ${currency}`
  }
}

/** Display-format an Ethiopian phone number, e.g. +251 912 345 678. */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return ''
  const digits = /^\+251(\d{9})$/.exec(phone)?.[1]
  if (!digits) return phone
  return `+251 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
}

/** Format a date using the active locale. */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  if (!d || isNaN(d.getTime())) return ''
  try {
    return new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium' }).format(d)
  } catch {
    return d.toLocaleDateString()
  }
}

/** Human-readable relative time in the active locale. */
export function timeAgo(date: string | Date | null | undefined): string {
  if (!date) return ''
  const d = typeof date === 'string' ? new Date(date) : date
  if (!d || isNaN(d.getTime())) return ''
  const diffMs = d.getTime() - Date.now()
  const abs = Math.abs(diffMs)

  try {
    const rtf = new Intl.RelativeTimeFormat(currentLocale(), { numeric: 'auto' })
    if (abs < 60_000) return rtf.format(Math.round(diffMs / 1000), 'second')
    if (abs < 3_600_000) return rtf.format(Math.round(diffMs / 60_000), 'minute')
    if (abs < 86_400_000) return rtf.format(Math.round(diffMs / 3_600_000), 'hour')
    if (abs < 604_800_000) return rtf.format(Math.round(diffMs / 86_400_000), 'day')
  } catch {
    // Intl.RelativeTimeFormat unavailable on this runtime — use the fallback below.
  }

  const past = Date.now() - d.getTime()
  const mins = Math.floor(past / 60_000)
  const hours = Math.floor(past / 3_600_000)
  const days = Math.floor(past / 86_400_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return formatDate(d)
}

/**
 * Pick the Amharic name when the app is in Amharic and the record has one.
 * Category/location names come from the backend un-translated — we never
 * machine-translate, we only choose between the two stored values.
 */
export function localizedName(item: { name: string; nameAm?: string | null }): string {
  return i18n.language === 'am' && item.nameAm ? item.nameAm : item.name
}

/** Primary image URI for a listing, or null when it has no images.
 * Callers render their own placeholder when null — we never invent
 * an external placeholder URL.
 */
export function getPrimaryImage(
  images?: Array<{ url: string; thumbnailUrl?: string | null }>,
): string | null {
  const first = images?.[0]
  if (!first) return null
  return first.thumbnailUrl ?? first.url
}
