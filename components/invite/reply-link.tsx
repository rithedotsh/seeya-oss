'use client'

import { useActionState, useEffect, useState } from 'react'
import { Check, Copy, Link2, Mail, MessageCircle, MessageSquareText } from 'lucide-react'
import Link from 'next/link'
import { emailMyReply, type SendState } from '@/app/actions/replies'
import { Input } from '@/components/ui/input'
import { phoneDigits } from '@/lib/countries'
import { smsHref, whatsappHref } from '@/lib/event-utils'
import { cn } from '@/lib/utils'

const BUTTON =
  'press flex h-11 items-center justify-center gap-1.5 rounded-full bg-secondary px-3 text-sm font-bold sticker-sm'

/** Ways for a guest to keep their reply: send it to their own phone or inbox, or copy the link. */
export function ReplyLink({
  slug,
  path,
  phone,
  country,
  email,
  summary,
  texted,
  emailedTo,
  emailOn,
}: {
  slug: string
  path: string
  phone: string
  /** Where `phone` belongs if it has no calling code. */
  country: string | null
  email: string
  /** The message for a given link: "My reply to … See or change it here: …". */
  summary: (link: string) => string
  texted: boolean
  emailedTo?: string
  emailOn: boolean
}) {
  const [url, setUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [emailing, setEmailing] = useState(false)

  useEffect(() => setUrl(`${window.location.origin}${path}`), [path])

  const lastFour = phone.replace(/\D/g, '').slice(-4)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      // The clipboard API only exists on https; fall back so plain-http testing still copies.
      const field = document.createElement('textarea')
      field.value = url
      field.setAttribute('readonly', '')
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      const ok = document.execCommand('copy')
      field.remove()
      if (!ok) return
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const message = summary(url)
  // A guest's own number is filled in when it is a full one; otherwise their app asks who to send to.
  const to = phoneDigits(phone, country) ? phone : null

  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl bg-card p-4 text-left sticker-sm">
      <div className="flex items-start gap-3">
        <Link2 className="mt-0.5 size-5 shrink-0 text-event" aria-hidden="true" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-bold">Save your reply</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Send it to yourself, then open it on any phone to see or change it. The link is just for you.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <a href={smsHref(to, message, country)} data-track="reply_text" className={BUTTON}>
          <MessageSquareText className="size-4" aria-hidden="true" />
          Text it to me
        </a>
        <a href={whatsappHref(to, message, country)} target="_blank" rel="noreferrer" data-track="reply_whatsapp" className={BUTTON}>
          <MessageCircle className="size-4" aria-hidden="true" />
          WhatsApp me
        </a>
        {emailOn && (
          <button type="button" aria-expanded={emailing} onClick={() => setEmailing((v) => !v)} className={BUTTON}>
            <Mail className="size-4" aria-hidden="true" />
            Email it to me
          </button>
        )}
        <button type="button" onClick={copy} data-track="reply_copy" className={cn(BUTTON, !emailOn && 'col-span-2')}>
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      {emailing && <EmailReply slug={slug} email={email} />}
      {emailedTo && !emailing && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Mail className="size-4 shrink-0 text-event" aria-hidden="true" />
          <span className="min-w-0 break-words">We’re emailing a copy to {emailedTo}.</span>
        </p>
      )}
      {texted && lastFour && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <MessageSquareText className="size-4 shrink-0 text-event" aria-hidden="true" />
          We also texted this link to the number ending in {lastFour}.
        </p>
      )}
      <Link href="/replies" className="self-start text-sm font-semibold underline underline-offset-4">
        See all my replies
      </Link>
    </div>
  )
}

function EmailReply({ slug, email }: { slug: string; email: string }) {
  const [state, action, pending] = useActionState<SendState, FormData>(emailMyReply.bind(null, slug), null)
  if (state?.ok)
    return (
      <p role="status" className="text-sm font-medium break-words">
        {state.message}
      </p>
    )
  return (
    <form action={action} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-label="Your email"
          required
          maxLength={200}
          placeholder="you@example.com"
          defaultValue={email}
          className="h-11 min-w-0 flex-1 text-base"
        />
        <button
          type="submit"
          disabled={pending}
          data-track="reply_email"
          className="press h-11 shrink-0 rounded-full bg-foreground px-4 text-sm font-bold text-background disabled:opacity-50"
        >
          {pending ? 'Sending…' : 'Send'}
        </button>
      </div>
      {state && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        The host will see it too. You’ll also get a reminder the day before and a link when the photos are up.
      </p>
    </form>
  )
}
