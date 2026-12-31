import type { EventRow, GuestRow, Question, RsvpRow } from '@/lib/db/schema'
import { countryOf, localeOf, phoneDigits } from '@/lib/countries'
import { unitsPer } from '@/lib/currencies'
import { describeKids } from '@/lib/guest-details'

export const ACCENTS = {
  tangerine: { label: 'Tangerine', color: '#e8622c', soft: '#fde5d6' },
  berry: { label: 'Berry', color: '#c2366b', soft: '#f9dbe6' },
  lagoon: { label: 'Lagoon', color: '#1f8a8a', soft: '#d3efee' },
  meadow: { label: 'Meadow', color: '#4f8a2b', soft: '#e1efd4' },
  cobalt: { label: 'Cobalt', color: '#3157d6', soft: '#dde5fb' },
} as const

export type AccentKey = keyof typeof ACCENTS

export function accentOf(key: string) {
  return ACCENTS[(key in ACCENTS ? key : 'tangerine') as AccentKey]
}

// Hosts can paste a Google Maps share link instead of typing a street address.
export function isMapsLink(address: string) {
  return /^https:\/\/\S+$/i.test(address.trim())
}

export function mapsUrl(address: string) {
  return isMapsLink(address)
    ? address.trim()
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
}

function tzOffsetMs(timeZone: string, at: number) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(at))
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  )
  return asUtc - at
}

/** Converts a wall-clock date ("2026-11-29") and time ("14:00") in a time zone to a UTC Date. */
export function zonedToUtc(day: string, time: string, timeZone: string) {
  const [y, m, d] = day.split('-').map(Number)
  const [hh, mm] = (time || '00:00').split(':').map(Number)
  const guess = Date.UTC(y, m - 1, d, hh, mm)
  const first = guess - tzOffsetMs(timeZone, guess)
  return new Date(guess - tzOffsetMs(timeZone, first))
}

export function partsInZone(date: Date, timeZone: string) {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(date)
  const g = (t: string) => f.find((p) => p.type === t)?.value ?? ''
  return { day: `${g('year')}-${g('month')}-${g('day')}`, time: `${g('hour')}:${g('minute')}` }
}

export function todayInZone(timeZone: string) {
  return partsInZone(new Date(), timeZone).day
}

// A party's country decides how its dates read: "Friday, January 1" or "Friday 1 January".
type PartyCountry = string | null

export function formatDay(date: Date, timeZone: string, country: PartyCountry) {
  return new Intl.DateTimeFormat(localeOf(country), {
    timeZone,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

export function formatTime(date: Date, timeZone: string, country: PartyCountry) {
  return new Intl.DateTimeFormat(localeOf(country), {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

/** Short zone name for that date, e.g. "PST" or "EDT", so guests in other states read the right time. */
export function zoneLabel(date: Date, timeZone: string, country: PartyCountry) {
  return (
    new Intl.DateTimeFormat(localeOf(country), { timeZone, timeZoneName: 'short' })
      .formatToParts(date)
      .find((p) => p.type === 'timeZoneName')?.value ?? ''
  )
}

export function formatTimeRange(event: Pick<EventRow, 'startsAt' | 'endsAt' | 'timezone' | 'country'>) {
  const start = formatTime(event.startsAt, event.timezone, event.country)
  const zone = zoneLabel(event.startsAt, event.timezone, event.country)
  if (!event.endsAt) return `${start} ${zone}`.trim() + ' onwards'
  return `${start} – ${formatTime(event.endsAt, event.timezone, event.country)} ${zone}`.trim()
}

export function formatShortDate(day: string, country: PartyCountry) {
  const [y, m, d] = day.split('-').map(Number)
  return new Intl.DateTimeFormat(localeOf(country), { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, d)),
  )
}

export function daysBetween(fromDay: string, toDay: string) {
  const a = Date.parse(`${fromDay}T00:00:00Z`)
  const b = Date.parse(`${toDay}T00:00:00Z`)
  return Math.round((b - a) / 86_400_000)
}

export function shiftDay(day: string, delta: number) {
  const t = Date.parse(`${day}T00:00:00Z`) + delta * 86_400_000
  return new Date(t).toISOString().slice(0, 10)
}

/** When a party ends. An end time earlier than the start is after midnight, so it's the next day. */
export function partyEnd(day: string, start: string, end: string, timeZone: string) {
  if (end === start) return null
  return zonedToUtc(end < start ? shiftDay(day, 1) : day, end, timeZone)
}

/**
 * The first "reply by" day for a new party: nine days before, so there is time to shop. A party
 * sooner than that takes replies until the day before (or the day itself), never a day already gone.
 */
export function replyByDay(day: string, today: string) {
  const early = shiftDay(day, -9)
  if (early >= today) return early
  const eve = shiftDay(day, -1)
  return eve >= today ? eve : day
}

export function isRsvpOpen(event: EventRow) {
  if (event.status !== 'open') return false
  if (event.rsvpDeadline && todayInZone(event.timezone) > event.rsvpDeadline) return false
  return true
}

// A country's own money gets its plain sign ("$", "¥"). Anyone else's says whose it is ("A$", "JP¥").
function signStyle(currency: string, country: PartyCountry) {
  return countryOf(country).currency === currency ? 'narrowSymbol' : 'symbol'
}

/** `amount` is in the units the budget is saved in: cents for dollars, whole yen for yen. */
export function money(amount: number, currency: string, country: PartyCountry) {
  const per = unitsPer(currency)
  return new Intl.NumberFormat(localeOf(country), {
    style: 'currency',
    currency,
    currencyDisplay: signStyle(currency, country),
    minimumFractionDigits: amount % per === 0 ? 0 : 2,
    maximumFractionDigits: amount % per === 0 ? 0 : 2,
  }).format(amount / per)
}

/** The sign for a currency on its own: "$", "£", "₹", or its code when it has no sign. */
export function currencySign(currency: string, country: PartyCountry) {
  return (
    new Intl.NumberFormat(localeOf(country), { style: 'currency', currency, currencyDisplay: signStyle(currency, country) })
      .formatToParts(0)
      .find((p) => p.type === 'currency')?.value ?? currency
  )
}

export function summarize(all: RsvpRow[]) {
  // Hidden replies (duplicates, mistakes) never count toward anything.
  const rsvps = all.filter((r) => !r.hiddenAt)
  const confirmed = rsvps.filter((r) => r.status === 'going' && !r.waitlisted)
  const maybe = rsvps.filter((r) => r.status === 'maybe')
  return {
    goingParties: confirmed.length,
    goingAdults: confirmed.reduce((s, r) => s + r.adults, 0),
    goingKids: confirmed.reduce((s, r) => s + r.kids, 0),
    maybeParties: maybe.length,
    maybeHeads: maybe.reduce((s, r) => s + r.adults + r.kids, 0),
    declined: rsvps.filter((r) => r.status === 'no').length,
    waitlisted: rsvps.filter((r) => r.waitlisted).length,
    allergies: rsvps
      .filter((r) => r.status !== 'no' && r.allergies?.trim())
      .map((r) => ({ name: r.name, allergies: r.allergies!.trim() })),
    kidsAges: rsvps
      .filter((r) => r.status !== 'no' && r.kids > 0)
      .map((r) => ({ name: r.name, ages: describeKids(r.kidsDetails ?? []) || r.kidsAges?.trim() || '' }))
      .filter((k) => k.ages),
    diets: Object.entries(
      confirmed.reduce<Record<string, number>>((acc, r) => {
        if (r.diet) acc[r.diet] = (acc[r.diet] ?? 0) + r.adults + r.kids
        return acc
      }, {}),
    ).sort((a, b) => b[1] - a[1]),
    boys: confirmed.reduce((s, r) => s + (r.kidsDetails ?? []).filter((k) => k.gender === 'boy').length, 0),
    girls: confirmed.reduce((s, r) => s + (r.kidsDetails ?? []).filter((k) => k.gender === 'girl').length, 0),
  }
}

export type GuestState = 'replied' | 'opened' | 'nudged' | 'waiting'

export function guestState(guest: GuestRow, rsvp: RsvpRow | undefined): GuestState {
  if (rsvp) return 'replied'
  if (guest.openedAt) return 'opened'
  if (guest.nudgedAt) return 'nudged'
  return 'waiting'
}

export function inviteMessage(event: EventRow, link: string, firstName?: string) {
  const when = `${formatDay(event.startsAt, event.timezone, event.country)} at ${formatTime(event.startsAt, event.timezone, event.country)} ${zoneLabel(event.startsAt, event.timezone, event.country)}`
  const hi = firstName ? `Hi ${firstName}! ` : 'Hi! '
  const deadline = event.rsvpDeadline ? ` Please reply by ${formatShortDate(event.rsvpDeadline, event.country)}.` : ''
  return `${hi}You're invited to ${event.title} on ${when}.${deadline} Details and RSVP: ${link}`
}

export function reminderMessage(event: EventRow, link: string, firstName?: string) {
  const hi = firstName ? `Hi ${firstName}, ` : 'Hi, '
  const deadline = event.rsvpDeadline ? ` by ${formatShortDate(event.rsvpDeadline, event.country)}` : ''
  return `${hi}just a friendly nudge about ${event.title}. Could you let us know if you can make it${deadline}? It takes a minute: ${link}`
}

export function groupReminderMessage(event: EventRow, link: string) {
  const deadline = event.rsvpDeadline ? ` by ${formatShortDate(event.rsvpDeadline, event.country)}` : ''
  return `Quick reminder about ${event.title} on ${formatDay(event.startsAt, event.timezone, event.country)}. If you haven't replied yet, please let us know${deadline}. It takes a minute: ${link}`
}

export function dayBeforeMessage(event: EventRow, link: string, firstName?: string) {
  const hi = firstName ? `Hi ${firstName}! ` : 'Hi everyone! '
  const where = event.address || event.locationName
  const place = where ? ` at ${where}` : ''
  return `${hi}See you tomorrow for ${event.title}, ${formatTimeRange(event)}${place}. Details and any updates: ${link}`
}

/** `country` is where a number typed without a calling code belongs: the party's country. */
export function smsHref(phone: string | null, body: string, country: PartyCountry) {
  const full = country ? phoneDigits(phone, country) : ''
  const digits = full ? `+${full}` : (phone ?? '').replace(/[^\d+]/g, '')
  return `sms:${digits}?&body=${encodeURIComponent(body)}`
}

export function whatsappHref(phone: string | null, body: string, country: PartyCountry) {
  // WhatsApp needs the calling code; guests type numbers from their own country without it.
  const digits = phoneDigits(phone, country) || (phone ?? '').replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(body)}`
}

export function newQuestion(): Question {
  return { id: crypto.randomUUID().slice(0, 8), label: '', type: 'text', required: false }
}

export const EVENT_KINDS = {
  birthday: "Kid's birthday at home",
  dinner: 'Dinner party',
  shower: 'Baby shower',
  holiday: 'Holiday gathering',
  games: 'Game night',
  other: 'Something else',
} as const

export type EventKind = keyof typeof EVENT_KINDS
