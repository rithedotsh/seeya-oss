import { and, asc, eq } from 'drizzle-orm'
import { Trash2 } from 'lucide-react'
import { addGuest, deleteGuest } from '@/app/actions/planning'
import { ConfirmAction } from '@/components/confirm-action'
import { GuestNudge } from '@/components/guest-nudge'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { countryOf } from '@/lib/countries'
import { db } from '@/lib/db'
import { guests, rsvps } from '@/lib/db/schema'
import { NudgeQueue, type NudgeItem } from '@/components/nudge-queue'
import {
  dayBeforeMessage,
  groupReminderMessage,
  guestState,
  inviteMessage,
  reminderMessage,
  type GuestState,
} from '@/lib/event-utils'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Guest list' }

const STATE_LABEL: Record<GuestState, { label: string; className: string }> = {
  replied: { label: 'Replied', className: 'bg-event-soft text-foreground' },
  opened: { label: 'Opened, no reply', className: 'bg-muted text-foreground' },
  nudged: { label: 'Nudged', className: 'bg-muted text-foreground' },
  waiting: { label: 'Not opened', className: 'bg-muted text-muted-foreground' },
}

export default async function GuestsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const [list, replies, origin] = await Promise.all([
    db
      .select()
      .from(guests)
      .where(and(eq(guests.eventId, id), eq(guests.userId, user.id)))
      .orderBy(asc(guests.name)),
    db
      .select()
      .from(rsvps)
      .where(and(eq(rsvps.eventId, id), eq(rsvps.userId, user.id))),
    getOrigin(),
  ])
  const byGuest = new Map(replies.filter((r) => r.guestId).map((r) => [r.guestId!, r]))
  const rows = list.map((g) => ({ guest: g, rsvp: byGuest.get(g.id), state: guestState(g, byGuest.get(g.id)) }))
  const pending = rows.filter((r) => r.state !== 'replied')
  const expected = list.reduce((s, g) => s + g.expectedAdults + g.expectedKids, 0)
  const publicLink = `${origin}/i/${event.slug}`
  const firstName = (name: string) => name.split(/\s|&/)[0]
  const chaseItems: NudgeItem[] = pending.map(({ guest, state }) => {
    const link = `${origin}/i/${event.slug}?g=${guest.token}`
    return {
      id: guest.id,
      guestId: guest.id,
      name: guest.name,
      phone: guest.phone,
      message:
        state === 'waiting'
          ? inviteMessage(event, link, firstName(guest.name))
          : reminderMessage(event, link, firstName(guest.name)),
    }
  })
  const guestPhone = new Map(list.map((g) => [g.id, g.phone]))
  const attendingItems: NudgeItem[] = replies
    .filter((r) => r.status !== 'no' && !r.waitlisted && !r.hiddenAt)
    .map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone || (r.guestId ? (guestPhone.get(r.guestId) ?? null) : null),
      message: dayBeforeMessage(event, publicLink, firstName(r.name)),
    }))

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="flex flex-col gap-3 lg:col-span-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">
            {list.length} {list.length === 1 ? 'family' : 'families'} invited
          </h2>
          <p className="text-sm text-muted-foreground">
            {pending.length} still to reply · about {expected} people expected
          </p>
        </div>
        {rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center leading-relaxed text-muted-foreground">
            Add the people you are inviting. Each one gets a personal link, so you can see who
            opened it and nudge anyone who has not replied.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl bg-card sticker">
            {rows.map(({ guest, rsvp, state }) => {
              const link = `${origin}/i/${event.slug}?g=${guest.token}`
              const first = guest.name.split(/\s|&/)[0]
              const st = STATE_LABEL[state]
              return (
                <li key={guest.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{guest.name}</span>
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', st.className)}>
                        {rsvp
                          ? rsvp.status === 'going'
                            ? `Going · ${rsvp.adults + rsvp.kids}`
                            : rsvp.status === 'maybe'
                              ? 'Maybe'
                              : 'Not coming'
                          : st.label}
                      </span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {[guest.groupName, guest.phone].filter(Boolean).join(' · ') || 'No phone saved'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <GuestNudge
                      eventId={event.id}
                      guestId={guest.id}
                      phone={guest.phone}
                      country={event.country}
                      link={link}
                      message={
                        state === 'waiting'
                          ? inviteMessage(event, link, first)
                          : reminderMessage(event, link, first)
                      }
                      replied={state === 'replied'}
                    />
                    <ConfirmAction
                      action={deleteGuest.bind(null, event.id, guest.id)}
                      title={`Remove ${guest.name} from your guest list?`}
                      body={
                        state === 'replied'
                          ? 'Their RSVP reply stays on the Replies page. This only removes them from this list.'
                          : 'This removes them from your guest list. You can add them again later.'
                      }
                      confirmLabel="Remove guest"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${guest.name}`}
                    >
                      <Trash2 aria-hidden="true" />
                    </ConfirmAction>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <aside className="flex flex-col gap-6">
        <NudgeQueue
          eventId={event.id}
          country={event.country}
          title="Chase replies"
          description="Opens WhatsApp with a friendly reminder already written. You just hit send, from your own number."
          groupLabel="Remind a group chat"
          groupMessage={groupReminderMessage(event, publicLink)}
          items={chaseItems}
          empty="Everyone on your list has replied."
        />
        <NudgeQueue
          eventId={event.id}
          country={event.country}
          title="Day-before reminder"
          description="Send this the day before to everyone who said yes or maybe, with the time and place."
          groupLabel="Send to a group chat"
          groupMessage={dayBeforeMessage(event, publicLink)}
          items={attendingItems}
          empty="Nobody has said yes yet."
        />
        <form
          action={addGuest.bind(null, event.id)}
          className="flex flex-col gap-4 rounded-xl bg-card p-4 sticker"
        >
          <h2 className="font-semibold">Add a family</h2>
          <div className="flex flex-col gap-2">
            <Label htmlFor="g-name">Name</Label>
            <Input id="g-name" name="name" placeholder="Sam & Alex" required maxLength={80} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="g-phone">Phone (for texts)</Label>
            <Input id="g-phone" name="phone" type="tel" placeholder={event.country && event.country !== 'US' ? `+${countryOf(event.country).dial} …` : '+1 555 123 4567'} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="g-group">Group</Label>
            <Input id="g-group" name="groupName" placeholder="School friends" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="g-adults">Adults</Label>
              <Input id="g-adults" name="expectedAdults" type="number" min={0} max={20} defaultValue={2} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="g-kids">Kids</Label>
              <Input id="g-kids" name="expectedKids" type="number" min={0} max={20} defaultValue={1} />
            </div>
          </div>
          <SubmitButton pendingLabel="Adding…">Add to list</SubmitButton>
        </form>
      </aside>
    </div>
  )
}
