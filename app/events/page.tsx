import Link from 'next/link'
import { listEvents } from '@/app/actions/events'
import { InstallHint } from '@/components/install-hint'
import { NewEventForm } from '@/components/new-event-form'
import { PushToggle } from '@/components/push-toggle'
import { unreadByEvent } from '@/lib/chat'
import { getUserId } from '@/lib/session'
import { vapidPublicKey } from '@/lib/push'
import { readNewParty } from '@/lib/new-party'
import { isTheme } from '@/lib/themes'
import { accentOf, formatDay, formatTime } from '@/lib/event-utils'

export const metadata = { title: 'Your events' }

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; theme?: string; accent?: string; from?: string }>
}) {
  const [all, unread, query] = await Promise.all([listEvents(), getUserId().then(unreadByEvent), searchParams])
  const start = readNewParty(query)
  if (start.theme && !isTheme(start.theme)) start.theme = undefined
  const now = Date.now()
  const upcoming = all
    .filter((e) => e.startsAt.getTime() >= now - 86_400_000 && e.status !== 'archived')
    .reverse()
  const past = all.filter((e) => !upcoming.includes(e))

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 pt-6 pb-safe-10">
      <InstallHint />
      <PushToggle publicKey={vapidPublicKey()} />
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-5xl leading-none font-extrabold tracking-tight">
            Your{' '}
            <span className="inline-block -rotate-2 rounded-2xl bg-pop px-2">parties</span>
          </h1>
          <p className="text-lg">What are we celebrating next?</p>
        </div>
        <NewEventForm pastEvents={all.map((e) => ({ id: e.id, title: e.title }))} start={start} />
      </section>

      <EventList
        title="Coming up"
        items={upcoming}
        unread={unread}
        empty="Nothing on the calendar yet. Your first party starts above."
      />
      {past.length > 0 && <EventList title="Past and archived" items={past} unread={unread} />}
    </main>
  )
}

function EventList({
  title,
  items,
  unread,
  empty,
}: {
  title: string
  items: Awaited<ReturnType<typeof listEvents>>
  /** Unread private messages by party id. */
  unread: Map<string, number>
  empty?: string
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-2xl font-extrabold">{title}</h2>
      {items.length === 0 ? (
        <p className="rounded-3xl border-2 border-dashed border-foreground/40 p-6 text-center font-medium">
          {empty}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((e, i) => {
            const accent = accentOf(e.accent)
            return (
              <li key={e.id}>
                <Link
                  href={`/events/${e.id}`}
                  className={`press flex items-stretch overflow-hidden rounded-3xl bg-card sticker ${i % 2 ? 'sm:rotate-[0.6deg]' : 'sm:-rotate-[0.6deg]'}`}
                >
                  <span
                    className="flex w-20 shrink-0 flex-col items-center justify-center gap-0.5 border-r-2 border-foreground py-4 font-display text-primary-foreground"
                    style={{ backgroundColor: accent.color }}
                  >
                    <span className="text-xs font-bold uppercase">
                      {new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: e.timezone }).format(
                        e.startsAt,
                      )}
                    </span>
                    <span className="text-4xl leading-none font-extrabold">
                      {new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: e.timezone }).format(
                        e.startsAt,
                      )}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-col justify-center gap-1 p-4">
                    <span className="truncate font-display text-lg font-extrabold">{e.title}</span>
                    <span className="text-sm text-muted-foreground">
                      {formatDay(e.startsAt, e.timezone, e.country)} · {formatTime(e.startsAt, e.timezone, e.country)}
                    </span>
                    {unread.has(e.id) && (
                      <span className="self-start rounded-full bg-pop px-2.5 py-0.5 text-xs font-bold">
                        {unread.get(e.id)} new {unread.get(e.id) === 1 ? 'message' : 'messages'}
                      </span>
                    )}
                    {e.status !== 'open' && (
                      <span className="text-xs font-medium text-muted-foreground uppercase">
                        {e.status === 'closed' ? 'RSVPs closed' : 'Archived'}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
