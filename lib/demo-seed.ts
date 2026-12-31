import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { events, gifts, inviteComments, rsvps, user } from '@/lib/db/schema'
import { DEMO_SLUG, DEMO_USER_ID } from '@/lib/demo'
import { zonedToUtc } from '@/lib/event-utils'
import { makeToken } from '@/lib/form'

// Sample data for the public demo party. Everything here is made up. Visitors can reply and
// comment; the daily reset (app/api/cron/demo) wipes their replies and puts this back.

const DAY = 24 * 3_600_000

const GUESTS: { name: string; status: 'going' | 'maybe' | 'no'; adults: number; kids: number; diet?: string; note?: string }[] = [
  { name: 'Nina Patel', status: 'going', adults: 2, kids: 1, diet: 'Vegetarian' },
  { name: 'Marcus Lee', status: 'going', adults: 1, kids: 0, note: 'Bringing my speaker!' },
  { name: 'The Okafor Family', status: 'going', adults: 2, kids: 2 },
  { name: 'Sofia Alvarez', status: 'going', adults: 2, kids: 0, diet: 'Vegan' },
  { name: 'Jordan Kim', status: 'going', adults: 1, kids: 0 },
  { name: 'Hannah Becker', status: 'going', adults: 2, kids: 1 },
  { name: 'Leo Rossi', status: 'maybe', adults: 1, kids: 0 },
  { name: 'Aisha Khan', status: 'going', adults: 1, kids: 0, diet: 'Halal' },
  { name: 'Tom Nguyen', status: 'going', adults: 2, kids: 0 },
  { name: 'Grace Park', status: 'maybe', adults: 2, kids: 2 },
  { name: 'Diego Santos', status: 'no', adults: 0, kids: 0, note: 'Out of town, have the best time!' },
  { name: 'Emma Wilson', status: 'going', adults: 1, kids: 0 },
]

const COMMENTS: { name: string; body: string; byHost?: boolean; hoursAgo: number }[] = [
  { name: 'Maya', body: 'So happy so many of you can make it! Dress code is "whatever makes you dance".', byHost: true, hoursAgo: 30 },
  { name: 'Marcus Lee', body: 'Bringing the speaker and a very questionable playlist.', hoursAgo: 26 },
  { name: 'Nina Patel', body: 'Is there parking nearby? Coming with a stroller.', hoursAgo: 20 },
  { name: 'Maya', body: 'Yes! Street parking on Elm, and the building has an elevator.', byHost: true, hoursAgo: 19 },
  { name: 'Sofia Alvarez', body: "Can't wait! I'll bring my famous guac.", hoursAgo: 6 },
]

const GIFTS = ['Vinyl record (anything 70s)', 'Board game for game night', 'Plant for the balcony', 'A good bottle of olive oil']

/** True when the demo party is missing or still holds an older version of the sample data. */
export async function demoNeedsSeed() {
  const [demo] = await db.select({ id: events.id, userId: events.userId }).from(events).where(eq(events.slug, DEMO_SLUG)).limit(1)
  if (!demo) return true
  if (demo.userId !== DEMO_USER_ID) return false
  const [seeded] = await db
    .select({ id: rsvps.id })
    .from(rsvps)
    .where(and(eq(rsvps.eventId, demo.id), eq(rsvps.name, GUESTS[0].name)))
    .limit(1)
  return !seeded
}

/** Creates the demo party if it's missing, or resets it to the sample data. */
export async function resetDemo(now = new Date()) {
  await db
    .insert(user)
    .values({ id: DEMO_USER_ID, name: 'Seeya Demo', email: 'demo@seeya.invalid', emailVerified: false })
    .onConflictDoNothing()

  // Always about ten days out, at 7pm New York time, so the countdown stays exciting.
  const day = new Date(now.getTime() + 10 * DAY)
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(day)
  const startsAt = zonedToUtc(ymd, '19:00', 'America/New_York')
  const endsAt = new Date(startsAt.getTime() + 5 * 3_600_000)

  const values = {
    userId: DEMO_USER_ID,
    title: "Maya's 30th Rooftop Party",
    kind: 'birthday',
    hostName: 'Maya',
    startsAt,
    endsAt,
    timezone: 'America/New_York',
    locationName: 'The Rooftop at Elm Street',
    address: '123 Elm Street, Brooklyn, NY',
    hideAddress: false,
    description:
      "Thirty! Come celebrate with tacos, a DJ, and the best sunset view in the city. Kids welcome until 9.\n\nThis is a demo party. Reply, comment and look around: everything resets every day.",
    announcement: null,
    announcementAt: null,
    giftMode: 'wishlist',
    giftNote: 'Your company is plenty, but if you insist:',
    rsvpDeadline: null,
    kidsCap: null,
    accent: 'tangerine',
    theme: 'balloons',
    questions: [],
    photos: [],
    status: 'open',
    showGuests: true,
    comments: true,
    emailGuests: false,
    guestChat: false,
    updatedAt: now,
  }

  const [existing] = await db
    .select({ id: events.id, userId: events.userId })
    .from(events)
    .where(eq(events.slug, DEMO_SLUG))
    .limit(1)
  // Never touch a real party that happens to use the demo's link.
  if (existing && existing.userId !== DEMO_USER_ID) return
  let eventId: string
  if (existing) {
    eventId = existing.id
    await db.update(events).set(values).where(eq(events.id, eventId))
    await Promise.all([
      db.delete(rsvps).where(eq(rsvps.eventId, eventId)),
      db.delete(inviteComments).where(eq(inviteComments.eventId, eventId)),
      db.delete(gifts).where(eq(gifts.eventId, eventId)),
    ])
  } else {
    const [created] = await db
      .insert(events)
      .values({ ...values, slug: DEMO_SLUG })
      .onConflictDoNothing()
      .returning({ id: events.id })
    if (!created) return
    eventId = created.id
  }

  await db.insert(rsvps).values(
    GUESTS.map((g, i) => ({
      userId: DEMO_USER_ID,
      eventId,
      editToken: makeToken(18),
      name: g.name,
      status: g.status,
      adults: g.adults,
      kids: g.kids,
      diet: g.diet ?? null,
      note: g.note ?? null,
      createdAt: new Date(now.getTime() - (GUESTS.length - i) * 3 * 3_600_000),
      updatedAt: new Date(now.getTime() - (GUESTS.length - i) * 3 * 3_600_000),
    })),
  )
  await db.insert(inviteComments).values(
    COMMENTS.map((c) => ({
      eventId,
      name: c.name,
      body: c.body,
      byHost: !!c.byHost,
      ownerKey: 'demo-seed',
      createdAt: new Date(now.getTime() - c.hoursAgo * 3_600_000),
    })),
  )
  await db.insert(gifts).values(GIFTS.map((title) => ({ userId: DEMO_USER_ID, eventId, title })))
}
