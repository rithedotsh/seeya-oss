import { createHash } from 'node:crypto'

// The visitor's IP address. On Vercel, x-vercel-forwarded-for is set by the platform and
// can't be forged by the client. Elsewhere x-forwarded-for is only trusted when the
// install says it sits behind a proxy that overwrites it (TRUST_PROXY=1).
export function clientIp(h: Headers) {
  const first = (v: string | null) => v?.split(',')[0]?.trim() || ''
  if (process.env.VERCEL) return first(h.get('x-vercel-forwarded-for')) || first(h.get('x-forwarded-for')) || 'unknown'
  if (process.env.TRUST_PROXY === '1') return first(h.get('x-forwarded-for')) || first(h.get('x-real-ip')) || 'unknown'
  return first(h.get('x-real-ip')) || 'unknown'
}

/** A short one-way key for an IP, so raw addresses are never stored. */
export function ipKey(h: Headers) {
  return createHash('sha256')
    .update(`${process.env.BETTER_AUTH_SECRET ?? ''}:${clientIp(h)}`)
    .digest('base64url')
    .slice(0, 22)
}
