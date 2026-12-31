'use client'

import { useState } from 'react'
import { Check, MessageCircle, SkipForward, Users } from 'lucide-react'
import { markNudged } from '@/app/actions/planning'
import { whatsappHref } from '@/lib/event-utils'
import { cn } from '@/lib/utils'

export type NudgeItem = { id: string; name: string; phone: string | null; message: string; guestId?: string }

export function NudgeQueue({
  eventId,
  country,
  title,
  description,
  groupLabel,
  groupMessage,
  items,
  empty,
}: {
  eventId: string
  country: string | null
  title: string
  description: string
  groupLabel: string
  groupMessage: string
  items: NudgeItem[]
  empty: string
}) {
  const [index, setIndex] = useState(0)
  const [sent, setSent] = useState(0)
  const current = items[index]
  const done = items.length > 0 && index >= items.length

  const send = () => {
    if (!current) return
    if (current.guestId) void markNudged(eventId, current.guestId)
    setSent((n) => n + 1)
    setIndex((i) => i + 1)
  }

  return (
    <section className="flex flex-col gap-4 rounded-xl bg-card p-4 sticker">
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>

      <a
        href={whatsappHref(null, groupMessage, null)}
        target="_blank"
        rel="noreferrer"
        className="press flex h-11 items-center justify-center gap-2 rounded-full bg-secondary px-4 text-sm font-bold text-foreground sticker-sm"
      >
        <Users className="size-4" aria-hidden="true" />
        {groupLabel}
      </a>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className="flex flex-col gap-3 rounded-lg bg-muted p-3">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-semibold">One by one</span>
            <span className="text-muted-foreground tabular-nums">
              {Math.min(index, items.length)} of {items.length}
            </span>
          </div>
          <div aria-hidden="true" className="flex gap-1">
            {items.map((item, i) => (
              <span
                key={item.id}
                className={cn('h-1.5 flex-1 rounded-full', i < index ? 'bg-event' : 'bg-border')}
              />
            ))}
          </div>

          {done ? (
            <p className="flex items-center gap-2 text-sm font-semibold" aria-live="polite">
              <Check className="size-4 text-event" aria-hidden="true" />
              {sent === 0 ? 'All skipped.' : `Opened ${sent} ${sent === 1 ? 'chat' : 'chats'}. Nice work.`}
              <button
                type="button"
                onClick={() => {
                  setIndex(0)
                  setSent(0)
                }}
                className="ml-auto text-sm font-semibold underline underline-offset-4"
              >
                Start over
              </button>
            </p>
          ) : (
            <div className="flex items-center gap-2" aria-live="polite">
              <a
                href={whatsappHref(current.phone, current.message, country)}
                target="_blank"
                rel="noreferrer"
                onClick={send}
                className="press flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-event px-4 text-sm font-bold text-primary-foreground"
              >
                <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Message {current.name}</span>
              </a>
              <button
                type="button"
                onClick={() => setIndex((i) => i + 1)}
                aria-label={`Skip ${current.name}`}
                className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-foreground sticker-sm"
              >
                <SkipForward className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}
          {!done && !current.phone && (
            <p className="text-xs text-muted-foreground">
              No phone saved, so WhatsApp will ask you to pick the chat.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
