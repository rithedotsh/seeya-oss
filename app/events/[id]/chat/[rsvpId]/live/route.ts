import { and, eq } from 'drizzle-orm'
import { listChat } from '@/lib/chat'
import { db } from '@/lib/db'
import { events, rsvps } from '@/lib/db/schema'
import { UUID } from '@/lib/form'
import { getSession } from '@/lib/session'

const headers = { 'Cache-Control': 'private, no-store' }

// The host's chat screen polls this for new messages from the guest.
export async function GET(_request: Request, ctx: { params: Promise<{ id: string; rsvpId: string }> }) {
  const { id, rsvpId } = await ctx.params
  const userId = (await getSession())?.user?.id
  if (!userId || !UUID.test(id) || !UUID.test(rsvpId)) return new Response('Not found', { status: 404, headers })
  const [reply] = await db
    .select({ id: rsvps.id })
    .from(rsvps)
    .innerJoin(events, eq(events.id, rsvps.eventId))
    .where(and(eq(rsvps.id, rsvpId), eq(events.id, id), eq(events.userId, userId)))
    .limit(1)
  if (!reply) return new Response('Not found', { status: 404, headers })
  return Response.json({ items: await listChat(id, rsvpId) }, { headers })
}
