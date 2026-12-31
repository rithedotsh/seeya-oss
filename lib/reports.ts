import { inArray } from 'drizzle-orm'
import { db, pool } from '@/lib/db'
import { user } from '@/lib/db/schema'
import { sendPushToUser } from '@/lib/push'

export const REPORT_REASONS = {
  scam: 'Scam, phishing or fake payment link',
  sexual: 'Sexual content or nudity',
  child: 'Harm to a child',
  violence: 'Violence, hate or harassment',
  spam: 'Spam',
  other: 'Something else',
} as const
export type ReportReason = keyof typeof REPORT_REASONS

/** Album items with this many reports from different networks are hidden until the host looks. */
export const HIDE_AFTER_REPORTS = 3

let ready: Promise<unknown> | null = null
function ensureTable() {
  ready ??= pool
    .query(`
      create table if not exists reports (
        "id" uuid primary key default gen_random_uuid(),
        "kind" text not null,
        "eventId" uuid not null,
        "targetId" uuid,
        "reason" text not null,
        "details" text not null default '',
        "ipKey" text not null,
        "resolvedAt" timestamptz,
        "createdAt" timestamptz not null default now()
      );
      create unique index if not exists reports_once on reports ("kind", "eventId", coalesce("targetId", '00000000-0000-0000-0000-000000000000'::uuid), "ipKey");
      create index if not exists reports_open on reports ("createdAt") where "resolvedAt" is null;`)
    .catch((err) => {
      ready = null
      throw err
    })
  return ready
}

/** Records a report (once per network per target) and returns how many networks have reported it. */
export async function fileReport(r: {
  kind: 'invite' | 'album_item'
  eventId: string
  targetId?: string | null
  reason: ReportReason
  details?: string
  ipKey: string
}) {
  await ensureTable()
  await pool.query(
    `insert into reports ("kind", "eventId", "targetId", "reason", "details", "ipKey") values ($1, $2, $3, $4, $5, $6)
     on conflict do nothing`,
    [r.kind, r.eventId, r.targetId ?? null, r.reason, (r.details ?? '').slice(0, 1000), r.ipKey],
  )
  const { rows } = await pool.query(
    `select count(*)::int as n from reports where "kind" = $1 and "eventId" = $2 and "targetId" is not distinct from $3 and "resolvedAt" is null`,
    [r.kind, r.eventId, r.targetId ?? null],
  )
  return rows[0]?.n ?? 0
}

export type OpenReport = {
  eventId: string
  kind: string
  targetId: string | null
  n: number
  reasons: string[]
  details: string[]
  last: Date
}

export async function openReports(): Promise<OpenReport[]> {
  await ensureTable()
  const { rows } = await pool.query(
    `select "eventId", "kind", "targetId", count(*)::int as n, array_agg(distinct "reason") as reasons,
            array_remove(array_agg("details"), '') as details, max("createdAt") as last
       from reports where "resolvedAt" is null
      group by "eventId", "kind", "targetId" order by max("createdAt") desc limit 200`,
  )
  return rows
}

export async function resolveReports(eventId: string, targetId: string | null) {
  await ensureTable()
  await pool.query(
    targetId
      ? `update reports set "resolvedAt" = now() where "eventId" = $1 and "targetId" = $2 and "resolvedAt" is null`
      : `update reports set "resolvedAt" = now() where "eventId" = $1 and "resolvedAt" is null`,
    targetId ? [eventId, targetId] : [eventId],
  )
}

/** Site admins are the accounts listed in SEEYA_ADMIN_EMAILS (comma separated). */
export function adminEmails() {
  return (process.env.SEEYA_ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function isAdmin(email: string | null | undefined) {
  return !!email && adminEmails().includes(email.toLowerCase())
}

/** Pings every admin's phone. Quiet when no admins are set or push is off. */
export async function notifyAdmins(title: string, body: string) {
  const emails = adminEmails()
  if (!emails.length) return
  const admins = await db.select({ id: user.id }).from(user).where(inArray(user.email, emails))
  await Promise.all(admins.map((a) => sendPushToUser(a.id, { title, body, url: '/admin/reports', tag: 'seeya-report' })))
}
