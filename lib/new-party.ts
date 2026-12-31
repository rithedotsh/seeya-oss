import { ACCENTS, EVENT_KINDS, type AccentKey, type EventKind } from '@/lib/event-utils'
import { DEMO_SLUG } from '@/lib/demo'
import { isStarter, type StarterKey } from '@/lib/party-starters'

// Links that open a new party already filled in, and where the person who tapped one came from.
// The same link works for everyone: /sign-up sends hosts who are signed in straight on to /events.

/** Where a new host came from. `guest` marks the ones who were a guest at someone's party first. */
export const PARTY_SOURCES = {
  invite: { label: 'Link at the bottom of an invite', guest: true },
  reply: { label: 'After replying', guest: true },
  game: { label: 'After a game', guest: true },
  album: { label: 'In the photo album', guest: true },
  demo: { label: 'Demo party', guest: false },
  search: { label: 'Search pages', guest: false },
  tools: { label: 'Free party tools', guest: false },
  assistant: { label: 'A link made by an AI assistant', guest: false },
} as const

export type PartySource = keyof typeof PARTY_SOURCES

const has = <T extends object>(o: T, k: unknown): k is keyof T => typeof k === 'string' && Object.hasOwn(o, k)

export const partySource = (raw: unknown): PartySource | null => (has(PARTY_SOURCES, raw) ? raw : null)

/** `start` picks a ready-made party from lib/party-starters.ts. */
export type NewParty = {
  start?: StarterKey
  kind?: EventKind
  theme?: string
  accent?: AccentKey
  title?: string
  /** YYYY-MM-DD and HH:MM, as the date and time boxes want them. */
  date?: string
  time?: string
  /** The words on the invite. */
  description?: string
  from?: PartySource
}

const PARTY_KEYS = ['start', 'kind', 'theme', 'accent', 'title', 'date', 'time', 'description', 'from'] as const
export const MAX_LINK_TITLE = 120
export const MAX_LINK_WORDS = 600

const text = (raw: unknown, max: number) => (typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, max) : undefined)

/** A real calendar day, so "2027-02-31" is dropped. */
export function isDay(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(raw)) return false
  const date = new Date(`${raw}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === raw
}
export const isClock = (raw: unknown): raw is string => typeof raw === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw)

// The sign-up form loads this file in the browser, so it only checks that the name looks right.
// The real list comes with every drawing. Check a theme with isTheme (lib/themes) before using it.
const themeKey = (raw: unknown) =>
  typeof raw === 'string' && raw.length <= 40 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(raw) ? raw : undefined

/** Reads a new party's starting values from a link or a form. Anything unknown is dropped. */
export function readNewParty(raw: { [K in keyof NewParty]?: unknown }): NewParty {
  return {
    start: isStarter(raw.start) ? raw.start : undefined,
    kind: has(EVENT_KINDS, raw.kind) ? raw.kind : undefined,
    theme: themeKey(raw.theme),
    accent: has(ACCENTS, raw.accent) ? raw.accent : undefined,
    title: text(raw.title, MAX_LINK_TITLE),
    date: isDay(raw.date) ? raw.date : undefined,
    time: isClock(raw.time) ? raw.time : undefined,
    description: text(raw.description, MAX_LINK_WORDS),
    from: partySource(raw.from) ?? undefined,
  }
}

export function newPartyHref(party: NewParty) {
  const query = new URLSearchParams()
  for (const key of PARTY_KEYS) if (party[key]) query.set(key, party[key])
  const next = query.size ? `/events?${query}` : '/events'
  return `/sign-up?next=${encodeURIComponent(next)}`
}

/** The source inside a /sign-up `next` path, so it can be saved with the new account. */
export function sourceOfNext(next: string | undefined) {
  return partySource(new URLSearchParams(next?.split('?')[1] ?? '').get('from'))
}

/** Sent with the sign-up request. Only a source name from the list above is ever stored. */
export const SOURCE_HEADER = 'x-seeya-from'

// Invites for parties before this day were already out when the offer was added, so they stay as sent.
const OFFERS_FROM = Date.UTC(2027, 0, 4)

type Party = { slug: string; kind: string; theme: string; accent: string; startsAt: Date }

export const offersOn = (event: Pick<Party, 'startsAt'>) => event.startsAt.getTime() >= OFFERS_FROM

/** The source to record for this party: visits to the public demo aren't real guests. */
export const sourceFor = (event: Pick<Party, 'slug'>, from: PartySource): PartySource =>
  event.slug === DEMO_SLUG ? 'demo' : from

/** "Throw your own" link for a guest: a new party of the same kind with the same look. */
export function offerHref(event: Party, from: PartySource) {
  return offersOn(event) 
    ? newPartyHref(readNewParty({ kind: event.kind, theme: event.theme, accent: event.accent, from: sourceFor(event, from) }))
    : null
}
