import { and, eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { buildIcs } from '@/lib/calendar'
import { db } from '@/lib/db'
import { events, rsvps } from '@/lib/db/schema'
import { rsvpCookieName } from '@/lib/form'
import { getOrigin } from '@/lib/session'

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [event] = await db.select().from(events).where(eq(events.slug, slug)).limit(1)
  if (!event || event.status === 'archived') return new Response('Not found', { status: 404 })

  const token = (await cookies()).get(rsvpCookieName(event.id))?.value
  const [mine] = token
    ? await db
        .select({ status: rsvps.status })
        .from(rsvps)
        .where(and(eq(rsvps.eventId, event.id), eq(rsvps.editToken, token)))
        .limit(1)
    : []
  const showAddress = !event.hideAddress || Boolean(mine && mine.status !== 'no')

  const origin = await getOrigin()
  const link = `${origin}/i/${slug}`
  const replyLink = mine ? `${origin}/r/${token}` : undefined
  return new Response(buildIcs(event, link, showAddress, replyLink), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `inline; filename="${slug}.ics"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
