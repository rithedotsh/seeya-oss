import type { RsvpRow } from '@/lib/db/schema'

type Reply = Pick<RsvpRow, 'status' | 'adults' | 'kids' | 'waitlisted'>

/** "Going, party of 3", the short form used in messages, emails and the My replies page. */
export function replySummary(r: Reply) {
  const party = r.adults + r.kids
  const size = party > 0 ? `, party of ${party}` : ''
  if (r.status === 'no') return "Can't make it"
  if (r.status === 'maybe') return `Maybe${size}`
  return `${r.waitlisted ? 'On the waitlist' : 'Going'}${size}`
}

/** What a guest sends to themselves by text or WhatsApp. */
export function replyToSelf(title: string, when: string, r: Reply, link: string) {
  return `My reply to ${title} (${when}): ${replySummary(r)}. See or change it here: ${link}`
}

const COOKIE = /^rsvp_([0-9a-f]{8})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{4})([0-9a-f]{12})$/

/** The replies this browser remembers: one cookie per party, holding that reply's private token. */
export function savedReplies(jar: { name: string; value: string }[]) {
  return jar.flatMap(({ name, value }) => {
    const id = COOKIE.exec(name)
    return id && value ? [{ eventId: id.slice(1).join('-'), token: value }] : []
  }).slice(0, 100)
}
