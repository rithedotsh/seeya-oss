import { desc, and, eq, isNull } from 'drizzle-orm'
import Link from 'next/link'
import { ChevronRight, Download, MessagesSquare } from 'lucide-react'
import { addReplyByHost } from '@/app/actions/rsvp'
import { hideCommentByHost } from '@/app/actions/comments'
import { AddGuestDialog } from '@/components/add-guest-dialog'
import { RsvpTable } from '@/components/rsvp-list'
import { Button } from '@/components/ui/button'
import { chatOn, unreadForHost } from '@/lib/chat'
import { db } from '@/lib/db'
import { guests, inviteComments, rsvps } from '@/lib/db/schema'
import { timeAgo } from '@/lib/messages'
import { summarize, isRsvpOpen, formatShortDate } from '@/lib/event-utils'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'

// How many invite comments show before "Show more".
const COMMENTS_SHOWN = 3

export default async function EventOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const [replies, guestList, origin, commentRows, unread] = await Promise.all([
    db
      .select()
      .from(rsvps)
      .where(and(eq(rsvps.eventId, id), eq(rsvps.userId, user.id)))
      .orderBy(desc(rsvps.updatedAt)),
    db
      .select({ id: guests.id })
      .from(guests)
      .where(and(eq(guests.eventId, id), eq(guests.userId, user.id))),
    getOrigin(),
    db
      .select()
      .from(inviteComments)
      .where(and(eq(inviteComments.eventId, id), isNull(inviteComments.hiddenAt)))
      .orderBy(desc(inviteComments.createdAt))
      .limit(20),
    unreadForHost(id),
  ])

  const s = summarize(replies)
  const repliedGuestIds = new Set(replies.map((r) => r.guestId).filter(Boolean))
  const waitingOn = guestList.filter((g) => !repliedGuestIds.has(g.id)).length
  const open = isRsvpOpen(event)
  const newMessages = Object.values(unread).reduce((n, c) => n + c, 0)

  const stats = [
    { label: 'Adults coming', value: s.goingAdults },
    { label: 'Kids coming', value: s.goingKids, hint: event.kidsCap ? `of ${event.kidsCap} spots` : undefined },
    { label: 'Maybe', value: s.maybeHeads, hint: `${s.maybeParties} ${s.maybeParties === 1 ? 'family' : 'families'}` },
    { label: 'Can’t make it', value: s.declined },
    // Only shown for parties that already have an old-style guest list.
    ...(guestList.length ? [{ label: 'Waiting on', value: waitingOn, hint: 'from your guest list' }] : []),
  ]

  return (
    <div className="flex flex-col gap-6">
      {!open && (
        <p className="rounded-xl bg-muted px-4 py-3 text-sm">
          {event.status === 'open' && event.rsvpDeadline
            ? `The RSVP deadline (${formatShortDate(event.rsvpDeadline, event.country)}) has passed, so the form is closed. Move the deadline in Edit invite to reopen it.`
            : 'RSVPs are closed. Guests can still see the invite.'}
        </p>
      )}

      <section aria-label="Headcount" className={`grid grid-cols-2 gap-3 ${stats.length === 5 ? 'md:grid-cols-5' : 'md:grid-cols-4'}`}>
        {stats.map((st, i) => (
          <div
            key={st.label}
            className={
              i === 0
                ? 'rounded-xl bg-event p-4 text-primary-foreground'
                : 'rounded-xl bg-card p-4 sticker'
            }
          >
            <p className="font-display text-3xl font-semibold">{st.value}</p>
            <p className="text-sm font-medium">{st.label}</p>
            {st.hint && (
              <p className={i === 0 ? 'text-xs opacity-80' : 'text-xs text-muted-foreground'}>
                {st.hint}
              </p>
            )}
          </div>
        ))}
      </section>

      {(chatOn(event) || newMessages > 0) && (
        <Link href={`/events/${event.id}/chat`} className="press flex items-center gap-3 rounded-xl bg-card p-4 sticker">
          <MessagesSquare className="size-5 shrink-0 text-event" aria-hidden="true" />
          <span className="flex-1 font-semibold">Private messages</span>
          {newMessages > 0 && (
            <span className="rounded-full bg-event px-2.5 py-0.5 text-sm font-bold text-primary-foreground">{newMessages} new</span>
          )}
          <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="flex flex-col gap-3 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">
              Replies <span className="text-muted-foreground">({replies.filter((r) => !r.hiddenAt).length})</span>
            </h2>
            <div className="flex items-center gap-1">
              {replies.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  title="Download every reply as a spreadsheet (CSV)"
                  render={<a href={`/events/${event.id}/export`} download />}
                >
                  <Download aria-hidden="true" />
                  Export
                </Button>
              )}
              <AddGuestDialog action={addReplyByHost.bind(null, event.id)} />
            </div>
          </div>
          <RsvpTable eventId={event.id} country={event.country} rsvps={replies} questions={event.questions} origin={origin} title={event.title} chat={chatOn(event)} unread={unread} />
        </section>

        <aside className="flex flex-col gap-6">
          {commentRows.length > 0 && (
            <section className="flex flex-col gap-3 rounded-xl bg-card p-4 sticker">
              <h2 className="font-semibold">
                Comments on the invite <span className="text-muted-foreground">({commentRows.length})</span>
              </h2>
              <CommentList eventId={event.id} rows={commentRows.slice(0, COMMENTS_SHOWN)} />
              {commentRows.length > COMMENTS_SHOWN && (
                <details className="group">
                  <summary className="cursor-pointer text-sm font-semibold underline-offset-4 group-open:mb-3 hover:underline">
                    Show {commentRows.length - COMMENTS_SHOWN} more
                  </summary>
                  <CommentList eventId={event.id} rows={commentRows.slice(COMMENTS_SHOWN)} />
                </details>
              )}
            </section>
          )}

          {s.kidsAges.length > 0 && (
            <section className="flex flex-col gap-2 rounded-xl bg-card p-4 sticker">
              <h2 className="font-semibold">Kids’ ages</h2>
              {(s.boys > 0 || s.girls > 0) && (
                <p className="text-xs font-semibold text-muted-foreground">
                  {s.boys} {s.boys === 1 ? 'boy' : 'boys'} · {s.girls} {s.girls === 1 ? 'girl' : 'girls'}
                </p>
              )}
              <ul className="flex flex-col gap-1 text-sm">
                {s.kidsAges.map((k) => (
                  <li key={k.name}>
                    <span className="font-medium">{k.name}:</span> {k.ages}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="flex flex-col gap-2 rounded-xl bg-card p-4 sticker">
            <h2 className="font-semibold">Allergies and diets</h2>
            {s.diets.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Diet counts for confirmed guests">
                {s.diets.map(([diet, count]) => (
                  <li key={diet} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
                    {diet} · {count}
                  </li>
                ))}
              </ul>
            )}
            {s.allergies.length === 0 ? (
              <p className="text-sm text-muted-foreground">No allergies reported{s.diets.length ? '' : ' yet'}.</p>
            ) : (
              <ul className="flex flex-col gap-1 text-sm">
                {s.allergies.map((a) => (
                  <li key={a.name}>
                    <span className="font-medium">{a.name}:</span> {a.allergies}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}

function CommentList({
  eventId,
  rows,
}: {
  eventId: string
  rows: { id: string; name: string; body: string; createdAt: Date }[]
}) {
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((c) => (
        <li key={c.id} className="flex flex-col gap-1 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-semibold">{c.name}</span>
            <span className="text-muted-foreground">· {timeAgo(c.createdAt)}</span>
            <form action={hideCommentByHost.bind(null, eventId, c.id)} className="ml-auto">
              <button type="submit" className="text-xs font-semibold text-muted-foreground underline-offset-2 hover:underline">
                Delete
              </button>
            </form>
          </div>
          <p className="leading-relaxed break-words whitespace-pre-line">{c.body}</p>
        </li>
      ))}
    </ul>
  )
}
