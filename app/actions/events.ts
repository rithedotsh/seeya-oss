'use server'

import { and, desc, eq, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { after } from 'next/server'
import { onEventCreated } from '@/lib/watch'
import { countryOf, isCountry } from '@/lib/countries'
import { isCurrency, unitsPer } from '@/lib/currencies'
import { db } from '@/lib/db'
import {
  budgetItems,
  chatMessages,
  events,
  gifts,
  guests,
  inviteComments,
  menuItems,
  rsvps,
  tasks,
  type Question,
} from '@/lib/db/schema'
import { getOwnedEvent, getUserId } from '@/lib/session'
import {
  ACCENTS,
  EVENT_KINDS,
  partsInZone,
  partyEnd,
  replyByDay,
  shiftDay,
  todayInZone,
  zonedToUtc,
  type EventKind,
} from '@/lib/event-utils'
import { starterOf } from '@/lib/party-starters'
import { TEMPLATES } from '@/lib/templates'
import { MAX_AMOUNT, makeToken, str } from '@/lib/form'
import { isTheme, themeOf } from '@/lib/themes'
import { readNewParty } from '@/lib/new-party'
import { safeUrl } from '@/lib/messages'
import { hit } from '@/lib/rate-limit'
import { deleteEventMedia } from '@/lib/event-cleanup'
import { isTimeZone } from '@/lib/timezones'

// Generous for real hosts; stops a script from filling the database with parties.
const MAX_NEW_EVENTS_PER_DAY = 25
const MAX_EVENTS_PER_ACCOUNT = 500

// Custom invite links can't pose as Seeya itself or as a bank or payment service.
const RESERVED_SLUG_WORDS = [
  'seeya', 'admin', 'administrator', 'support', 'help', 'login', 'signin', 'sign-in', 'signup', 'sign-up',
  'account', 'verify', 'verification', 'password', 'security', 'billing', 'payment', 'refund', 'invoice',
  'official', 'staff', 'paypal', 'venmo', 'zelle', 'cashapp', 'bank', 'chase', 'wellsfargo', 'apple',
  'google', 'amazon', 'microsoft', 'facebook', 'instagram', 'whatsapp', 'netflix', 'irs', 'crypto',
  'bitcoin', 'wallet', 'giftcard', 'gift-card', 'demo',
]

const DAY = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^\d{2}:\d{2}$/

export async function createEvent(formData: FormData) {
  const userId = await getUserId()
  if (!(await hit(`events:new:${userId}`, MAX_NEW_EVENTS_PER_DAY, 86400)))
    throw new Error('You have made a lot of parties today. Please try again tomorrow.')
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(events)
    .where(eq(events.userId, userId))
  if (total >= MAX_EVENTS_PER_ACCOUNT) throw new Error('This account has reached the party limit.')
  const title = str(formData, 'title', 120) || 'Untitled party'
  const kindRaw = str(formData, 'kind')
  const kind = (kindRaw in EVENT_KINDS ? kindRaw : 'other') as EventKind
  const day = str(formData, 'date')
  const time = str(formData, 'time') || '14:00'
  const timezone = str(formData, 'timezone')
  const copyFrom = str(formData, 'copyFrom')
  const start = readNewParty(Object.fromEntries(formData))
  if (!DAY.test(day) || !TIME.test(time)) throw new Error('Please pick a date and time')
  if (!isTimeZone(timezone)) throw new Error('Please pick a time zone')

  const source = copyFrom ? await getOwnedEvent(copyFrom, userId) : null
  const startsAt = zonedToUtc(day, time, timezone)
  // A ready-made party from an occasion page, unless the host switched to another kind.
  const picked = start.start && !source ? starterOf(start.start) : null
  const starter = picked?.kind === kind ? picked : null
  const template = starter ?? TEMPLATES[kind]
  const durationMs =
    source?.endsAt ? source.endsAt.getTime() - source.startsAt.getTime() : (starter?.hours ?? 3) * 3_600_000
  const countryRaw = str(formData, 'country', 2)
  const country = isCountry(countryRaw) ? countryRaw : (source?.country ?? 'US')
  // A copy keeps its currency unless the party moves to another country.
  const currency =
    source && countryOf(source.country).code === country ? source.currency : countryOf(country).currency

  const [event] = await db
    .insert(events)
    .values({
      userId,
      slug: makeToken(9),
      title,
      kind,
      startsAt,
      endsAt: new Date(startsAt.getTime() + durationMs),
      timezone,
      country,
      currency,
      hostName: source?.hostName ?? null,
      locationName: source?.locationName ?? null,
      address: source?.address ?? null,
      hideAddress: source?.hideAddress ?? true,
      showGuests: source?.showGuests ?? true,
      comments: source?.comments ?? true,
      emailGuests: source?.emailGuests ?? true,
      guestChat: source?.guestChat ?? true,
      description: source?.description ?? start.description ?? template.description,
      rsvpDeadline: replyByDay(day, todayInZone(timezone)),
      kidsCap: source?.kidsCap ?? null,
      accent: source?.accent ?? start.accent ?? template.accent,
      theme: source?.theme ?? (start.theme && isTheme(start.theme) ? start.theme : null) ?? starter?.theme ?? (kind === 'dinner' || kind === 'holiday' ? 'sparkle' : kind === 'birthday' || kind === 'shower' ? 'balloons' : 'confetti'),
      questions: source?.questions ?? template.questions,
      giftMode: starter?.bring ? 'bring' : 'none',
      giftNote: starter?.bring?.note ?? null,
      status: 'open',
    })
    .returning()

  if (source) {
    const sourceDay = partsInZone(source.startsAt, source.timezone).day
    const [srcTasks, srcBudget, srcMenu] = await Promise.all([
      db.select().from(tasks).where(and(eq(tasks.eventId, source.id), eq(tasks.userId, userId))),
      db
        .select()
        .from(budgetItems)
        .where(and(eq(budgetItems.eventId, source.id), eq(budgetItems.userId, userId))),
      db
        .select()
        .from(menuItems)
        .where(and(eq(menuItems.eventId, source.id), eq(menuItems.userId, userId))),
    ])
    const shift = (d: string | null) => {
      if (!d) return null
      const offset = Math.round((Date.parse(d) - Date.parse(sourceDay)) / 86_400_000)
      return shiftDay(day, offset)
    }
    if (srcTasks.length)
      await db.insert(tasks).values(
        srcTasks.map((t) => ({
          userId,
          eventId: event.id,
          title: t.title,
          owner: t.owner,
          dueDate: shift(t.dueDate),
        })),
      )
    if (srcBudget.length)
      await db.insert(budgetItems).values(
        srcBudget.map((b) => ({
          userId,
          eventId: event.id,
          category: b.category,
          label: b.label,
          // Amounts in another currency would mean nothing, so the host fills those in.
          plannedCents: source.currency === currency ? b.plannedCents : 0,
        })),
      )
    if (srcMenu.length)
      await db.insert(menuItems).values(
        srcMenu.map((m) => ({
          userId,
          eventId: event.id,
          name: m.name,
          unit: m.unit,
          perAdult: m.perAdult,
          perKid: m.perKid,
          source: m.source,
        })),
      )
  } else {
    if (template.tasks.length)
      await db.insert(tasks).values(
        template.tasks.map((t) => ({
          userId,
          eventId: event.id,
          title: t.title,
          dueDate: shiftDay(day, t.offset),
        })),
      )
    if (template.budget.length)
      await db.insert(budgetItems).values(
        template.budget.map((b) => ({
          userId,
          eventId: event.id,
          category: b.category,
          label: b.label,
          // The template's amounts are US dollars.
          plannedCents: currency === 'USD' ? b.planned : 0,
        })),
      )
    if (template.menu.length)
      await db
        .insert(menuItems)
        .values(template.menu.map((m) => ({ userId, eventId: event.id, ...m })))
    if (starter?.bring) {
      // Lists show in the order they were added, so each dish gets its own moment.
      const now = Date.now()
      await db.insert(gifts).values(
        starter.bring.items.map((title, i) => ({ userId, eventId: event.id, title, createdAt: new Date(now + i) })),
      )
    }
  }

  revalidatePath('/events')
  const requestHeaders = await headers()
  after(() => onEventCreated(userId, event.id, { headers: requestHeaders, from: start.from }))
  redirect(`/events/${event.id}/edit`)
}

function parseQuestions(raw: string): Question[] {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw || '[]')
  } catch {
    return []
  }
  if (!Array.isArray(parsed)) return []
  return parsed
    .slice(0, 12)
    .map((q): Question | null => {
      if (!q || typeof q !== 'object') return null
      const o = q as Record<string, unknown>
      const label = typeof o.label === 'string' ? o.label.trim().slice(0, 160) : ''
      if (!label) return null
      const type = o.type === 'choice' || o.type === 'yesno' ? o.type : 'text'
      const options =
        type === 'choice' && Array.isArray(o.options)
          ? o.options
              .filter((x): x is string => typeof x === 'string')
              .map((x) => x.trim().slice(0, 60))
              .filter(Boolean)
              .slice(0, 10)
          : undefined
      return {
        id: typeof o.id === 'string' && o.id ? o.id.slice(0, 20) : makeToken(4),
        label,
        type,
        options,
        required: Boolean(o.required),
      }
    })
    .filter((q): q is Question => q !== null)
}

export type SaveState = { ok: boolean; message: string } | null

export async function updateEvent(
  eventId: string,
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const userId = await getUserId()
  const current = await getOwnedEvent(eventId, userId)
  const announcement = str(formData, 'announcement', 600) || null
  const announcementAt =
    announcement === current.announcement ? current.announcementAt : announcement ? new Date() : null

  const timezoneRaw = str(formData, 'timezone')
  const timezone = isTimeZone(timezoneRaw) ? timezoneRaw : current.timezone
  const day = str(formData, 'date')
  const start = str(formData, 'startTime')
  const end = str(formData, 'endTime')
  if (!DAY.test(day) || !TIME.test(start)) return { ok: false, message: 'Pick a date and start time.' }
  const startsAt = zonedToUtc(day, start, timezone)
  const endsAt = TIME.test(end) ? partyEnd(day, start, end, timezone) : null

  const countryRaw = str(formData, 'country', 2)
  // A party from before countries existed stays exactly as it was until its host picks another one.
  const country =
    !isCountry(countryRaw) || countryRaw === countryOf(current.country).code ? current.country : countryRaw
  const currencyRaw = str(formData, 'currency', 3)
  const currency = isCurrency(currencyRaw) ? currencyRaw : current.currency

  const deadline = str(formData, 'rsvpDeadline')
  const capRaw = Number(str(formData, 'kidsCap'))
  const accentRaw = str(formData, 'accent')
  const statusRaw = str(formData, 'status')
  const kindRaw = str(formData, 'kind')
  const title = str(formData, 'title', 120)
  if (!title) return { ok: false, message: 'Give the event a name.' }

  await db.transaction(async (tx) => {
    // Keep the numbers the host typed: 250 dollars becomes 250 yen, not 25,000.
    const scale = unitsPer(currency) / unitsPer(current.currency)
    if (scale !== 1)
      await tx
        .update(budgetItems)
        .set({
          plannedCents: sql`least(round(${budgetItems.plannedCents}::numeric * ${scale}::numeric), ${MAX_AMOUNT})::int`,
          actualCents: sql`least(round(${budgetItems.actualCents}::numeric * ${scale}::numeric), ${MAX_AMOUNT})::int`,
        })
        .where(and(eq(budgetItems.eventId, eventId), eq(budgetItems.userId, userId)))
    await tx
      .update(events)
      .set({
        title,
        kind: kindRaw in EVENT_KINDS ? kindRaw : 'other',
        hostName: str(formData, 'hostName', 120) || null,
        startsAt,
        endsAt,
        timezone,
        country,
        currency,
        locationName: str(formData, 'locationName', 120) || null,
        address: str(formData, 'address', 1000) || null,
        hideAddress: formData.get('hideAddress') === 'on',
        showGuests: formData.get('showGuests') === 'on',
        comments: formData.get('comments') === 'on',
        emailGuests: formData.get('emailGuests') === 'on',
        guestChat: formData.get('guestChat') === 'on',
        photoAlbumUrl: safeUrl(str(formData, 'photoAlbumUrl', 1000)),
        description: str(formData, 'description', 2000) || null,
        announcement,
        announcementAt,
        rsvpDeadline: DAY.test(deadline) ? deadline : null,
        kidsCap: Number.isInteger(capRaw) && capRaw > 0 ? Math.min(capRaw, 500) : null,
        accent: accentRaw in ACCENTS ? accentRaw : 'tangerine',
        theme: themeOf(str(formData, 'theme')),
        status: ['open', 'closed', 'archived'].includes(statusRaw) ? statusRaw : 'open',
        questions: parseQuestions(str(formData, 'questions', 20000)),
        updatedAt: new Date(),
      })
      .where(and(eq(events.id, eventId), eq(events.userId, userId)))
  })

  revalidatePath(`/events/${eventId}`, 'layout')
  revalidatePath('/events')
  return { ok: true, message: 'Saved' }
}

/** Puts a theme on the invite straight from the Plan page. */
export async function setInviteTheme(eventId: string, theme: string) {
  const userId = await getUserId()
  if (!isTheme(theme)) return
  await db
    .update(events)
    .set({ theme, updatedAt: new Date() })
    .where(and(eq(events.id, eventId), eq(events.userId, userId)))
  revalidatePath(`/events/${eventId}`, 'layout')
}

export async function rotateLink(eventId: string) {
  const userId = await getUserId()
  await db
    .update(events)
    .set({ slug: makeToken(9), updatedAt: new Date() })
    .where(and(eq(events.id, eventId), eq(events.userId, userId)))
  revalidatePath(`/events/${eventId}`, 'layout')
}

export async function deleteEvent(eventId: string) {
  const userId = await getUserId()
  const event = await getOwnedEvent(eventId, userId)
  // Photos, videos and the album go too, so nothing stays reachable after the party is deleted.
  await deleteEventMedia(event)
  await Promise.all([
    db.delete(chatMessages).where(eq(chatMessages.eventId, event.id)),
    db.delete(inviteComments).where(eq(inviteComments.eventId, event.id)),
    db.delete(rsvps).where(and(eq(rsvps.eventId, eventId), eq(rsvps.userId, userId))),
    db.delete(guests).where(and(eq(guests.eventId, eventId), eq(guests.userId, userId))),
    db.delete(tasks).where(and(eq(tasks.eventId, eventId), eq(tasks.userId, userId))),
    db
      .delete(budgetItems)
      .where(and(eq(budgetItems.eventId, eventId), eq(budgetItems.userId, userId))),
    db.delete(menuItems).where(and(eq(menuItems.eventId, eventId), eq(menuItems.userId, userId))),
  ])
  await db.delete(events).where(and(eq(events.id, eventId), eq(events.userId, userId)))
  revalidatePath('/events')
  redirect('/events')
}

export async function listEvents() {
  const userId = await getUserId()
  return db.select().from(events).where(eq(events.userId, userId)).orderBy(desc(events.startsAt))
}

export type LinkState = { ok: boolean; message: string } | null

// Lets the host swap the random invite code for a readable one, e.g. /i/sams-30th.
export async function setCustomLink(eventId: string, _prev: LinkState, formData: FormData): Promise<LinkState> {
  const userId = await getUserId()
  const current = await getOwnedEvent(eventId, userId)
  const slug = str(formData, 'slug', 60)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  if (slug.length < 3 || slug.length > 40)
    return { ok: false, message: 'Use 3 to 40 letters, numbers or dashes.' }
  if (slug === current.slug) return { ok: true, message: 'That’s already your link.' }
  const words = slug.split('-')
  if (RESERVED_SLUG_WORDS.some((w) => (w.includes('-') ? slug.includes(w) : words.includes(w))))
    return { ok: false, message: 'That link uses a word we keep reserved. Try your names or the occasion.' }
  if (!(await hit(`slug:${userId}`, 20, 3600)))
    return { ok: false, message: 'Too many link changes. Please try again in an hour.' }
  const [taken] = await db.select({ id: events.id }).from(events).where(eq(events.slug, slug)).limit(1)
  if (taken) return { ok: false, message: 'That link is taken. Try adding a word or the year.' }
  await db
    .update(events)
    .set({ slug, updatedAt: new Date() })
    .where(and(eq(events.id, eventId), eq(events.userId, userId)))
  revalidatePath(`/events/${eventId}`, 'layout')
  return { ok: true, message: 'Link updated. The old link no longer works.' }
}
