// Usage insights for the hosted service at seeya.events.
//
// Off unless SEEYA_INSIGHTS=1, so self-hosted installs record nothing. When on, it keeps a
// small, privacy-respecting log of what happens on the site: page views by route (never the
// secret tokens in invite or album links), sign-ups, parties created, replies and uploads.
// No cookies, no third parties, no raw IP addresses:
// - "ipKey" is a keyed hash of the IP, used only to spot abuse, and is wiped after 30 days.
// - "visitor" is a hash that changes every day, good for counting unique visitors and nothing else.
import { createHash, createHmac } from 'node:crypto'
import { pool } from '@/lib/db'
import { publicPaths } from '@/lib/public-pages'

export const insightsEnabled = () => process.env.SEEYA_INSIGHTS === '1'

type HeaderSource = Headers | { get(name: string): string | null }

export type TrackInput = {
  headers?: HeaderSource | null
  userId?: string | null
  eventId?: string | null
  path?: string | null
  referrer?: string | null
  props?: Record<string, string | number | boolean | null>
  /** Used when there are no request headers, e.g. Better Auth's session row. */
  ip?: string | null
  userAgent?: string | null
}

export type RequestInfo = {
  ipKey: string | null
  visitor: string | null
  country: string | null
  device: string
}

const secret = () => process.env.BETTER_AUTH_SECRET || 'seeya-insights'

function clientIp(h: HeaderSource | null | undefined) {
  if (!h) return null
  return (
    h.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
    h.get('x-real-ip')?.trim() ||
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    null
  )
}

export function ipKeyOf(ip: string | null) {
  if (!ip) return null
  return createHmac('sha256', secret()).update(`ip:${ip}`).digest('base64url').slice(0, 22)
}

export function deviceOf(ua: string | null | undefined) {
  if (!ua) return 'unknown'
  if (/bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|curl|wget|python|headless|lighthouse/i.test(ua))
    return 'bot'
  if (/ipad|tablet/i.test(ua)) return 'tablet'
  if (/mobi|iphone|android/i.test(ua)) return 'mobile'
  return 'desktop'
}

export function requestInfo(input: Pick<TrackInput, 'headers' | 'ip' | 'userAgent'>): RequestInfo {
  const h = input.headers
  const ip = clientIp(h) ?? input.ip ?? null
  const ua = h?.get('user-agent') ?? input.userAgent ?? null
  const day = new Date().toISOString().slice(0, 10)
  const country = h?.get('x-vercel-ip-country')?.slice(0, 2).toUpperCase() || null
  return {
    ipKey: ipKeyOf(ip),
    visitor: ip ? createHash('sha256').update(`${secret()}|${day}|${ip}|${ua ?? ''}`).digest('base64url').slice(0, 16) : null,
    country,
    device: deviceOf(ua),
  }
}

/**
 * Route patterns only. Invite, album, game and reply links carry secret tokens, so those
 * parts are replaced before anything is stored.
 */
export function routeOf(raw: string | null | undefined) {
  if (!raw) return null
  let p = raw
  try {
    p = new URL(raw, 'http://x').pathname
  } catch {
    return null
  }
  p = p.replace(/\/+$/, '') || '/'
  const rules: [RegExp, string][] = [
    [/^\/i\/[^/]+(\/.*)?$/, '/i/:invite'],
    [/^\/a\/[^/]+(\/.*)?$/, '/a/:album'],
    [/^\/b\/[^/]+(\/.*)?$/, '/b/:game'],
    [/^\/g\/[^/]+(\/.*)?$/, '/g/:guest'],
    [/^\/r\/[^/]+(\/.*)?$/, '/r/:reply'],
    [/^\/tv\/[^/]+\/(guess|slideshow|print)(\/.*)?$/, '/tv/:id/$1'],
    [/^\/tv\/[^/]+$/, '/tv/:id'],
    [/^\/games\/tv\/[^/]+$/, '/games/tv/:code'],
    [/^\/play\/[^/]+$/, '/play/:code'],
    [/^\/events\/[^/]+(\/.*)?$/, '/events/:id'],
  ]
  for (const [re, to] of rules) if (re.test(p)) return p.replace(re, to)
  return ['/sign-in', '/events', '/admin'].includes(p) || publicPaths().includes(p) ? p : '/other'
}

/** Just the site that sent the visitor, e.g. "l.instagram.com". Our own site is dropped. */
export function referrerHost(raw: string | null | undefined, ownHost?: string | null) {
  if (!raw) return null
  try {
    const host = new URL(raw).hostname.replace(/^www\./, '').toLowerCase()
    if (!host || (ownHost && host === ownHost.replace(/^www\./, '').split(':')[0].toLowerCase())) return null
    return host.slice(0, 100)
  } catch {
    return null
  }
}

function cleanProps(props: TrackInput['props']) {
  const out: Record<string, string | number | boolean | null> = {}
  if (!props) return out
  for (const [k, v] of Object.entries(props).slice(0, 12)) {
    const key = k.slice(0, 40)
    out[key] = typeof v === 'string' ? v.slice(0, 120) : v
  }
  return out
}

let lastCleanup = 0

/** Records one event. Never throws: insights must not break the page that called it. */
export async function track(name: string, input: TrackInput = {}) {
  if (!insightsEnabled()) return null
  try {
    const info = requestInfo(input)
    const ownHost = input.headers?.get('host') ?? null
    await pool.query(
      `insert into app_events ("name", "userId", "eventId", "visitor", "ipKey", "country", "device", "path", "referrer", "props")
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        name.slice(0, 40),
        input.userId ?? null,
        input.eventId && /^[0-9a-f-]{36}$/i.test(input.eventId) ? input.eventId : null,
        info.visitor,
        info.ipKey,
        info.country,
        info.device,
        routeOf(input.path),
        referrerHost(input.referrer, ownHost),
        JSON.stringify(cleanProps(input.props)),
      ],
    )
    // Retention, at most once an hour per server: forget IP hashes after 30 days, rows after 180.
    if (Date.now() - lastCleanup > 3_600_000) {
      lastCleanup = Date.now()
      await pool.query(`update app_events set "ipKey" = null where "ipKey" is not null and "createdAt" < now() - interval '30 days'`)
      await pool.query(`delete from app_events where "createdAt" < now() - interval '180 days'`)
      await pool.query(`delete from app_alerts where "createdAt" < now() - interval '180 days'`)
    }
    return info
  } catch (error) {
    console.error('insights: could not record', name, (error as Error).message)
    return null
  }
}

/** How many times `name` happened for this key (ipKey, userId) in the last `minutes`. */
export async function recentCount(name: string, column: 'ipKey' | 'userId', value: string, minutes: number) {
  const { rows } = await pool.query(
    `select count(*)::int as n from app_events where "name" = $1 and "${column}" = $2 and "createdAt" > now() - make_interval(mins => $3)`,
    [name, value, minutes],
  )
  return (rows[0]?.n as number) ?? 0
}
