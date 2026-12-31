import type { Metadata } from 'next'
import { and, eq, inArray, ne } from 'drizzle-orm'
import { ChevronRight } from 'lucide-react'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { FindReply } from '@/components/invite/find-reply'
import { Logo } from '@/components/logo'
import { guestCanChat, unreadForGuest } from '@/lib/chat'
import { db } from '@/lib/db'
import { events, rsvps } from '@/lib/db/schema'
import { emailConfigured } from '@/lib/email'
import { formatDay, formatTimeRange } from '@/lib/event-utils'
import { replySummary, savedReplies } from '@/lib/replies'

export const metadata: Metadata = {
  title: 'My replies · seeya',
  description: 'Every party you replied to on this device.',
  robots: { index: false, follow: false },
}

export default async function RepliesPage() {
  const saved = savedReplies((await cookies()).getAll())
  const tokenOf = new Map(saved.map((s) => [s.eventId, s.token]))
  const rows = saved.length
    ? await db
        .select({ event: events, reply: rsvps })
        .from(rsvps)
        .innerJoin(events, eq(events.id, rsvps.eventId))
        .where(and(inArray(rsvps.editToken, saved.map((s) => s.token)), ne(events.status, 'archived')))
    : []
  const mine = rows.filter(({ event, reply }) => tokenOf.get(event.id) === reply.editToken)
  const unread = await unreadForGuest(mine.filter((r) => guestCanChat(r.event, r.reply)).map((r) => r.reply.id))
  // A party stays under "Coming up" until well after it ends.
  const cutoff = new Date().getTime() - 12 * 3_600_000
  const ends = (e: (typeof mine)[number]['event']) => (e.endsAt ?? e.startsAt).getTime()
  const upcoming = mine.filter((r) => ends(r.event) >= cutoff).sort((a, b) => +a.event.startsAt - +b.event.startsAt)
  const past = mine.filter((r) => ends(r.event) < cutoff).sort((a, b) => +b.event.startsAt - +a.event.startsAt)

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 pt-safe-6 pb-safe-10">
      <Logo className="self-start" />
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight">My replies</h1>
        <p className="leading-relaxed text-muted-foreground">
          {mine.length ? 'Tap a party to see the details or change your reply.' : 'No replies on this device yet.'}
        </p>
      </div>
      <Replies title="Coming up" rows={upcoming} unread={unread} />
      <Replies title="Past parties" rows={past} unread={unread} />
      <section className="flex flex-col gap-3 rounded-2xl bg-card p-5 sticker">
        <h2 className="font-display text-xl font-extrabold">{mine.length ? 'Missing one?' : 'Replied on another phone?'}</h2>
        {emailConfigured() ? (
          <FindReply />
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">Ask the host to send you your reply link.</p>
        )}
      </section>
    </main>
  )
}

function Replies({
  title,
  rows,
  unread,
}: {
  title: string
  rows: { event: typeof events.$inferSelect; reply: typeof rsvps.$inferSelect }[]
  /** Reply ids with a new message from the host. */
  unread: Set<string>
}) {
  if (rows.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-extrabold">{title}</h2>
      <ul className="flex flex-col gap-3">
        {rows.map(({ event, reply }) => (
          <li key={event.id}>
            <Link href={`/i/${event.slug}${unread.has(reply.id) ? '#chat' : ''}`} className="press flex items-center gap-3 rounded-2xl bg-card p-4 sticker-sm">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-bold">{event.title}</span>
                <span className="text-sm text-muted-foreground">
                  {formatDay(event.startsAt, event.timezone, event.country)} · {formatTimeRange(event)}
                </span>
                <span className="text-sm font-semibold">{replySummary(reply)}</span>
                {unread.has(reply.id) && <span className="text-sm font-bold text-primary">New message from the host</span>}
              </span>
              <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
