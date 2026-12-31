'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { Check, Copy, CopyX as DuplicateIcon, EyeOff, MessageCircle, MessageSquareText, MessagesSquare, RotateCcw } from 'lucide-react'
import { hideRsvp, restoreRsvp } from '@/app/actions/rsvp'
import { ConfirmAction } from '@/components/confirm-action'
import { Button } from '@/components/ui/button'
import { Menu, MenuItem, MenuLink, MenuSeparator } from '@/components/ui/menu'
import { smsHref, whatsappHref } from '@/lib/event-utils'
import type { Question, RsvpRow } from '@/lib/db/schema'
import { cn } from '@/lib/utils'

const STATUS = {
  going: { label: 'Going', className: 'bg-event-soft text-foreground' },
  maybe: { label: 'Maybe', className: 'bg-muted text-foreground' },
  no: { label: 'Not coming', className: 'bg-muted text-muted-foreground' },
} as const

const FILTERS = {
  all: { label: 'All', test: (r: RsvpRow) => !r.hiddenAt },
  going: { label: 'Going', test: (r: RsvpRow) => !r.hiddenAt && r.status === 'going' },
  maybe: { label: 'Maybe', test: (r: RsvpRow) => !r.hiddenAt && r.status === 'maybe' },
  no: { label: 'Not coming', test: (r: RsvpRow) => !r.hiddenAt && r.status === 'no' },
  kids: { label: 'With kids', test: (r: RsvpRow) => !r.hiddenAt && r.status !== 'no' && r.kids > 0 },
  allergies: {
    label: 'Allergies',
    test: (r: RsvpRow) => !r.hiddenAt && r.status !== 'no' && Boolean(r.allergies?.trim()),
  },
  hidden: { label: 'Hidden', test: (r: RsvpRow) => Boolean(r.hiddenAt) },
} as const

type FilterKey = keyof typeof FILTERS

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

export function RsvpTable({
  eventId,
  country,
  rsvps,
  questions,
  origin,
  title,
  chat,
  unread,
}: {
  eventId: string
  country: string | null
  rsvps: RsvpRow[]
  questions: Question[]
  origin: string
  title: string
  /** Private messages are on for this party. */
  chat: boolean
  /** Unread messages by reply id. */
  unread: Record<string, number>
}) {
  const [filter, setFilter] = useState<FilterKey>('all')

  if (rsvps.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
        No replies yet. Share the link and they will show up here.
      </div>
    )
  }

  const nameOf = new Map(rsvps.map((r) => [r.id, r.name]))
  const visible = rsvps.filter((r) => !r.hiddenAt)
  const shown = rsvps.filter(FILTERS[filter].test)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter replies">
        {(Object.keys(FILTERS) as FilterKey[]).map((key) => {
          const count = rsvps.filter(FILTERS[key].test).length
          // Empty filters are noise; All, Going and whichever is selected always show.
          if (count === 0 && key !== 'all' && key !== 'going' && key !== filter) return null
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={cn(
                'rounded-full border-2 px-3 py-1 text-sm font-semibold whitespace-nowrap',
                filter === key
                  ? 'border-foreground bg-foreground text-background'
                  : 'border-border bg-card text-foreground hover:border-foreground/40',
              )}
            >
              {FILTERS[key].label} <span className="opacity-60">{count}</span>
            </button>
          )
        })}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No replies match this filter.
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl bg-card sticker">
          {shown.map((r) => (
            <ReplyCard
              key={r.id}
              r={r}
              eventId={eventId}
              country={country}
              questions={questions}
              origin={origin}
              title={title}
              chat={chat}
              unread={unread[r.id] ?? 0}
              duplicateOfName={r.duplicateOf ? (nameOf.get(r.duplicateOf) ?? 'another reply') : null}
              others={visible.filter((o) => o.id !== r.id)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

function ReplyCard({
  r,
  eventId,
  country,
  questions,
  origin,
  title,
  chat,
  unread,
  duplicateOfName,
  others,
}: {
  r: RsvpRow
  eventId: string
  country: string | null
  questions: Question[]
  origin: string
  title: string
  chat: boolean
  unread: number
  duplicateOfName: string | null
  others: RsvpRow[]
}) {
  const st = STATUS[r.status as keyof typeof STATUS] ?? STATUS.maybe
  const answered = questions.filter((q) => r.answers[q.id])
  // The guest's private link back to their own reply, for when they lose it.
  const replyLink = `${origin}/r/${r.editToken}`
  const coming = r.status !== 'no'
  const kids = (r.kidsDetails ?? []).filter((k) => k.age !== null || k.gender)
  const editedSinceHidden = r.hiddenAt && new Date(r.updatedAt) > new Date(r.hiddenAt)

  return (
    <li className={cn('relative flex flex-col gap-3 p-4 pr-14', r.hiddenAt && 'bg-muted/40')}>
      <ReplyMenu eventId={eventId} country={country} r={r} others={others} replyLink={replyLink} title={title} chat={chat} />
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-bold">{r.name}</span>
          <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', st.className)}>
            {r.waitlisted && !r.hiddenAt ? 'Waitlist' : st.label}
          </span>
          {r.hiddenAt && (
            <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-xs font-semibold">
              {duplicateOfName ? `Duplicate of ${duplicateOfName}` : 'Hidden'}
            </span>
          )}
          {unread > 0 && (
            <Link
              href={`/events/${eventId}/chat/${r.id}`}
              className="rounded-full bg-event px-2 py-0.5 text-xs font-bold text-primary-foreground"
            >
              {plural(unread, 'new message', 'new messages')}
            </Link>
          )}
        </div>
        {coming && (
          <p className="text-sm font-semibold">
            {plural(r.adults, 'adult', 'adults')}
            {r.kids > 0 && ` · ${plural(r.kids, 'kid', 'kids')}`}
          </p>
        )}
        {editedSinceHidden && (
          <p className="text-xs font-semibold text-event">They changed this reply after you hid it.</p>
        )}
      </div>

      {coming && kids.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Kids">
          {kids.map((k, i) => (
            <li key={i} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
              {k.gender === 'boy' ? '👦 Boy' : k.gender === 'girl' ? '👧 Girl' : '🧒 Kid'}
              {k.age !== null && ` · ${k.age === 0 ? 'under 1' : plural(k.age, 'yr', 'yrs')}`}
            </li>
          ))}
        </ul>
      )}
      {coming && kids.length === 0 && r.kidsAges && (
        <p className="text-sm">
          <span className="text-muted-foreground">Kids: </span>
          {r.kidsAges}
        </p>
      )}

      {(r.diet || r.allergies || r.note || r.phone || r.email || answered.length > 0) && (
        <dl className="grid gap-1 text-sm">
          {coming && r.diet && <Detail term="Food" value={r.diet} />}
          {coming && r.allergies && <Detail term="Allergies" value={r.allergies} />}
          {r.note && <Detail term="Note" value={r.note} />}
          {r.phone && <Detail term="Phone" value={r.phone} />}
          {r.email && <Detail term="Email" value={r.emailOptOut ? `${r.email} (unsubscribed)` : r.email} />}
          {answered.map((q) => (
            <Detail key={q.id} term={q.label} value={r.answers[q.id]} />
          ))}
        </dl>
      )}

      {r.hiddenAt && (
        <form action={restoreRsvp.bind(null, eventId, r.id)} className="self-start">
          <PendingButton icon={<RotateCcw aria-hidden="true" />} label="Restore" pending="Restoring…" />
        </form>
      )}
    </li>
  )
}

// Everything a host rarely needs for one reply sits behind a single ⋯ button.
function ReplyMenu({
  eventId,
  country,
  r,
  others,
  replyLink,
  title,
  chat,
}: {
  eventId: string
  country: string | null
  r: RsvpRow
  others: RsvpRow[]
  replyLink: string
  title: string
  chat: boolean
}) {
  const hideDialog = useRef<HTMLDialogElement>(null)
  const dupDialog = useRef<HTMLDialogElement>(null)
  const [copied, setCopied] = useState(false)
  const firstName = r.name.split(/\s/)[0]
  const linkMessage = `Hi ${firstName}! Here's your link to see or change your reply for ${title}: ${replyLink}`

  return (
    <div className="absolute top-3 right-3 flex items-center gap-1">
      {copied && (
        <span role="status" className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <Check className="size-3.5" aria-hidden="true" />
          Link copied
        </span>
      )}
      <Menu label={`More for ${r.name}`}>
        {chat && !r.hiddenAt && (
          <MenuLink href={`/events/${eventId}/chat/${r.id}`}>
            <MessagesSquare aria-hidden="true" />
            Message {firstName}
          </MenuLink>
        )}
        <MenuItem
          onClick={async () => {
            await navigator.clipboard.writeText(replyLink)
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
          }}
        >
          <Copy aria-hidden="true" />
          Copy their reply link
        </MenuItem>
        {r.phone && (
          <MenuLink
            newTab
            href={whatsappHref(r.phone, linkMessage, country)}
          >
            <MessageCircle aria-hidden="true" />
            Send it on WhatsApp
          </MenuLink>
        )}
        {r.phone && (
          <MenuLink href={smsHref(r.phone, linkMessage, country)}>
            <MessageSquareText aria-hidden="true" />
            Send it by text
          </MenuLink>
        )}
        {!r.hiddenAt && (
          <>
            <MenuSeparator />
            {others.length > 0 && (
              <MenuItem onClick={() => dupDialog.current?.showModal()}>
                <DuplicateIcon aria-hidden="true" />
                Mark as duplicate
              </MenuItem>
            )}
            <MenuItem destructive onClick={() => hideDialog.current?.showModal()}>
              <EyeOff aria-hidden="true" />
              Hide reply
            </MenuItem>
          </>
        )}
      </Menu>
      {!r.hiddenAt && (
        <>
          {others.length > 0 && <MarkDuplicate eventId={eventId} r={r} others={others} dialog={dupDialog} />}
          <ConfirmAction
            dialogRef={hideDialog}
            action={hideRsvp.bind(null, eventId, r.id, null)}
            title={`Hide ${r.name}'s reply?`}
            body={`It comes off this list and out of every count. Nothing is deleted: find it under the Hidden filter and restore it anytime. ${firstName} can still open their reply link.`}
            confirmLabel="Hide reply"
          />
        </>
      )}
    </div>
  )
}

function PendingButton({ icon, label, pending }: { icon: React.ReactNode; label: string; pending: string }) {
  const status = useFormStatus()
  return (
    <Button type="submit" variant="ghost" size="sm" disabled={status.pending}>
      {icon}
      {status.pending ? pending : label}
    </Button>
  )
}

function MarkDuplicate({
  eventId,
  r,
  others,
  dialog,
}: {
  eventId: string
  r: RsvpRow
  others: RsvpRow[]
  dialog: React.RefObject<HTMLDialogElement | null>
}) {
  const [keep, setKeep] = useState('')
  const close = () => dialog.current?.close()

  return (
    <>
      <dialog
        ref={dialog}
        onClick={(e) => e.target === dialog.current && close()}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-card p-0 text-left text-foreground sticker-sm backdrop:bg-foreground/40"
      >
        <form
          action={async () => {
            if (!keep) return
            await hideRsvp(eventId, r.id, keep)
            close()
          }}
          className="flex flex-col gap-4 p-5"
        >
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-lg font-extrabold">{r.name}&apos;s reply is a duplicate of…</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Pick the reply to keep. {r.name}&apos;s is hidden and stops counting, but nothing is deleted. You can
              restore it from the Hidden filter.
            </p>
          </div>
          <fieldset className="flex max-h-64 flex-col gap-1.5 overflow-y-auto">
            <legend className="sr-only">Reply to keep</legend>
            {others.map((o) => (
              <label
                key={o.id}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2',
                  keep === o.id ? 'border-foreground bg-secondary' : 'border-border',
                )}
              >
                <input
                  type="radio"
                  name="keep"
                  value={o.id}
                  checked={keep === o.id}
                  onChange={() => setKeep(o.id)}
                  className="accent-foreground"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold">{o.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {o.status === 'no'
                      ? 'Not coming'
                      : `${plural(o.adults, 'adult', 'adults')}${o.kids ? ` · ${plural(o.kids, 'kid', 'kids')}` : ''}`}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <DuplicateSubmit disabled={!keep} />
          </div>
        </form>
      </dialog>
    </>
  )
}

function DuplicateSubmit({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus()
  return (
    <Button
      type="submit"
      disabled={disabled || pending}
      className="bg-destructive text-white hover:bg-destructive/90"
      variant="destructive"
    >
      {pending ? 'Working…' : 'Mark as duplicate'}
    </Button>
  )
}

function Detail({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex gap-1.5">
      <dt className="shrink-0 text-muted-foreground">{term}:</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  )
}
