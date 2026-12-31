import { and, eq } from 'drizzle-orm'
import { ChevronLeft, MessageCircle, MessageSquareText } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { GuestChat } from '@/components/guest-chat'
import { Button } from '@/components/ui/button'
import { chatOn, listChat, MAX_CHAT_LENGTH } from '@/lib/chat'
import { db } from '@/lib/db'
import { rsvps } from '@/lib/db/schema'
import { smsHref, whatsappHref } from '@/lib/event-utils'
import { UUID } from '@/lib/form'
import { guestEmailOn } from '@/lib/guest-email'
import { firstNameOf } from '@/lib/messages'
import { replySummary } from '@/lib/replies'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'

export const metadata = { title: 'Messages' }

export default async function ChatPage({ params }: { params: Promise<{ id: string; rsvpId: string }> }) {
  const { id, rsvpId } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  if (!UUID.test(rsvpId)) notFound()
  const [reply] = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.id, rsvpId), eq(rsvps.eventId, event.id)))
    .limit(1)
  if (!reply) notFound()
  const [items, origin] = await Promise.all([listChat(event.id, reply.id), getOrigin()])
  const first = firstNameOf(reply.name)
  const emailed = Boolean(reply.email) && !reply.emailOptOut && guestEmailOn(event)
  const readOnly = reply.hiddenAt
    ? 'You hid this reply, so messages are paused. Restore it to write again.'
    : chatOn(event)
      ? undefined
      : 'Private messages are off for this party. Turn them on under Invite, More options.'
  const nudge = `Hi ${first}! I sent you a message about ${event.title}. Read it and answer here: ${origin}/r/${reply.editToken}`

  return (
    <section className="flex max-w-2xl flex-col gap-4">
      <Link href={`/events/${event.id}/chat`} className="flex h-8 items-center gap-0.5 self-start text-sm font-bold">
        <ChevronLeft className="size-5" aria-hidden="true" />
        All messages
      </Link>
      <div className="flex flex-col gap-4 rounded-2xl bg-card p-4 sticker">
        <div>
          <h2 className="font-display text-xl font-extrabold">{reply.name}</h2>
          <p className="text-sm text-muted-foreground">{replySummary(reply)}</p>
        </div>
        <GuestChat
          eventId={event.id}
          rsvpId={reply.id}
          name={first}
          items={items}
          maxLength={MAX_CHAT_LENGTH}
          readOnly={readOnly}
        />
      </div>
      {!readOnly && (
        <div className="flex flex-col gap-2">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {emailed
              ? `${first} gets an email when you write, with a link to answer.`
              : `${first} sees your message the next time they open the invite.${reply.phone ? ' Send them a nudge if it can’t wait.' : ''}`}
          </p>
          {reply.phone && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" render={<a href={whatsappHref(reply.phone, nudge, event.country)} target="_blank" rel="noreferrer" />}>
                <MessageCircle aria-hidden="true" />
                Nudge on WhatsApp
              </Button>
              <Button variant="outline" size="sm" render={<a href={smsHref(reply.phone, nudge, event.country)} />}>
                <MessageSquareText aria-hidden="true" />
                Nudge by text
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
