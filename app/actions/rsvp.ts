'use server'

import { and, eq, isNull, ne, sql } from 'drizzle-orm'
import { cookies, headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { sendPushToUser } from '@/lib/push'
import { sendText } from '@/lib/sms'
import { db } from '@/lib/db'
import { events, guests, rsvps } from '@/lib/db/schema'
import { isRsvpOpen } from '@/lib/event-utils'
import { int, makeToken, phoneKey, rsvpCookieName, rsvpCookieOptions, str } from '@/lib/form'
import { ALLERGENS, DIETS, formatKids, parseKids } from '@/lib/guest-details'
import { getOrigin, getUserId } from '@/lib/session'
import { track } from '@/lib/insights'
import { onRsvp } from '@/lib/watch'

export type RsvpState = {
  ok: boolean
  message: string
  status?: 'going' | 'maybe' | 'no'
  waitlisted?: boolean
  replyPath?: string
} | null

export async function submitRsvp(
  slug: string,
  _prev: RsvpState,
  formData: FormData,
): Promise<RsvpState> {
  if (str(formData, 'website')) {
    // The hidden "website" field is only ever filled in by bots.
    const h = await headers()
    after(() => track('honeypot', { headers: h, path: `/i/${slug}`, props: { form: 'rsvp' } }))
    return { ok: true, message: 'Thanks!' }
  }

  const [event] = await db.select().from(events).where(eq(events.slug, slug)).limit(1)
  if (!event) return { ok: false, message: 'This invite link is no longer active.' }
  if (!isRsvpOpen(event)) return { ok: false, message: 'Replies are closed for this event.' }

  const name = str(formData, 'name', 80)
  const statusRaw = str(formData, 'status')
  if (!name) return { ok: false, message: 'Please tell us your name.' }
  if (!['going', 'maybe', 'no'].includes(statusRaw))
    return { ok: false, message: 'Let us know if you can make it.' }
  const status = statusRaw as 'going' | 'maybe' | 'no'
  const phone = str(formData, 'phone', 30)
  // The number is optional. When given, it lets the same guest update their reply from another device.
  const phoneMatch = phone ? phoneKey(phone) : null
  if (phone && !phoneMatch) return { ok: false, message: 'That mobile number looks incomplete. Fix it or leave it blank.' }

  const attending = status !== 'no'
  const adults = attending ? int(formData, 'adults', 0, 20, 1) : 0
  const kids = attending ? int(formData, 'kids', 0, 20, 0) : 0
  if (attending && adults + kids === 0)
    return { ok: false, message: 'Add at least one person to your party.' }

  const answers: Record<string, string> = {}
  for (const q of event.questions) {
    const value = str(formData, `q_${q.id}`, 500)
    if (q.required && attending && !value)
      return { ok: false, message: `Please answer: ${q.label}` }
    if (q.type === 'choice' && value && !q.options?.includes(value)) continue
    if (value) answers[q.id] = value
  }

  const cookieStore = await cookies()
  const cookieName = rsvpCookieName(event.id)
  const existingToken = cookieStore.get(cookieName)?.value
  const [byToken] = existingToken
    ? await db
        .select()
        .from(rsvps)
        .where(and(eq(rsvps.eventId, event.id), eq(rsvps.editToken, existingToken)))
        .limit(1)
    : []
  // Same number replying again from another phone or browser updates the earlier reply.
  const [byPhone] = byToken || !phoneMatch
    ? []
    : await db
        .select()
        .from(rsvps)
        .where(
          and(
            eq(rsvps.eventId, event.id),
            sql`right(regexp_replace(coalesce(${rsvps.phone}, ''), '[^0-9]', '', 'g'), 10) = ${phoneMatch}`,
          ),
        )
        .limit(1)
  const existing = byToken ?? byPhone

  let waitlisted = false
  if (status === 'going' && event.kidsCap && kids > 0) {
    const others = await db
      .select({ kids: rsvps.kids })
      .from(rsvps)
      .where(
        and(
          eq(rsvps.eventId, event.id),
          eq(rsvps.status, 'going'),
          eq(rsvps.waitlisted, false),
          isNull(rsvps.hiddenAt),
          existing ? ne(rsvps.id, existing.id) : undefined,
        ),
      )
    const taken = others.reduce((s, r) => s + r.kids, 0)
    waitlisted = taken + kids > event.kidsCap
  }

  const guestToken = str(formData, 'g', 40)
  let guestId = existing?.guestId ?? null
  if (!guestId && guestToken) {
    const [guest] = await db
      .select({ id: guests.id })
      .from(guests)
      .where(and(eq(guests.eventId, event.id), eq(guests.token, guestToken)))
      .limit(1)
    guestId = guest?.id ?? null
  }

  const kidsDetails = attending && kids > 0 ? parseKids(str(formData, 'kidsDetails', 2000), kids) : []
  const dietRaw = str(formData, 'diet', 20)
  if (attending && !(DIETS as readonly string[]).includes(dietRaw))
    return { ok: false, message: 'Pick a food preference.' }
  const diet = attending ? dietRaw : null
  const allergens = formData
    .getAll('allergen')
    .map(String)
    .filter((a) => (ALLERGENS as readonly string[]).includes(a))
  const otherAllergies = str(formData, 'allergiesOther', 200)
  const allergies = attending ? [...new Set(allergens), otherAllergies].filter(Boolean).join(', ').slice(0, 300) : ''

  const values = {
    name,
    phone: phone || null,
    status,
    adults,
    kids,
    kidsDetails,
    kidsAges: formatKids(kidsDetails) || null,
    diet,
    allergies: allergies || null,
    note: str(formData, 'note', 600) || null,
    answers,
    waitlisted,
    guestId,
    updatedAt: new Date(),
  }

  const editToken = existing?.editToken ?? makeToken(18)
  if (existing) {
    await db.update(rsvps).set(values).where(eq(rsvps.id, existing.id))
  } else {
    await db.insert(rsvps).values({ ...values, userId: event.userId, eventId: event.id, editToken })
  }
  if (existingToken !== editToken)
    cookieStore.set(cookieName, editToken, rsvpCookieOptions(await getOrigin()))

  revalidatePath(`/i/${slug}`)
  const requestHeaders = await headers()
  after(() => onRsvp(event.id, { headers: requestHeaders, status, isNew: !existing }))
  revalidatePath(`/events/${event.id}`, 'layout')

  const changed = !existing || existing.status !== status || existing.adults + existing.kids !== adults + kids
  if (changed) {
    const party = adults + kids
    const verb =
      status === 'going'
        ? waitlisted
          ? 'joined the waitlist'
          : `is coming${party > 1 ? ` (${party})` : ''}`
        : status === 'maybe'
          ? 'said maybe'
          : "can't make it"
    after(() =>
      sendPushToUser(event.userId, {
        title: `${name} ${verb}`,
        body: existing ? `Updated their reply to ${event.title}` : `New reply to ${event.title}`,
        url: `/events/${event.id}`,
        tag: `rsvp-${event.id}`,
      }),
    )
  }

  const origin = await getOrigin()
  const party = adults + kids
  const firstName = name.split(/\s+/)[0]
  const confirmation =
    status === 'no'
      ? `Thanks ${firstName}, we've let the host know you can't make ${event.title}. Change your mind? ${origin}/r/${editToken}`
      : `Thanks ${firstName}! ${waitlisted ? "You're on the waitlist for" : status === 'maybe' ? "You're a maybe for" : "You're on the list for"} ${event.title}${party ? ` (party of ${party})` : ''}. Change your reply anytime: ${origin}/r/${editToken} Reply STOP to opt out.`
  after(() => sendText(phone, confirmation))

  const message =
    status === 'no'
      ? 'Thanks for letting us know. You will be missed!'
      : waitlisted
        ? 'We are at capacity for kids, so you are on the waitlist. We will reach out if a spot opens.'
        : status === 'maybe'
          ? 'Got it. Update your reply anytime from this page.'
          : 'You are on the list. See you there!'
  return { ok: true, message, status, waitlisted, replyPath: `/r/${editToken}` }
}

// Replies are never deleted: hiding keeps the row (and the guest's reply link) but drops it
// from the host's lists and every count. duplicateOf records which reply it repeats.
export async function hideRsvp(eventId: string, rsvpId: string, duplicateOf: string | null = null) {
  const userId = await getUserId()
  await db
    .update(rsvps)
    .set({ hiddenAt: new Date(), duplicateOf: duplicateOf && duplicateOf !== rsvpId ? duplicateOf : null })
    .where(and(eq(rsvps.id, rsvpId), eq(rsvps.eventId, eventId), eq(rsvps.userId, userId)))
  revalidatePath(`/events/${eventId}`, 'layout')
}

export async function restoreRsvp(eventId: string, rsvpId: string) {
  const userId = await getUserId()
  await db
    .update(rsvps)
    .set({ hiddenAt: null, duplicateOf: null })
    .where(and(eq(rsvps.id, rsvpId), eq(rsvps.eventId, eventId), eq(rsvps.userId, userId)))
  revalidatePath(`/events/${eventId}`, 'layout')
}

// Host adds someone who replied outside the app (a call, a text). It shows up as a normal
// "going" reply, so it counts in the headcount and can be hidden like any other reply.
export async function addReplyByHost(eventId: string, formData: FormData) {
  const userId = await getUserId()
  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(and(eq(events.id, eventId), eq(events.userId, userId)))
    .limit(1)
  if (!event) return
  const name = str(formData, 'name', 80)
  if (!name) return
  await db.insert(rsvps).values({
    userId,
    eventId,
    editToken: makeToken(18),
    name,
    status: 'going',
    adults: int(formData, 'adults', 0, 20, 2),
    kids: int(formData, 'kids', 0, 20, 0),
  })
  revalidatePath(`/events/${eventId}`, 'layout')
}
