import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { chatOn, listConversations, unreadForHost } from '@/lib/chat'
import { timeAgo } from '@/lib/messages'
import { getOwnedEvent, requireUser } from '@/lib/session'

export const metadata = { title: 'Messages' }

export default async function ChatListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const [rows, unread] = await Promise.all([listConversations(event.id), unreadForHost(event.id)])
  const on = chatOn(event)

  return (
    <section className="flex max-w-2xl flex-col gap-4">
      <Link href={`/events/${event.id}`} className="flex h-8 items-center gap-0.5 self-start text-sm font-bold">
        <ChevronLeft className="size-5" aria-hidden="true" />
        Replies
      </Link>
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-extrabold">Messages</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Private chats with your guests. To write first, open the ⋯ menu on a reply and choose Message.
        </p>
      </div>
      {!on && (
        <p className="rounded-xl bg-muted px-4 py-3 text-sm">
          Private messages are off for this party.{' '}
          <Link href={`/events/${event.id}/edit`} className="font-semibold underline underline-offset-2">
            Turn them on in the invite
          </Link>
          , under More options.
        </p>
      )}
      {rows.length === 0 ? (
        on && (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            No messages yet. Guests who replied can write to you from the invite.
          </p>
        )
      ) : (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl bg-card sticker">
          {rows.map((c) => (
            <li key={c.rsvpId}>
              <Link href={`/events/${event.id}/chat/${c.rsvpId}`} className="flex items-center gap-3 p-4 hover:bg-secondary">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{c.name}</span>
                    {unread[c.rsvpId] > 0 && (
                      <span className="rounded-full bg-event px-2 py-0.5 text-xs font-bold text-primary-foreground">
                        {unread[c.rsvpId]} new
                      </span>
                    )}
                    {c.hiddenAt && (
                      <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-xs font-semibold">Hidden</span>
                    )}
                    <span className="text-xs text-muted-foreground">{timeAgo(c.createdAt)}</span>
                  </span>
                  <span className="truncate text-sm text-muted-foreground">
                    {c.fromHost && 'You: '}
                    {c.body}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
