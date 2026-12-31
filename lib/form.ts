import { randomBytes } from 'node:crypto'
import { unitsPer } from '@/lib/currencies'

export function makeToken(bytes = 12) {
  return randomBytes(bytes).toString('base64url')
}

export function str(form: FormData, key: string, max = 500) {
  const v = form.get(key)
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

export function int(form: FormData, key: string, min: number, max: number, fallback = 0) {
  const n = Number(str(form, key, 20))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

// The budget columns are 32-bit whole numbers.
export const MAX_AMOUNT = 2_000_000_000

/** An amount typed by the host, in the units it's saved in (cents, or whole yen). */
export function amount(form: FormData, key: string, currency: string) {
  let raw = str(form, key, 30).replace(/[^\d.,-]/g, '')
  // "1.234,50" and "12,50" are how much of the world writes 1234.50 and 12.50.
  if (/,\d{1,2}$/.test(raw)) raw = raw.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3}){2,}$/.test(raw)) raw = raw.replace(/\./g, '')
  const n = Number(raw.replace(/,/g, ''))
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(Math.round(n * unitsPer(currency)), MAX_AMOUNT)
}

export const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/

export const UUID = /^[0-9a-f-]{36}$/i

export function rsvpCookieName(eventId: string) {
  return `rsvp_${eventId.replace(/-/g, '')}`
}

// Browsers drop Secure cookies on plain http (e.g. testing on a phone via your computer's IP),
// so only mark it Secure when the page itself is https.
export function rsvpCookieOptions(origin: string) {
  const https = origin.startsWith('https:')
  return {
    httpOnly: true,
    secure: https,
    sameSite: https && process.env.NODE_ENV === 'development' ? ('none' as const) : ('lax' as const),
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  }
}
