import { createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq, gt, inArray, isNotNull, isNull, lt, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { albumItems, albums, events, rsvps, type EventRow } from '@/lib/db/schema'
import { DEMO_SLUG } from '@/lib/demo'
import { emailConfigured, sendEmail, simpleEmail } from '@/lib/email'
import { formatDay, formatTimeRange, isMapsLink } from '@/lib/event-utils'
import { firstNameOf } from '@/lib/messages'
import { siteUrl } from '@/lib/site-url'

// Emails to guests who chose to leave their address when they replied. Each guest gets at most
// one reminder and one "album is up" email per party, and every email can unsubscribe them.
// Both run from the daily guest cron (app/api/cron/guests).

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
    const when = `${formatDay(event.startsAt, event.timezone)}, ${formatTimeRange(event)}`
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
