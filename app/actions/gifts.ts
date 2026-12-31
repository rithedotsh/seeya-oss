'use server'

import { and, count, eq, isNull } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { events, gifts, rsvps } from '@/lib/db/schema'
import { rsvpCookieName, str, UUID } from '@/lib/form'
import { safeUrl } from '@/lib/messages'
import { getOwnedEvent, getUserId } from '@/lib/session'
import { isClaimList } from '@/lib/utils'

const MODES = ['none', 'nogifts', 'fund', 'wishlist', 'bring']

export type GiftState = { ok: boolean; message: string } | null

export async function saveGiftSettings(
  eventId: string,
  _prev: GiftState,
  formData: FormData,
): Promise<GiftState> {
  const userId = await getUserId()
  const event = await getOwnedEvent(eventId, userId)
  const modeRaw = str(formData, 'giftMode')
  const mode = MODES.includes(modeRaw) ? modeRaw : 'none'
  const fundRaw = str(formData, 'fundUrl', 500)
  const fundUrl = safeUrl(fundRaw)
  if (mode === 'fund' && !fundUrl)
    return { ok: false, message: 'Add a valid link for the gift fund (PayPal, UPI, Venmo…).' }

  await db
    .update(events)
    .set({
      giftMode: mode,
      giftNote: str(formData, 'giftNote', 400) || null,
      fundUrl,
      updatedAt: new Date(),
    })
    .where(and(eq(events.id, eventId), eq(events.userId, userId)))
  revalidatePath(`/events/${eventId}/edit`)
  revalidatePath(`/i/${event.slug}`)
  return { ok: true, message: 'Gift settings saved.' }
}

export async function addGift(eventId: string, formData: FormData) {
  const userId = await getUserId()
  const event = await getOwnedEvent(eventId, userId)
  const title = str(formData, 'title', 120)
  if (!title) return
  const [{ n }] = await db.select({ n: count() }).from(gifts).where(eq(gifts.eventId, eventId))
  if (n >= 60) return
  await db
    .insert(gifts)
    .values({ userId, eventId, title, url: safeUrl(str(formData, 'url', 500)) })
  revalidatePath(`/events/${eventId}/edit`)
  revalidatePath(`/i/${event.slug}`)
}

export async function deleteGift(eventId: string, giftId: string) {
  if (!UUID.test(giftId)) return
  const userId = await getUserId()
  const event = await getOwnedEvent(eventId, userId)
  await db
    .delete(gifts)
    .where(and(eq(gifts.id, giftId), eq(gifts.eventId, eventId), eq(gifts.userId, userId)))
  revalidatePath(`/events/${eventId}/edit`)
  revalidatePath(`/i/${event.slug}`)
}

async function myRsvp(slug: string) {
  const [event] = await db
    .select({ id: events.id, giftMode: events.giftMode })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1)
  if (!event || !isClaimList(event.giftMode)) return null
  const token = (await cookies()).get(rsvpCookieName(event.id))?.value
  if (!token) return null
  const [rsvp] = await db
    .select({ id: rsvps.id, status: rsvps.status })
    .from(rsvps)
    .where(and(eq(rsvps.eventId, event.id), eq(rsvps.editToken, token)))
    .limit(1)
  return rsvp && rsvp.status !== 'no' ? { eventId: event.id, rsvpId: rsvp.id } : null
}

export async function claimGift(slug: string, giftId: string) {
  if (!UUID.test(giftId)) return
  const me = await myRsvp(slug)
  if (!me) return
  await db
    .update(gifts)
    .set({ claimedByRsvpId: me.rsvpId, claimedAt: new Date() })
    .where(and(eq(gifts.id, giftId), eq(gifts.eventId, me.eventId), isNull(gifts.claimedByRsvpId)))
  revalidatePath(`/i/${slug}`)
}

export async function unclaimGift(slug: string, giftId: string) {
  if (!UUID.test(giftId)) return
  const me = await myRsvp(slug)
  if (!me) return
  await db
    .update(gifts)
    .set({ claimedByRsvpId: null, claimedAt: null })
    .where(
      and(eq(gifts.id, giftId), eq(gifts.eventId, me.eventId), eq(gifts.claimedByRsvpId, me.rsvpId)),
    )
  revalidatePath(`/i/${slug}`)
}
