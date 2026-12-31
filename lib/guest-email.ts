import { createHmac, timingSafeEqual } from 'node:crypto'
import { and, desc, eq, gt, inArray, isNotNull, isNull, lt, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { albumItems, albums, events, rsvps, type EventRow, type RsvpRow } from '@/lib/db/schema'
import { DEMO_SLUG } from '@/lib/demo'
import { emailConfigured, sendEmail, simpleEmail } from '@/lib/email'
import { formatDay, formatTimeRange, isMapsLink } from '@/lib/event-utils'
import { firstNameOf } from '@/lib/messages'
import { allow } from '@/lib/rate-limit'
import { replySummary } from '@/lib/replies'
import { siteUrl } from '@/lib/site-url'

// Emails to guests who chose to leave their address when they replied. Each guest gets at most
// one reminder and one "album is up" email per party, from the daily guest cron
// (app/api/cron/guests). They also get a copy of their reply when they add their address, and
// their reply links when they ask for them, and a note when the host writes to them. Every email can unsubscribe them.

const HOUR = 3_600_000
// Caps per run, so a party with thousands of scripted replies can't turn Seeya into a mailer.
const MAX_PER_EVENT = 300
const MAX_PER_RUN = 2000

function secret() {
  return process.env.BETTER_AUTH_SECRET || process.env.CRON_SECRET || 'seeya-dev-secret'
}

export function unsubscribeSig(rsvpId: string) {
  return createHmac('sha256', secret()).update(`unsubscribe:${rsvpId}`).digest('base64url').slice(0, 24)
}

export function validUnsubscribe(rsvpId: string, sig: string) {
  const expected = unsubscribeSig(rsvpId)
  return sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
}

function origin() {
  return siteUrl() ?? 'http://localhost:3000'
}

type Recipient = { id: string; name: string; email: string; editToken: string }

async function deliver(
  event: EventRow,
  list: Recipient[],
  build: (r: Recipient, unsubscribeUrl: string) => { subject: string; text: string; html: string },
) {
  let sent = 0
  for (const r of list) {
    const unsubscribeUrl = `${origin()}/u/${r.id}/${unsubscribeSig(r.id)}`
    const message = build(r, unsubscribeUrl)
    try {
      const ok = await sendEmail({
        to: r.email,
        ...message,
        headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      })
      if (ok) sent++
    } catch (error) {
      console.error('Guest email failed:', event.id, error)
    }
  }
  return sent
}

/** Caps on emails anyone can trigger from a form, so Seeya can't be used to flood an inbox. */
export function mayEmailGuest(email: string, ip: string) {
  return allow([`mail:to:${email}`, 4, 86400], [`mail:ip:${ip}`, 30, 86400], ['mail:all', 500, 86400])
}

/** Can this party send its guests email at all? The host can switch it off. */
export function guestEmailOn(event: Pick<EventRow, 'slug' | 'emailGuests'>) {
  return event.emailGuests && emailConfigured() && event.slug !== DEMO_SLUG
}

/** A copy of the guest's reply, with their private link to see or change it. */
export async function sendReplyCopy(event: EventRow, r: Recipient & Pick<RsvpRow, 'status' | 'adults' | 'kids' | 'waitlisted'>) {
  return deliver(event, [r], (_, unsubscribeUrl) => ({
    subject: `Your reply to ${event.title}`,
    ...simpleEmail({
      greeting: `Hi ${firstNameOf(r.name)},`,
      lines: [
        `Here's your reply to ${event.title}: ${replySummary(r)}.`,
        `When: ${formatDay(event.startsAt, event.timezone, event.country)}, ${formatTimeRange(event)}`,
        'Keep this email. The button opens your reply on any phone or computer, so you can check the details or change it.',
      ],
      button: { label: 'See or change my reply', url: `${origin()}/r/${r.editToken}` },
      footer: `This link is only for you. You're getting this because this email was added to a reply to ${event.title}.`,
      unsubscribeUrl,
    }),
  }))
}

/**
 * "The host wrote to you". It never quotes the message, so a stranger can't use a made-up party
 * to put their own words in someone's inbox.
 */
export async function sendChatNote(event: EventRow, r: Recipient) {
  const host = event.hostName || 'The host'
  return deliver(event, [r], (_, unsubscribeUrl) => ({
    subject: `New message about ${event.title}`,
    ...simpleEmail({
      greeting: `Hi ${firstNameOf(r.name)},`,
      lines: [`${host} sent you a private message about ${event.title}.`],
      button: { label: 'Read and answer', url: `${origin()}/r/${r.editToken}` },
      footer: `This link is only for you. You're getting this because this email was added to a reply to ${event.title}.`,
      unsubscribeUrl,
    }),
  }))
}

/**
 * "Find my reply": sends every reply link saved under this address to that address. The page
 * never says whether anything was found, and the links only ever go to the inbox itself.
 */
export async function sendReplyLinks(email: string, now = new Date()) {
  const rows = await db
    .select({ event: events, reply: rsvps })
    .from(rsvps)
    .innerJoin(events, eq(events.id, rsvps.eventId))
    .where(
      and(
        sql`lower(${rsvps.email}) = ${email}`,
        eq(rsvps.emailOptOut, false),
        eq(events.emailGuests, true),
        ne(events.status, 'archived'),
        ne(events.slug, DEMO_SLUG),
        gt(events.startsAt, new Date(now.getTime() - 60 * 24 * HOUR)),
      ),
    )
    .orderBy(desc(events.startsAt))
    .limit(20)
  if (rows.length === 0) return 0
  const [first, ...rest] = rows.map(({ event, reply }) => ({
    label: `${event.title}, ${formatDay(event.startsAt, event.timezone, event.country)} (${replySummary(reply)})`,
    url: `${origin()}/r/${reply.editToken}`,
  }))
  const { event, reply } = rows[0]
  return deliver(event, [{ ...reply, email }], (_, unsubscribeUrl) => ({
    subject: rest.length ? 'Your party replies' : `Your reply to ${event.title}`,
    ...simpleEmail({
      greeting: `Hi ${firstNameOf(reply.name)},`,
      lines: ['You asked for a way back to your reply. Each link opens it on this device, so you can check or change it.'],
      button: first,
      links: rest,
      footer: "These links are only for you. If you didn't ask for this email, you can ignore it.",
      unsubscribeUrl,
    }),
  }))
}

/** The day-before reminder, for parties that start 12 to 36 hours from now. */
export async function sendReminders(now = new Date()) {
  if (!emailConfigured()) return { events: 0, sent: 0, skipped: 'email off' }
  const upcoming = await db
    .select()
    .from(events)
    .where(
      and(
        eq(events.emailGuests, true),
        ne(events.status, 'archived'),
        ne(events.slug, DEMO_SLUG),
        gt(events.startsAt, new Date(now.getTime() + 12 * HOUR)),
        lt(events.startsAt, new Date(now.getTime() + 36 * HOUR)),
      ),
    )
  let sent = 0
  for (const event of upcoming) {
    if (sent >= MAX_PER_RUN) break
    // Claim the rows first, so a retried or overlapping run never sends twice.
    const list = await db
      .update(rsvps)
      .set({ remindedAt: now })
      .where(
        inArray(
          rsvps.id,
          db
            .select({ id: rsvps.id })
            .from(rsvps)
            .where(
              and(
                eq(rsvps.eventId, event.id),
                inArray(rsvps.status, ['going', 'maybe']),
                isNull(rsvps.hiddenAt),
                isNotNull(rsvps.email),
                eq(rsvps.emailOptOut, false),
                isNull(rsvps.remindedAt),
              ),
            )
            .limit(Math.min(MAX_PER_EVENT, MAX_PER_RUN - sent)),
        ),
      )
      .returning({ id: rsvps.id, name: rsvps.name, email: rsvps.email, editToken: rsvps.editToken })
    const when = `${formatDay(event.startsAt, event.timezone, event.country)}, ${formatTimeRange(event)}`
    const place = event.address && !isMapsLink(event.address) ? event.address : event.locationName
    sent += await deliver(event, list as Recipient[], (r, unsubscribeUrl) => ({
      subject: `Tomorrow: ${event.title}`,
      ...simpleEmail({
        greeting: `Hi ${firstNameOf(r.name)},`,
        lines: [
          `Just a reminder that ${event.title} is tomorrow.`,
          `When: ${when}`,
          ...(place ? [`Where: ${place}`] : []),
          'Plans changed? You can update your reply from the invite.',
        ],
        button: { label: 'See the invite', url: `${origin()}/r/${r.editToken}` },
        footer: `You're getting this because you added your email when you replied to ${event.title}.`,
        unsubscribeUrl,
      }),
    }))
  }
  return { events: upcoming.length, sent }
}

/** "The album is up": once a party has ended (8 hours to 7 days ago) and has photos in its album. */
export async function sendAlbumEmails(now = new Date()) {
  if (!emailConfigured()) return { events: 0, sent: 0, skipped: 'email off' }
  const ended = sql`coalesce(${events.endsAt}, ${events.startsAt} + interval '4 hours')`
  const rows = await db
    .select({ event: events, album: albums })
    .from(events)
    .innerJoin(albums, eq(albums.eventId, events.id))
    .where(
      and(
        eq(events.emailGuests, true),
        ne(events.status, 'archived'),
        ne(events.slug, DEMO_SLUG),
        eq(albums.enabled, true),
        sql`${ended} < ${new Date(now.getTime() - 8 * HOUR)}`,
        sql`${ended} > ${new Date(now.getTime() - 7 * 24 * HOUR)}`,
        sql`exists (select 1 from ${albumItems} where ${albumItems.albumId} = ${albums.id} and ${albumItems.status} = 'live')`,
      ),
    )
  let sent = 0
  for (const { event, album } of rows) {
    if (sent >= MAX_PER_RUN) break
    const [{ photos }] = await db
      .select({ photos: sql<number>`count(*)::int` })
      .from(albumItems)
      .where(and(eq(albumItems.albumId, album.id), eq(albumItems.status, 'live')))
    const list = await db
      .update(rsvps)
      .set({ albumMailedAt: now })
      .where(
        inArray(
          rsvps.id,
          db
            .select({ id: rsvps.id })
            .from(rsvps)
            .where(
              and(
                eq(rsvps.eventId, event.id),
                eq(rsvps.status, 'going'),
                isNull(rsvps.hiddenAt),
                isNotNull(rsvps.email),
                eq(rsvps.emailOptOut, false),
                isNull(rsvps.albumMailedAt),
              ),
            )
            .limit(Math.min(MAX_PER_EVENT, MAX_PER_RUN - sent)),
        ),
      )
      .returning({ id: rsvps.id, name: rsvps.name, email: rsvps.email, editToken: rsvps.editToken })
    sent += await deliver(event, list as Recipient[], (r, unsubscribeUrl) => ({
      subject: `The photos from ${event.title} are up`,
      ...simpleEmail({
        greeting: `Hi ${firstNameOf(r.name)},`,
        lines: [
          `Thanks for coming to ${event.title}! The shared album has ${photos} ${photos === 1 ? 'photo' : 'photos and videos'} so far.`,
          'Have a look, download your favourites, and add any you took.',
          `The album password is ${album.pin}`,
        ],
        button: { label: 'Open the album', url: `${origin()}/a/${album.token}` },
        footer: `You're getting this because you added your email when you replied to ${event.title}.`,
        unsubscribeUrl,
      }),
    }))
  }
  return { events: rows.length, sent }
}
