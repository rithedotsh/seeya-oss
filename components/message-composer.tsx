'use client'

import { useOptimistic, useState, useTransition } from 'react'
import { Check, Copy, MessageCircle, Users } from 'lucide-react'
import { markThanked } from '@/app/actions/messages'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { whatsappHref } from '@/lib/event-utils'
import { fillMessage, firstNameOf, MESSAGE_KINDS, type MessageKind } from '@/lib/messages'
import { cn } from '@/lib/utils'

export type Recipient = {
  id: string
  name: string
  phone: string | null
  status: 'going' | 'maybe'
  thanked: boolean
  gift: string | null
}

export function MessageComposer({
  eventId,
  templates,
  recipients,
  country,
  defaultKind,
  hasUpdate,
}: {
  eventId: string
  templates: Record<MessageKind, string>
  recipients: Recipient[]
  country: string | null
  defaultKind: MessageKind
  hasUpdate: boolean
}) {
  const [kind, setKind] = useState<MessageKind>(defaultKind)
  const [drafts, setDrafts] = useState(templates)
  const [copied, setCopied] = useState(false)
  const [, startTransition] = useTransition()
  const [thanked, addThanked] = useOptimistic(
    new Set(recipients.filter((r) => r.thanked).map((r) => r.id)),
    (set, id: string) => new Set(set).add(id),
  )

  const draft = drafts[kind]
  const list = kind === 'thanks' ? recipients.filter((r) => r.status === 'going') : recipients
  const groupText = fillMessage(draft, null, null)
  const pendingThanks = list.filter((r) => !thanked.has(r.id)).length
  const hint = MESSAGE_KINDS.find((k) => k.value === kind)!.hint

  function copyGroup() {
    navigator.clipboard.writeText(groupText).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    })
  }

  function sent(r: Recipient) {
    if (kind !== 'thanks' || thanked.has(r.id)) return
    startTransition(async () => {
      addThanked(r.id)
      await markThanked(eventId, r.id)
    })
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-card p-5 sticker">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-2xl font-extrabold">Send a message</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{hint}</p>
      </div>

      <div role="tablist" aria-label="Message type" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {MESSAGE_KINDS.map((k) => (
          <button
            key={k.value}
            role="tab"
            type="button"
            aria-selected={kind === k.value}
            onClick={() => setKind(k.value)}
            className={cn(
              'press h-11 rounded-full border-2 border-foreground px-3 text-sm font-bold',
              kind === k.value
                ? 'bg-event text-primary-foreground shadow-[3px_3px_0_0_var(--foreground)]'
                : 'bg-background',
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      {kind === 'update' && !hasUpdate ? (
        <p className="rounded-xl bg-muted p-4 text-sm leading-relaxed">
          Post a live update above first, then send it to everyone from here.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="msg-draft">
              Message{' '}
              <span className="font-normal text-muted-foreground">
                ({'{hi}'} becomes their name{kind === 'thanks' ? ', {gift} their gift' : ''})
              </span>
            </Label>
            <Textarea
              id="msg-draft"
              rows={4}
              value={draft}
              maxLength={1000}
              onChange={(e) => setDrafts({ ...drafts, [kind]: e.target.value })}
              className="text-base"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={whatsappHref(null, groupText, null)}
              target="_blank"
              rel="noreferrer"
              className="press flex h-11 items-center gap-2 rounded-full border-2 border-foreground bg-primary px-4 text-sm font-bold text-primary-foreground"
            >
              <Users className="size-4" aria-hidden="true" />
              Send to a group chat
            </a>
            <button
              type="button"
              onClick={copyGroup}
              className="press flex h-11 items-center gap-2 rounded-full border-2 border-foreground bg-background px-4 text-sm font-bold"
            >
              {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">
              {kind === 'thanks'
                ? `One by one · ${pendingThanks} still to thank`
                : `One by one · ${list.length} ${list.length === 1 ? 'family' : 'families'}`}
            </h3>
            {list.length === 0 ? (
              <p className="text-sm text-muted-foreground">No one to send to yet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border rounded-xl border-2 border-foreground">
                {list.map((r) => {
                  const done = kind === 'thanks' && thanked.has(r.id)
                  return (
                    <li key={r.id} className="flex items-center gap-3 px-3 py-2.5">
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-semibold">{r.name}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {r.status === 'maybe' ? 'Maybe' : 'Going'}
                          {kind === 'thanks' && r.gift ? ` · brought ${r.gift}` : ''}
                          {!r.phone ? ' · no number, pick the chat' : ''}
                        </span>
                      </div>
                      {done ? (
                        <span className="flex h-10 items-center gap-1 px-3 text-sm font-bold text-muted-foreground">
                          <Check className="size-4" aria-hidden="true" />
                          Thanked
                        </span>
                      ) : (
                        <a
                          href={whatsappHref(r.phone, fillMessage(draft, firstNameOf(r.name), r.gift), country)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => sent(r)}
                          className="press flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-event px-3 text-sm font-bold text-primary-foreground sticker-sm"
                        >
                          <MessageCircle className="size-4" aria-hidden="true" />
                          WhatsApp
                          <span className="sr-only"> {r.name}</span>
                        </a>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  )
}
