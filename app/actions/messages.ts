'use server'

import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { events, rsvps } from '@/lib/db/schema'
import { str, UUID } from '@/lib/form'
import { getOwnedEvent, getUserId } from '@/lib/session'

export type UpdateState = { ok: boolean; message: string } | null

export async function postUpdate(
  eventId: string,
  _prev: UpdateState,
  formData: FormData,
): Promise<UpdateState> {
  const userId = await getUserId()
  const event = await getOwnedEvent(eventId, userId)
  const announcement = str(formData, 'announcement', 600) || null
  await db
    .update(events)
    .set({ announcement, announcementAt: announcement ? new Date() : null, updatedAt: new Date() })
    .where(and(eq(events.id, eventId), eq(events.userId, userId)))
  revalidatePath(`/events/${eventId}`, 'layout')
  revalidatePath(`/i/${event.slug}`)
  return {
    ok: true,
    message: announcement
      ? 'Live on the invite. Now send it to everyone below.'
      : 'Update cleared from the invite.',
  }
}

export async function markThanked(eventId: string, rsvpId: string) {
  if (!UUID.test(rsvpId)) return
  const userId = await getUserId()
  await db
    .update(rsvps)
    .set({ thankedAt: new Date() })
    .where(and(eq(rsvps.id, rsvpId), eq(rsvps.eventId, eventId), eq(rsvps.userId, userId)))
  revalidatePath(`/events/${eventId}/messages`)
}
