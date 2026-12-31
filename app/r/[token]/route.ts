import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { events, rsvps } from '@/lib/db/schema'
import { rsvpCookieName, rsvpCookieOptions } from '@/lib/form'
import { getOrigin } from '@/lib/session'

// Private "change my reply" link: remembers the reply on this device, then opens the invite.
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const [row] = await db
    .select({ eventId: events.id, slug: events.slug })
    .from(rsvps)
    .innerJoin(events, eq(events.id, rsvps.eventId))
    .where(eq(rsvps.editToken, token.slice(0, 40)))
    .limit(1)
  if (!row) return new Response('This reply link is no longer active.', { status: 404 })

  // Relative redirect: in dev, request.url says localhost even when a phone opened your computer's IP.
  const response = new NextResponse(null, { status: 303, headers: { Location: `/i/${row.slug}` } })
  response.cookies.set(rsvpCookieName(row.eventId), token, rsvpCookieOptions(await getOrigin()))
  return response
}
