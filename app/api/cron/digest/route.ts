import { timingSafeEqual } from 'node:crypto'
import type { NextRequest } from 'next/server'
import { pool } from '@/lib/db'
import { insightsEnabled } from '@/lib/insights'
import { notifyAdmins } from '@/lib/notify'

// A short summary of the last 24 hours for the admins. Call it once a day with the header
// "Authorization: Bearer $CRON_SECRET" (Vercel Cron sends that for you). Without CRON_SECRET this does nothing.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  const given = request.headers.get('authorization') ?? ''
  const expected = `Bearer ${secret}`
  if (!secret || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected)))
    return new Response('Not found', { status: 404 })
  if (!insightsEnabled()) return Response.json({ ok: true, skipped: 'insights off' })

  const { rows } = await pool.query(`select
      (select count(*)::int from "user" where "createdAt" > (now() at time zone 'UTC') - interval '1 day') as hosts,
      (select count(*)::int from "user") as total,
      (select count(*)::int from events where "createdAt" > now() - interval '1 day') as parties,
      (select count(*)::int from rsvps where "createdAt" > now() - interval '1 day' and "hiddenAt" is null) as replies,
      (select count(distinct "visitor")::int from app_events where "name" = 'page_view' and "createdAt" > now() - interval '1 day') as visitors,
      (select count(*)::int from app_alerts where "createdAt" > now() - interval '1 day') as alerts`)
  const d = rows[0]
  const parts = [
    `${d.visitors} visitors`,
    `${d.hosts} new host${d.hosts === 1 ? '' : 's'} (${d.total} total)`,
    `${d.parties} new part${d.parties === 1 ? 'y' : 'ies'}`,
    `${d.replies} guest repl${d.replies === 1 ? 'y' : 'ies'}`,
  ]
  await notifyAdmins({
    title: '☀️ Seeya yesterday',
    body: `${parts.join(', ')}.${d.alerts ? ` ${d.alerts} thing${d.alerts === 1 ? '' : 's'} to check.` : ' Nothing suspicious.'}`,
    url: '/admin',
    tag: 'daily-digest',
    priority: 'low',
  })
  return Response.json({ ok: true, ...d })
}
