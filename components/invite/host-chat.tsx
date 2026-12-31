'use client'

import { useCallback } from 'react'
import { Lock } from 'lucide-react'
import { seenByGuest, sendGuestChat } from '@/app/actions/chat'
import { ChatThread } from '@/components/chat-thread'
import type { ChatItem } from '@/lib/chat'

/** The guest's private chat with the host, on the invite. */
export function HostChat({
  slug,
  host,
  items,
  maxLength,
  emailed,
}: {
  slug: string
  host: string
  items: ChatItem[]
  maxLength: number
  /** The guest left an email, so they hear about an answer. */
  emailed: boolean
}) {
  const send = useCallback((formData: FormData) => sendGuestChat(slug, formData), [slug])
  const seen = useCallback((lastId: string) => seenByGuest(slug, lastId), [slug])
  return (
    <section id="chat" aria-label="Private chat with the host" className="flex scroll-mt-4 flex-col gap-3 rounded-2xl bg-card p-4 sticker">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl font-extrabold">Message {host}</h2>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Lock className="size-3.5 shrink-0" aria-hidden="true" />
          Just between you two. Other guests can&rsquo;t see this.
        </p>
      </div>
      <ChatThread
        initial={items}
        me="guest"
        other={host}
        pollUrl={`/i/${slug}/chat`}
        send={send}
        onSeen={seen}
        maxLength={maxLength}
        empty={`Running late, bringing something, or have a question? ${
          emailed ? "We'll email you when there's an answer." : 'Answers show up here.'
        }`}
      />
    </section>
  )
}
