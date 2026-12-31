'use server'

import { and, eq, isNull, ne, sql } from 'drizzle-orm'
import { cookies, headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { sendPushToUser } from '@/lib/push'
import { sendText, textsEnabled } from '@/lib/sms'
import { internationalPhone, isCountry, phoneDigits } from '@/lib/countries'
import { db } from '@/lib/db'
import { events, gifts, guests, rsvps } from '@/lib/db/schema'
import { isRsvpOpen } from '@/lib/event-utils'
import { EMAIL, int, makeToken, rsvpCookieName, rsvpCookieOptions, str } from '@/lib/form'
import { ALLERGENS, DIETS, formatKids, parseKids } from '@/lib/guest-details'
import { guestEmailOn, mayEmailGuest, sendReplyCopy } from '@/lib/guest-email'
import { getOrigin, getUserId } from '@/lib/session'
import { track } from '@/lib/insights'
import { onRsvp } from '@/lib/watch'
import { allow, currentIpKey, hit, SLOW_DOWN } from '@/lib/rate-limit'

// Most real parties get a few dozen replies; this only stops scripted floods.
const MAX_REPLIES_PER_EVENT = 1500

export type RsvpState = {
  ok: boolean
  message: string
  status?: 'going' | 'maybe' | 'no'
  waitlisted?: boolean
  replyPath?: string
  /** The address a copy of this reply was just sent to. */
  emailedTo?: string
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

  const ip = await currentIpKey()
  // A family on one Wi-Fi can still reply many times; a script can't flood the list.
  if (!(await allow([`rsvp:${event.id}:${ip}`, 40, 600], [`rsvp:${ip}`, 150, 3600])))
    return { ok: false, message: SLOW_DOWN }

  const name = str(formData, 'name', 80)
  const statusRaw = str(formData, 'status')
  if (!name) return { ok: false, message: 'Please tell us your name.' }
  if (!['going', 'maybe', 'no'].includes(statusRaw))
    return { ok: false, message: 'Let us know if you can make it.' }
  const status = statusRaw as 'going' | 'maybe' | 'no'
  const phoneTyped = str(formData, 'phone', 30)
  // Guests pick their own country next to the number, so a cousin abroad can type theirs as usual.
  const phoneCountryRaw = str(formData, 'phoneCountry', 2)
  const phoneCountry = event.country && isCountry(phoneCountryRaw) ? phoneCountryRaw : event.country
  // The number is optional. The host sees it, and it can get a confirmation text when texting is on.
  const phoneMatch = phoneTyped ? phoneDigits(phoneTyped, phoneCountry) : null
  const phone = phoneTyped && phoneCountry ? internationalPhone(phoneTyped, phoneCountry) : phoneTyped
  if (phoneTyped && !phoneMatch) return { ok: false, message: 'That mobile number looks incomplete. Fix it or leave it blank.' }

  const emailRaw = str(formData, 'email', 200).toLowerCase()
  if (emailRaw && !EMAIL.test(emailRaw)) return { ok: false, message: 'That email looks incomplete. Fix it or leave it blank.' }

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
  // A reply is only ever changed from the browser (or /r/ link) that made it. Matching on a
  // phone number alone would let anyone who knows a guest's number take over their reply.
  const existing = byToken

  if (!existing) {
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(rsvps)
      .where(eq(rsvps.eventId, event.id))
    if (n >= MAX_REPLIES_PER_EVENT)
      return { ok: false, message: 'This invite has stopped taking new replies. Please contact the host.' }
  }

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
    // A guest who clears the field keeps their old address off the list too.
    ...(formData.has('email') ? { email: emailRaw || null } : {}),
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
  const [saved] = existing
    ? await db.update(rsvps).set(values).where(eq(rsvps.id, existing.id)).returning()
    : await db.insert(rsvps).values({ ...values, userId: event.userId, eventId: event.id, editToken }).returning()
  // Someone who can't come any more isn't bringing their dish, so another guest can pick it.
  if (existing && status === 'no')
    await db
      .update(gifts)
      .set({ claimedByRsvpId: null, claimedAt: null })
      .where(and(eq(gifts.eventId, event.id), eq(gifts.claimedByRsvpId, existing.id)))
  if (existingToken !== editToken)
    cookieStore.set(cookieName, editToken, rsvpCookieOptions(await getOrigin()))

  revalidatePath(`/i/${slug}`)
  const requestHeaders = await headers()
  after(() => onRsvp(event.id, { headers: requestHeaders, status, isNew: !existing }))
  revalidatePath(`/events/${event.id}`, 'layout')

  const changed = !existing || existing.status !== status || existing.adults + existing.kids !== adults + kids
  // Cap pushes per event so a burst of replies can't buzz the host's phone nonstop.
  if (changed && (await hit(`push:rsvp:${event.id}`, 30, 600))) {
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
  // Text only for a brand new reply, and within daily caps per number, per event and overall,
  // so the form can't be used to send unlimited texts to any number.
  if (!existing && phoneMatch && textsEnabled)
    after(async () => {
      const ok = await allow(
        [`sms:to:${phoneMatch}`, 2, 86400],
        [`sms:event:${event.id}`, 100, 86400],
        [`sms:ip:${ip}`, 5, 86400],
        ['sms:all', 1000, 86400],
      )
      if (ok) await sendText(phone, confirmation, event.country)
    })

  // A copy goes out once per address: on a new reply, or when the guest adds or corrects their email.
  let emailedTo: string | undefined
  if (saved?.email && saved.email === emailRaw && existing?.email !== saved.email && !saved.emailOptOut && guestEmailOn(event)) {
    const copy = { ...saved, email: saved.email }
    if (await mayEmailGuest(copy.email, ip)) {
      emailedTo = copy.email
      after(() => sendReplyCopy(event, copy))
    }
  }

  const message =
    status === 'no'
      ? 'Thanks for letting us know. You will be missed!'
      : waitlisted
        ? 'We are at capacity for kids, so you are on the waitlist. We will reach out if a spot opens.'
        : status === 'maybe'
          ? 'Got it. Update your reply anytime from this page.'
          : 'You are on the list. See you there!'
  return { ok: true, message, status, waitlisted, replyPath: `/r/${editToken}`, emailedTo }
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
