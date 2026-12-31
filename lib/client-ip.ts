import { createHash } from 'node:crypto'

// The visitor's IP address, used for rate limits and failed-password counts.
// On Vercel, x-vercel-forwarded-for is set by the platform and can't be forged by the client.
// Self-hosted, a reverse proxy (Caddy, nginx, Traefik) appends the real client IP to
// x-forwarded-for, so the right-most address that isn't a private proxy hop is the one to
// trust: anything to its left could have been typed by the client.

/** Private, loopback and link-local ranges: reverse proxies and Docker networks live here. */
export const PRIVATE_RANGES = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '127.0.0.0/8', '169.254.0.0/16', '::1/128', 'fc00::/7', 'fe80::/10']

function isPrivate(ip: string) {
  const v4 = ip.replace(/^::ffff:/i, '')
  const m = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(v4)
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])]
    return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254)
  }
  const lower = ip.toLowerCase()
  return lower === '::1' || /^f[cd]/.test(lower) || /^fe[89ab]/.test(lower)
}

export function clientIp(h: Headers) {
  const first = (v: string | null) => v?.split(',')[0]?.trim() || ''
  if (process.env.VERCEL) return first(h.get('x-vercel-forwarded-for')) || first(h.get('x-forwarded-for')) || 'unknown'
  const hops = (h.get('x-forwarded-for') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  const real = [...hops].reverse().find((ip) => !isPrivate(ip)) ?? hops[0]
  return real || first(h.get('x-real-ip')) || 'unknown'
}

/** A short one-way key for an IP, so raw addresses are never stored. */
export function ipKey(h: Headers) {
  return createHash('sha256')
    .update(`${process.env.BETTER_AUTH_SECRET ?? ''}:${clientIp(h)}`)
    .digest('base64url')
    .slice(0, 22)
}
