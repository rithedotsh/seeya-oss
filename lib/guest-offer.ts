import { and, eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { events, rsvps } from '@/lib/db/schema'
import { features } from '@/lib/features'
import { rsvpCookieName } from '@/lib/form'
import { offerHref, type PartySource } from '@/lib/new-party'
import { getSession } from '@/lib/session'

/**
 * The "throw your own" link for a party's album and games, or null. Only guests who said they're
 * coming (or might) on this device get one: never the host, and never before replying.
 */
export async function guestOffer(eventId: string, from: PartySource) {
  // No new hosts on this server, so nothing to offer.
  if (!features.signups) return null
  const token = (await cookies()).get(rsvpCookieName(eventId))?.value
  if (!token) return null
  const [row] = await db
    .select({ event: events, status: rsvps.status, waitlisted: rsvps.waitlisted })
    .from(rsvps)
    .innerJoin(events, eq(events.id, rsvps.eventId))
    .where(and(eq(rsvps.eventId, eventId), eq(rsvps.editToken, token)))
    .limit(1)
  if (!row || row.status === 'no' || row.waitlisted) return null
  const href = offerHref(row.event, from)
  if (!href) return null
  return (await getSession())?.user?.id === row.event.userId ? null : href
}
