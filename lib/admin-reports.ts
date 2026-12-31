// The daily security check and weekly usage report emails (and their push), run by the
// cron routes in app/api/cron and by the "send test emails" button on /admin.
import { emailAdmins } from '@/lib/admin-email'
import { loadGuestHosts } from '@/lib/admin-stats'
import { pool } from '@/lib/db'
import { notifyAdmins } from '@/lib/notify'

const n = (v: unknown) => new Intl.NumberFormat('en-US').format(Number(v) || 0)

function change(now: number, before: number) {
  if (!before) return now ? 'new' : '–'
  const pct = Math.round(((now - before) / before) * 100)
  return `${pct >= 0 ? '+' : ''}${pct}%`
}

/** Last 24 hours. With samples, also sends a test "new host" and "new party" email. */
export async function sendDailyReport(samples_ = false) {
  const { rows } = await pool.query(`select
      (select count(*)::int from "user" where "createdAt" > (now() at time zone 'UTC') - interval '1 day') as hosts,
      (select count(*)::int from "user") as total,
      (select count(*)::int from events where "createdAt" > now() - interval '1 day') as parties,
      (select count(*)::int from rsvps where "createdAt" > now() - interval '1 day' and "hiddenAt" is null) as replies,
      (select count(distinct "visitor")::int from app_events where "name" = 'page_view' and "createdAt" > now() - interval '1 day') as visitors,
      (select count(*)::int from app_events where "name" = 'sign_in_failed' and "createdAt" > now() - interval '1 day') as "badPasswords",
      (select count(distinct "ipKey")::int from app_events where "name" = 'sign_in_failed' and "createdAt" > now() - interval '1 day') as "badPasswordNets",
      (select count(*)::int from app_events where "name" = 'sign_in' and "createdAt" > now() - interval '1 day') as "signIns",
      (select count(*)::int from app_events where "name" = 'honeypot' and "createdAt" > now() - interval '1 day') as bots,
      (select count(*)::int from app_events where "name" = 'signup' and "props"->>'disposable' = 'true' and "createdAt" > now() - interval '1 day') as throwaway,
      (select count(*)::int from app_events where "name" = 'rate_limited' and "createdAt" > now() - interval '1 day') as blocked`)
  const d = rows[0]
  const { rows: limits } = await pool.query(
    `select coalesce("props"->>'limit', 'other') as k, count(*)::int as n from app_events
     where "name" = 'rate_limited' and "createdAt" > now() - interval '1 day' group by 1 order by 2 desc limit 6`,
  )
  const { rows: alerts } = await pool.query(
    `select "message", "createdAt" from app_alerts where "createdAt" > now() - interval '1 day' order by "createdAt" desc limit 15`,
  )

  const worry = alerts.length > 0 || d.badPasswords >= 20 || d.blocked >= 20
  const parts = [
    `${d.visitors} visitors`,
    `${d.hosts} new host${d.hosts === 1 ? '' : 's'} (${d.total} total)`,
    `${d.parties} new part${d.parties === 1 ? 'y' : 'ies'}`,
    `${d.replies} guest repl${d.replies === 1 ? 'y' : 'ies'}`,
  ]
  await Promise.all([
    notifyAdmins({
      title: '☀️ Seeya yesterday',
      body: `${parts.join(', ')}.${alerts.length ? ` ${alerts.length} thing${alerts.length === 1 ? '' : 's'} to check.` : ' Nothing suspicious.'}`,
      url: '/admin',
      tag: 'daily-digest',
      priority: 'low',
    }),
    emailAdmins({
      subject: worry ? `Seeya daily check: ${alerts.length} thing${alerts.length === 1 ? '' : 's'} to look at` : 'Seeya daily check: all quiet',
      intro: worry
        ? 'Some things in the last 24 hours are worth a look.'
        : 'Nothing suspicious in the last 24 hours.',
      sections: [
        {
          heading: 'Security, last 24 hours',
          rows: [
            ['Warnings sent', n(alerts.length)],
            ['Wrong passwords', `${n(d.badPasswords)} from ${n(d.badPasswordNets)} network${d.badPasswordNets === 1 ? '' : 's'}`],
            ['Successful sign-ins', n(d.signIns)],
            ['Requests blocked by rate limits', n(d.blocked)],
            ['Bots caught by the reply form', n(d.bots)],
            ['Sign-ups with throwaway emails', n(d.throwaway)],
          ],
        },
        ...(limits.length
          ? [{ heading: 'Rate limits hit', rows: limits.map((l) => [l.k, n(l.n)] as [string, string]) }]
          : []),
        ...(alerts.length
          ? [
              {
                heading: 'Warnings',
                rows: alerts.map(
                  (a) =>
                    [
                      new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: process.env.SEEYA_ADMIN_TZ || 'UTC' }).format(a.createdAt),
                      a.message,
                    ] as [string, string],
                ),
              },
            ]
          : []),
        {
          heading: 'Usage, last 24 hours',
          rows: [
            ['Visitors', n(d.visitors)],
            ['New hosts', `${n(d.hosts)} (${n(d.total)} total)`],
            ['New parties', n(d.parties)],
            ['Guest replies', n(d.replies)],
          ],
          note: 'Server errors are in your server logs; this email covers what the app itself sees.',
        },
      ],
      link: '/admin#alerts',
    }),
  ])

  let samples = 0
  if (samples_) {
    samples += await emailAdmins({
      subject: '[Test] New Seeya host: Sample Host',
      intro: 'This is a test of the email you get for every new account.',
      sections: [{ heading: 'New account', rows: [['Name', 'Sample Host'], ['Email', 'sample@example.com'], ['From', 'from US on mobile'], ['Throwaway email', 'no']] }],
      link: '/admin',
    })
    samples += await emailAdmins({
      subject: '[Test] New party: Sample birthday',
      intro: 'This is a test of the email you get for every new party.',
      sections: [{ heading: 'New party', rows: [['Title', 'Sample birthday'], ['Kind', 'birthday'], ['When', 'Jan 10, 2027, 2:00 PM'], ['Host', 'Sample Host (sample@example.com)'], ["Host's parties so far", '1']] }],
      link: '/admin',
    })
  }
  return { alerts: alerts.length, samples }
}

/** Last 7 days against the 7 before. */
export async function sendWeeklyReport() {
  // w = 0 is the last 7 days, w = 1 the 7 days before.
  const week = (w: number, col = '"createdAt"', utc = false) => {
    const now = utc ? `(now() at time zone 'UTC')` : 'now()'
    return `${col} > ${now} - interval '${7 * (w + 1)} days' and ${col} <= ${now} - interval '${7 * w} days'`
  }
  const totals = async (w: number) => {
    const { rows } = await pool.query(`select
      (select count(distinct "visitor")::int from app_events where "name" = 'page_view' and ${week(w)}) as visitors,
      (select count(*)::int from app_events where "name" = 'page_view' and ${week(w)}) as views,
      (select count(*)::int from "user" where ${week(w, '"createdAt"', true)}) as hosts,
      (select count(*)::int from events where ${week(w)}) as parties,
      (select count(*)::int from rsvps where "hiddenAt" is null and ${week(w)}) as replies,
      (select count(*)::int from app_events where "name" in ('album_upload', 'baby_upload') and ${week(w)}) as uploads,
      (select count(distinct "userId")::int from app_events where "name" = 'sign_in' and ${week(w)}) as active`)
    return rows[0] as Record<string, number>
  }
  const [cur, prev, gh] = await Promise.all([totals(0), totals(1), loadGuestHosts()])
  const top = async (sql: string) => (await pool.query(sql)).rows as { k: string; n: number }[]
  const since = `"createdAt" > now() - interval '7 days'`
  const [pages, refs, countries, clicks, all] = await Promise.all([
    top(`select "path" as k, count(distinct "visitor")::int as n from app_events where "name" = 'page_view' and "path" is not null and ${since} group by 1 order by 2 desc limit 6`),
    top(`select "referrer" as k, count(distinct "visitor")::int as n from app_events where "name" = 'page_view' and "referrer" is not null and ${since} group by 1 order by 2 desc limit 6`),
    top(`select coalesce("country", 'unknown') as k, count(distinct "visitor")::int as n from app_events where "name" = 'page_view' and ${since} group by 1 order by 2 desc limit 6`),
    top(`select "props"->>'target' as k, count(*)::int as n from app_events where "name" = 'click' and ${since} group by 1 order by 2 desc limit 6`),
    pool.query(`select (select count(*)::int from "user") as hosts, (select count(*)::int from events) as parties, (select count(*)::int from rsvps where "hiddenAt" is null) as replies`),
  ])
  const t = all.rows[0]
  const row = (label: string, key: string): [string, string] => [label, `${n(cur[key])}  (${change(cur[key], prev[key])})`]
  const list = (heading: string, items: { k: string; n: number }[], unit: string) =>
    items.length ? [{ heading, rows: items.map((i) => [i.k, `${n(i.n)} ${unit}`] as [string, string]) }] : []

  const sent = await emailAdmins({
    subject: `Seeya this week: ${n(cur.visitors)} visitors, ${n(cur.hosts)} new host${cur.hosts === 1 ? '' : 's'}, ${n(cur.parties)} part${cur.parties === 1 ? 'y' : 'ies'}`,
    intro: 'Here is how Seeya did over the last 7 days, compared with the week before.',
    sections: [
      {
        heading: 'Last 7 days',
        rows: [
          row('Visitors (counted once a day)', 'visitors'),
          row('Page views', 'views'),
          row('New hosts', 'hosts'),
          row('Hosts who signed in', 'active'),
          row('New parties', 'parties'),
          row('Guest replies', 'replies'),
          row('Photos and videos uploaded', 'uploads'),
        ],
      },
      { heading: 'All time', rows: [['Hosts', n(t.hosts)], ['Parties', n(t.parties)], ['Guest replies', n(t.replies)]] },
      {
        heading: 'Guests who became hosts, last 30 days',
        rows: [
          ['Guest replies', n(gh.guests)],
          ['Signed up from a party', n(gh.signups)],
          ['Made a party', n(gh.hosted)],
          ['New hosts per 100 guest replies', gh.per100 === null ? '–' : String(gh.per100)],
        ],
      },
      ...list('Top pages', pages, 'visitors'),
      ...list('Where visitors came from', refs, 'visitors'),
      ...list('Countries', countries, 'visitors'),
      ...list('Most clicked', clicks, 'clicks'),
    ],
    link: '/admin',
  })
  return { sent }
}
