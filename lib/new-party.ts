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
} as const

export type PartySource = keyof typeof PARTY_SOURCES

const has = <T extends object>(o: T, k: unknown): k is keyof T => typeof k === 'string' && Object.hasOwn(o, k)

export const partySource = (raw: unknown): PartySource | null => (has(PARTY_SOURCES, raw) ? raw : null)

/** `start` picks a ready-made party from lib/party-starters.ts. */
export type NewParty = { start?: StarterKey; kind?: EventKind; theme?: string; accent?: AccentKey; from?: PartySource }

// The sign-up form loads this file in the browser, so it only checks that the name looks right.
// The real list comes with every drawing. Check a theme with isTheme (lib/themes) before using it.
const themeKey = (raw: unknown) =>
  typeof raw === 'string' && raw.length <= 40 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(raw) ? raw : undefined

/** Reads a new party's starting values from a link or a form. Anything unknown is dropped. */
export function readNewParty(raw: { start?: unknown; kind?: unknown; theme?: unknown; accent?: unknown; from?: unknown }): NewParty {
  return {
    start: isStarter(raw.start) ? raw.start : undefined,
    kind: has(EVENT_KINDS, raw.kind) ? raw.kind : undefined,
    theme: themeKey(raw.theme),
    accent: has(ACCENTS, raw.accent) ? raw.accent : undefined,
    from: partySource(raw.from) ?? undefined,
  }
}

export function newPartyHref(party: NewParty) {
  const query = new URLSearchParams()
  for (const key of ['start', 'kind', 'theme', 'accent', 'from'] as const) if (party[key]) query.set(key, party[key])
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
  return offersOn(event) ? newPartyHref(readNewParty({ ...event, from: sourceFor(event, from) })) : null
}
