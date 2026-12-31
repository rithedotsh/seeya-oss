// Numbers for the admin dashboard at /admin. Sign-ups, parties and replies come from the
// app's own tables, so they cover all time. Visits and clicks come from app_events, which
// only fills up once SEEYA_INSIGHTS=1.
import { pool } from '@/lib/db'
import { CHANNELS, channelOf, isChannel, type Channel } from '@/lib/channels'
import { PARTY_SOURCES, partySource, type PartySource } from '@/lib/new-party'

export const ADMIN_TZ = process.env.SEEYA_ADMIN_TZ || 'UTC'

type Day = { day: string; n: number }

async function q<T>(sql: string, params: unknown[] = []) {
  const { rows } = await pool.query(sql, params)
  return rows as T[]
}

function fillDays(rows: Day[], days: number) {
  const byDay = new Map(rows.map((r) => [r.day, Number(r.n)]))
  const out: Day[] = []
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: ADMIN_TZ })
  for (let i = days - 1; i >= 0; i--) {
    const day = fmt.format(new Date(Date.now() - i * 86_400_000))
    out.push({ day, n: byDay.get(day) ?? 0 })
  }
  return out
}

// For timestamptz columns.
const perDay = (table: string, column: string, extra = '') =>
  `select to_char("${column}" at time zone $1, 'YYYY-MM-DD') as day, count(*)::int as n
   from ${table} where "${column}" > now() - interval '31 days' ${extra} group by 1`

export type GuestHosts = {
  /** Guest replies in the last 30 days, demo party left out. */
  guests: number
  sources: { from: PartySource; signups: number; hosted: number }[]
  signups: number
  hosted: number
  /** Guests who went on to make a party, per 100 guest replies. Null until there are replies. */
  per100: number | null
}

/** New hosts from the last 30 days who were a guest first, against the replies in that time. */
export async function loadGuestHosts(): Promise<GuestHosts> {
  const [[{ guests }], rows] = await Promise.all([
    q<{ guests: number }>(
      `select count(*)::int as guests from rsvps
       where "hiddenAt" is null and "userId" <> 'seeya-demo-host' and "createdAt" > now() - interval '30 days'`,
    ),
    q<{ from: string; signups: number; hosted: number }>(
      `select a."props"->>'from' as "from", count(distinct a."userId")::int as signups,
         (count(distinct a."userId") filter (where exists (select 1 from events e where e."userId" = a."userId")))::int as hosted
       from app_events a join "user" u on u."id" = a."userId"
       where a."name" = 'signup' and a."props"->>'from' is not null and a."createdAt" > now() - interval '30 days'
       group by 1 order by 2 desc`,
    ),
  ])
  const sources = rows.flatMap((r) => {
    const from = partySource(r.from)
    return from && PARTY_SOURCES[from].guest ? [{ ...r, from }] : []
  })
  const signups = sources.reduce((n, s) => n + s.signups, 0)
  const hosted = sources.reduce((n, s) => n + s.hosted, 0)
  return { guests, sources, signups, hosted, per100: guests ? Math.round((hosted / guests) * 1000) / 10 : null }
}

export type FoundRow = { channel: Channel; visitors: number; signups: number; pages: { path: string; visitors: number }[] }

/** Visitors and new hosts that search engines and AI assistants sent in the last 30 days. */
export async function loadFound(): Promise<FoundRow[]> {
  const [visits, signups] = await Promise.all([
    q<{ referrer: string; path: string; visitors: number }>(
      `select "referrer", coalesce("path", '/other') as path, count(distinct "visitor")::int as visitors
       from app_events where "name" = 'page_view' and "referrer" is not null and "createdAt" > now() - interval '30 days'
       group by 1, 2`,
    ),
    q<{ found: string; n: number }>(
      `select "props"->>'found' as found, count(*)::int as n from app_events
       where "name" = 'signup' and "props"->>'found' is not null and "createdAt" > now() - interval '30 days' group by 1`,
    ),
  ])
  const rows = new Map<Channel, FoundRow>()
  const row = (channel: Channel) => {
    if (!rows.has(channel)) rows.set(channel, { channel, visitors: 0, signups: 0, pages: [] })
    return rows.get(channel)!
  }
  for (const v of visits) {
    const channel = channelOf(v.referrer)
    if (!channel) continue
    const r = row(channel)
    r.visitors += v.visitors
    const page = r.pages.find((p) => p.path === v.path)
    if (page) page.visitors += v.visitors
    else r.pages.push({ path: v.path, visitors: v.visitors })
  }
  for (const s of signups) if (isChannel(s.found)) row(s.found).signups += s.n
  for (const r of rows.values()) r.pages.sort((a, b) => b.visitors - a.visitors)
  return [...rows.values()].sort((a, b) => Number(CHANNELS[b.channel].ai) - Number(CHANNELS[a.channel].ai) || b.visitors - a.visitors)
}

export async function loadAdminStats() {
  const tz = [ADMIN_TZ]
  const [
    totals,
    signupDays,
    partyDays,
    replyDays,
    visitorDays,
    recentHosts,
    routes,
    referrers,
    countries,
    devices,
    clicks,
    alerts,
    activity,
    funnel,
    guestHosts,
    found,
  ] = await Promise.all([
    q<{ hosts: number; hosts7: number; hosts1: number; parties: number; parties7: number; replies: number; replies7: number; uploads: number; active7: number }>(
      `select
         (select count(*)::int from "user" where id <> 'seeya-demo-host') as hosts,
         (select count(*)::int from "user" where "createdAt" > now() - interval '7 days') as hosts7,
         (select count(*)::int from "user" where "createdAt" > now() - interval '1 day') as hosts1,
         (select count(*)::int from events where "userId" <> 'seeya-demo-host') as parties,
         (select count(*)::int from events where "userId" <> 'seeya-demo-host' and "createdAt" > now() - interval '7 days') as parties7,
         (select count(*)::int from rsvps where "hiddenAt" is null and "userId" <> 'seeya-demo-host') as replies,
         (select count(*)::int from rsvps where "hiddenAt" is null and "userId" <> 'seeya-demo-host' and "createdAt" > now() - interval '7 days') as replies7,
         (select coalesce((select count(*)::int from album_items where status = 'live'), 0)) as uploads,
         (select count(distinct "userId")::int from session where "updatedAt" > now() - interval '7 days') as active7`,
    ),
    // "user" and session use timestamp without time zone (UTC).
    q<Day>(
      `select to_char(("createdAt" at time zone 'UTC') at time zone $1, 'YYYY-MM-DD') as day, count(*)::int as n
       from "user" where "createdAt" > (now() at time zone 'UTC') - interval '31 days' group by 1`,
      tz,
    ),
    q<Day>(perDay('events', 'createdAt', `and "userId" <> 'seeya-demo-host'`), tz),
    q<Day>(perDay('rsvps', 'createdAt', `and "hiddenAt" is null and "userId" <> 'seeya-demo-host'`), tz),
    q<Day>(
      `select to_char("createdAt" at time zone $1, 'YYYY-MM-DD') as day, count(distinct "visitor")::int as n
       from app_events where "name" = 'page_view' and "createdAt" > now() - interval '31 days' group by 1`,
      tz,
    ),
    q<{
      id: string
      name: string
      email: string
      createdAt: Date
      parties: number
      replies: number
      lastSeen: Date | null
      country: string | null
      device: string | null
      source: string | null
    }>(
      `select u."id", u."name", u."email", u."createdAt",
         (select count(*)::int from events e where e."userId" = u."id") as parties,
         (select count(*)::int from rsvps r where r."userId" = u."id" and r."hiddenAt" is null) as replies,
         (select max(s."updatedAt") from session s where s."userId" = u."id") as "lastSeen",
         su."country", su."device", su."source"
       from "user" u
       left join lateral (
         select a."country", a."device", a."props"->>'from' as "source" from app_events a where a."name" = 'signup' and a."userId" = u."id" limit 1
       ) su on true
       order by u."createdAt" desc limit 50`,
    ),
    q<{ path: string; views: number; visitors: number }>(
      `select "path", count(*)::int as views, count(distinct "visitor")::int as visitors
       from app_events where "name" = 'page_view' and "createdAt" > now() - interval '7 days' and "path" is not null
       group by 1 order by 2 desc limit 12`,
    ),
    q<{ referrer: string; visitors: number }>(
      `select "referrer", count(distinct "visitor")::int as visitors
       from app_events where "name" = 'page_view' and "referrer" is not null and "createdAt" > now() - interval '7 days'
       group by 1 order by 2 desc limit 10`,
    ),
    q<{ country: string; visitors: number }>(
      `select coalesce("country", 'unknown') as country, count(distinct "visitor")::int as visitors
       from app_events where "name" = 'page_view' and "createdAt" > now() - interval '7 days'
       group by 1 order by 2 desc limit 10`,
    ),
    q<{ device: string; visitors: number }>(
      `select coalesce("device", 'unknown') as device, count(distinct "visitor")::int as visitors
       from app_events where "name" = 'page_view' and "createdAt" > now() - interval '7 days'
       group by 1 order by 2 desc`,
    ),
    q<{ target: string; clicks: number }>(
      `select "props"->>'target' as target, count(*)::int as clicks
       from app_events where "name" = 'click' and "createdAt" > now() - interval '7 days'
       group by 1 order by 2 desc limit 15`,
    ),
    q<{ id: number; kind: string; message: string; createdAt: Date }>(
      `select "id", "kind", "message", "createdAt" from app_alerts order by "createdAt" desc limit 20`,
    ),
    q<{ name: string; createdAt: Date; email: string | null; country: string | null; device: string | null; path: string | null; props: Record<string, unknown> }>(
      `select a."name", a."createdAt", u."email", a."country", a."device", a."path", a."props"
       from app_events a left join "user" u on u."id" = a."userId"
       where a."name" not in ('page_view', 'click') order by a."createdAt" desc limit 40`,
    ),
    q<{ visitors: number; signupViews: number; signups: number; madeParty: number; gotReply: number }>(
      `with new_hosts as (select "id" from "user" where "createdAt" > (now() at time zone 'UTC') - interval '30 days')
       select
         (select count(distinct "visitor")::int from app_events where "name" = 'page_view' and "createdAt" > now() - interval '30 days') as visitors,
         (select count(distinct "visitor")::int from app_events where "name" = 'page_view' and "path" = '/sign-up' and "createdAt" > now() - interval '30 days') as "signupViews",
         (select count(*)::int from new_hosts) as signups,
         (select count(distinct e."userId")::int from events e join new_hosts h on h."id" = e."userId") as "madeParty",
         (select count(distinct r."userId")::int from rsvps r join new_hosts h on h."id" = r."userId" where r."hiddenAt" is null) as "gotReply"`,
    ),
    loadGuestHosts(),
    loadFound(),
  ])

  return {
    totals: totals[0],
    signups: fillDays(signupDays, 30),
    parties: fillDays(partyDays, 30),
    replies: fillDays(replyDays, 30),
    visitors: fillDays(visitorDays, 30),
    recentHosts,
    routes,
    referrers,
    countries,
    devices,
    clicks,
    alerts,
    activity,
    funnel: funnel[0],
    guestHosts,
    found,
  }
}

export type AdminStats = Awaited<ReturnType<typeof loadAdminStats>>
