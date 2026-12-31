import { desc, and, eq, isNull } from 'drizzle-orm'
import QRCode from 'qrcode'
import { Download } from 'lucide-react'
import { addReplyByHost } from '@/app/actions/rsvp'
import { hideCommentByHost } from '@/app/actions/comments'
import { RsvpTable } from '@/components/rsvp-list'
import { SharePanel } from '@/components/share-panel'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { db } from '@/lib/db'
import { guests, inviteComments, rsvps } from '@/lib/db/schema'
import { timeAgo } from '@/lib/messages'
import {
  summarize,
  inviteMessage,
  isRsvpOpen,
  formatShortDate,
  formatDay,
  formatTimeRange,
  accentOf,
} from '@/lib/event-utils'
import { coverSrc } from '@/lib/invite'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'

export default async function EventOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const [replies, guestList, origin, commentRows] = await Promise.all([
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
  ])

  const s = summarize(replies)
  const repliedGuestIds = new Set(replies.map((r) => r.guestId).filter(Boolean))
  const waitingOn = guestList.filter((g) => !repliedGuestIds.has(g.id)).length
  const link = `${origin}/i/${event.slug}`
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 320 })
  const open = isRsvpOpen(event)
  const accent = accentOf(event.accent)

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
            ? `The RSVP deadline (${formatShortDate(event.rsvpDeadline)}) has passed, so the form is closed. Move the deadline in Edit invite to reopen it.`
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

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">
                Replies <span className="text-muted-foreground">({replies.filter((r) => !r.hiddenAt).length})</span>
              </h2>
              {replies.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  render={<a href={`/events/${event.id}/export`} download />}
                >
                  <Download aria-hidden="true" />
                  Export CSV
                </Button>
              )}
            </div>
            <RsvpTable eventId={event.id} rsvps={replies} questions={event.questions} origin={origin} title={event.title} />
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          {commentRows.length > 0 && (
            <section className="flex flex-col gap-3 rounded-xl bg-card p-4 sticker">
              <h2 className="font-semibold">Comments on the invite</h2>
              <ul className="flex flex-col gap-3">
                {commentRows.map((c) => (
                  <li key={c.id} className="flex flex-col gap-1 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{c.name}</span>
                      <span className="text-muted-foreground">· {timeAgo(c.createdAt)}</span>
                      <form action={hideCommentByHost.bind(null, event.id, c.id)} className="ml-auto">
                        <button type="submit" className="text-xs font-semibold text-muted-foreground underline-offset-2 hover:underline">
                          Delete
                        </button>
                      </form>
                    </div>
                    <p className="leading-relaxed break-words whitespace-pre-line">{c.body}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <form
            action={addReplyByHost.bind(null, event.id)}
            className="flex flex-col gap-4 rounded-xl bg-card p-4 sticker"
          >
            <div className="flex flex-col gap-1">
              <h2 className="font-semibold">Add a guest</h2>
              <p className="text-sm text-muted-foreground">
                Someone said yes on a call or text? Add them here and they count as coming.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="add-name">Name</Label>
              <Input id="add-name" name="name" placeholder="Taylor" required maxLength={80} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="add-adults">Adults</Label>
                <Input id="add-adults" name="adults" type="number" inputMode="numeric" min={0} max={20} defaultValue={2} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="add-kids">Kids</Label>
                <Input id="add-kids" name="kids" type="number" inputMode="numeric" min={0} max={20} defaultValue={0} />
              </div>
            </div>
            <SubmitButton pendingLabel="Adding…">Add as coming</SubmitButton>
          </form>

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
              <p className="text-sm text-muted-foreground">None reported yet.</p>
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

          <SharePanel
            link={link}
            qr={qr}
            message={inviteMessage(event, link)}
          />
        </aside>
      </div>
    </div>
  )
}
