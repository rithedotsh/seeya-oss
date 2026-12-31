import { randomBytes } from 'node:crypto'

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

export function cents(form: FormData, key: string) {
  const n = Number(str(form, key, 20).replace(/[$,\s]/g, ''))
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(Math.round(n * 100), 100_000_000)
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

// US numbers: compare on the last 10 digits so "+1 (555) 123-4567" and "5551234567" match.
export function phoneKey(phone: string) {
  const digits = phone.replace(/\D/g, '')
  return digits.length >= 10 ? digits.slice(-10) : ''
}
