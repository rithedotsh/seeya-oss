import { and, eq, isNull, ne } from 'drizzle-orm'
import { LiveUpdateForm } from '@/components/live-update-form'
import { MessageComposer, type Recipient } from '@/components/message-composer'
import { db } from '@/lib/db'
import { gifts, guests, rsvps } from '@/lib/db/schema'
import { todayInZone } from '@/lib/event-utils'
import { messageTemplates, timeAgo, type MessageKind } from '@/lib/messages'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'

export const metadata = { title: 'Messages' }

function dayInZone(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

export default async function MessagesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const [replies, guestList, giftList, origin] = await Promise.all([
    db
      .select()
      .from(rsvps)
      .where(and(eq(rsvps.eventId, id), eq(rsvps.userId, user.id), ne(rsvps.status, 'no'), isNull(rsvps.hiddenAt))),
    db
      .select({ id: guests.id, phone: guests.phone })
      .from(guests)
      .where(and(eq(guests.eventId, id), eq(guests.userId, user.id))),
    db
      .select({ title: gifts.title, claimedBy: gifts.claimedByRsvpId })
      .from(gifts)
      .where(and(eq(gifts.eventId, id), eq(gifts.userId, user.id))),
    getOrigin(),
  ])

  const guestPhone = new Map(guestList.map((g) => [g.id, g.phone]))
  const giftBy = new Map<string, string[]>()
  for (const g of giftList) {
    if (!g.claimedBy) continue
    giftBy.set(g.claimedBy, [...(giftBy.get(g.claimedBy) ?? []), g.title])
  }

  const recipients: Recipient[] = replies
    .map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone || (r.guestId ? (guestPhone.get(r.guestId) ?? null) : null),
      status: r.status as 'going' | 'maybe',
      thanked: Boolean(r.thankedAt),
      gift: giftBy.get(r.id)?.join(' and ') ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name))

  const today = todayInZone(event.timezone)
  const eventDay = dayInZone(event.startsAt, event.timezone)
  const defaultKind: MessageKind =
    today > eventDay ? 'thanks' : today === eventDay ? 'today' : event.announcement ? 'update' : 'tomorrow'

  return (
    <div className="flex flex-col gap-6">
      <LiveUpdateForm
        eventId={event.id}
        current={event.announcement ?? ''}
        postedAgo={event.announcementAt ? timeAgo(event.announcementAt) : null}
      />
      <MessageComposer
        key={event.updatedAt.getTime()}
        eventId={event.id}
        templates={messageTemplates(event, `${origin}/i/${event.slug}`)}
        recipients={recipients}
        country={event.country}
        defaultKind={defaultKind}
        hasUpdate={Boolean(event.announcement)}
      />
    </div>
  )
}
