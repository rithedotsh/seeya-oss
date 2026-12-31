'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { Send } from 'lucide-react'
import type { ChatResult } from '@/app/actions/chat'
import { Textarea } from '@/components/ui/textarea'
import type { ChatItem } from '@/lib/chat'
import { timeAgo } from '@/lib/messages'
import { cn } from '@/lib/utils'

const POLL_MS = 8000

/** One private conversation. The guest's invite and the host's chat screen both use it. */
export function ChatThread({
  initial,
  me,
  other,
  pollUrl,
  send,
  onSeen,
  maxLength,
  empty,
  readOnly,
}: {
  initial: ChatItem[]
  me: 'guest' | 'host'
  /** Who is on the other side, e.g. "Maya". */
  other: string
  pollUrl: string
  send: (formData: FormData) => Promise<ChatResult>
  onSeen: (lastId: string) => Promise<void>
  maxLength: number
  empty: string
  /** Why nothing can be sent, when the chat is off. */
  readOnly?: string
}) {
  const [items, setItems] = useState(initial)
  const [text, setText] = useState('')
  const [sending, setSending] = useState('')
  const [error, setError] = useState('')
  const [onScreen, setOnScreen] = useState(false)
  const [pending, start] = useTransition()
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const reported = useRef('')
  const mine = (m: ChatItem) => m.fromHost === (me === 'host')
  const last = items.at(-1)
  const lastTheirs = items.findLast((m) => !mine(m))
  const unreadId = lastTheirs && !lastTheirs.seen ? lastTheirs.id : ''

  useEffect(() => {
    if (!box.current) return
    const watch = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.3 })
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [])

  // Look for new messages while the chat is actually on screen.
  useEffect(() => {
    if (!onScreen) return
    let stopped = false
    const check = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const res = await fetch(pollUrl, { cache: 'no-store' })
        if (!res.ok || stopped) return
        const next = ((await res.json()) as { items: ChatItem[] }).items
        // An answer that left before our own message was saved must not take it off the screen.
        if (!stopped)
          setItems((now) => {
            const newest = now.at(-1)
            return newest && !next.some((m) => m.id === newest.id) ? now : next
          })
      } catch {
        // Offline for a moment: the next check catches up.
      }
    }
    const timer = setInterval(check, POLL_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      stopped = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [onScreen, pollUrl])

  // Tell the server what was read, once per message.
  useEffect(() => {
    if (!onScreen || !unreadId || reported.current === unreadId || document.visibilityState !== 'visible') return
    reported.current = unreadId
    onSeen(unreadId).catch(() => {
      reported.current = ''
    })
  }, [onScreen, unreadId, onSeen])

  // Keep the newest message in view, without moving the page itself.
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [last?.id, sending])

  const submit = () => {
    const body = text.trim()
    if (!body || pending) return
    const formData = new FormData()
    formData.set('body', body)
    setError('')
    // Clear the box right away, so the next message can be typed while this one is on its way.
    setText('')
    setSending(body)
    const giveBack = (message: string) => {
      setError(message)
      setText((now) => (now ? `${body}\n${now}` : body))
    }
    start(async () => {
      try {
        const result = await send(formData)
        if (!result.ok) giveBack(result.message)
        else if (result.items) setItems(result.items)
      } catch {
        giveBack("That didn't send. Check your connection and try again.")
      }
      setSending('')
    })
  }

  return (
    <div ref={box} className="flex flex-col gap-3">
      {items.length === 0 && !sending ? (
        <p className="text-sm leading-relaxed text-muted-foreground">{empty}</p>
      ) : (
        <ol
          ref={list}
          aria-label={`Messages with ${other}`}
          aria-live="polite"
          tabIndex={0}
          className="flex max-h-96 flex-col gap-2 overflow-y-auto overscroll-contain"
        >
          {items.map((m) => (
            <li key={m.id} className={cn('flex max-w-[85%] flex-col gap-0.5', mine(m) ? 'items-end self-end' : 'self-start')}>
              <p
                className={cn(
                  'rounded-2xl px-3.5 py-2 leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line',
                  mine(m) ? 'rounded-br-md bg-event text-primary-foreground' : 'rounded-bl-md bg-secondary text-foreground',
                )}
              >
                <span className="sr-only">{mine(m) ? 'You: ' : `${other}: `}</span>
                {m.body}
              </p>
              <span className="px-1 text-xs text-muted-foreground" suppressHydrationWarning>
                {timeAgo(new Date(m.createdAt))}
                {mine(m) && m.id === last?.id && m.seen && ' · Seen'}
              </span>
            </li>
          ))}
          {sending && (
            <li className="flex max-w-[85%] flex-col items-end gap-0.5 self-end opacity-60">
              <p className="rounded-2xl rounded-br-md bg-event px-3.5 py-2 leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line text-primary-foreground">
                {sending}
              </p>
              <span className="px-1 text-xs text-muted-foreground">Sending…</span>
            </li>
          )}
        </ol>
      )}

      {readOnly ? (
        <p className="rounded-xl bg-muted px-4 py-3 text-sm">{readOnly}</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="flex items-end gap-2"
        >
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends with a real keyboard; on a phone it stays a new line.
              if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
              if (!window.matchMedia('(pointer: fine)').matches) return
              e.preventDefault()
              submit()
            }}
            maxLength={maxLength}
            rows={1}
            aria-label={`Message ${other}`}
            placeholder={`Message ${other}…`}
            className="max-h-40 min-h-11 flex-1 resize-none rounded-2xl text-base md:text-base"
          />
          <button
            type="submit"
            disabled={pending || !text.trim()}
            aria-label={pending ? 'Sending' : 'Send'}
            className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-event text-primary-foreground disabled:opacity-50"
          >
            <Send className="size-5" aria-hidden="true" />
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
