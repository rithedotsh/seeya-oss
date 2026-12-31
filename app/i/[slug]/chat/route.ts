import { and, eq } from 'drizzle-orm'
import type { NextRequest } from 'next/server'
import { guestCanChat, listChat } from '@/lib/chat'
import { db } from '@/lib/db'
import { events, rsvps } from '@/lib/db/schema'
import { rsvpCookieName } from '@/lib/form'

const headers = { 'Cache-Control': 'private, no-store' }

// The invite polls this for the guest's own chat, so the host's answer shows up without a refresh.
export async function GET(request: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params
  const [event] = await db.select().from(events).where(eq(events.slug, slug)).limit(1)
  const token = event && request.cookies.get(rsvpCookieName(event.id))?.value
  if (!event || !token) return new Response('Not found', { status: 404, headers })
  const [reply] = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.eventId, event.id), eq(rsvps.editToken, token)))
    .limit(1)
  if (!reply || !guestCanChat(event, reply)) return new Response('Not found', { status: 404, headers })
  return Response.json({ items: await listChat(event.id, reply.id) }, { headers })
}
