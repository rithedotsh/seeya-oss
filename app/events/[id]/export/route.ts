import { and, asc, eq } from 'drizzle-orm'
import { describeKids } from '@/lib/guest-details'
import { db } from '@/lib/db'
import { events, rsvps } from '@/lib/db/schema'
import { getSession } from '@/lib/session'
import { UUID } from '@/lib/form'

function cell(v: unknown) {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await getSession()
  if (!session?.user) return new Response('Unauthorized', { status: 401 })
  if (!UUID.test(id)) return new Response('Not found', { status: 404 })
  const userId = session.user.id

  const [event] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), eq(events.userId, userId)))
    .limit(1)
  if (!event) return new Response('Not found', { status: 404 })

  const rows = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.eventId, id), eq(rsvps.userId, userId)))
    .orderBy(asc(rsvps.name))

  const nameOf = new Map(rows.map((r) => [r.id, r.name]))
  const header = [
    'Name',
    'Status',
    'Hidden',
    'Adults',
    'Kids',
    'Kids (age, gender)',
    'Diet',
    'Allergies',
    'Phone',
    'Email',
    'Note',
    ...event.questions.map((q) => q.label),
    'Updated',
  ]
  const lines = rows.map((r) =>
    [
      r.name,
      r.status,
      r.hiddenAt ? (r.duplicateOf ? `duplicate of ${nameOf.get(r.duplicateOf) ?? 'another reply'}` : 'yes') : '',
      r.adults,
      r.kids,
      describeKids(r.kidsDetails ?? []) || r.kidsAges,
      r.diet,
      r.allergies,
      r.phone,
      r.email,
      r.note,
      ...event.questions.map((q) => r.answers[q.id]),
      r.updatedAt.toISOString(),
    ]
      .map(cell)
      .join(','),
  )
  const csv = [header.map(cell).join(','), ...lines].join('\r\n')
  const filename = event.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'rsvps'

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}-rsvps.csv"`,
      'Cache-Control': 'no-store',
    },
  })
}
