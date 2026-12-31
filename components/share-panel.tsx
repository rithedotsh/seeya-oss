'use client'

import { useState } from 'react'
import { Check, Copy, MessageCircle, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { smsHref, whatsappHref } from '@/lib/event-utils'

export function CopyButton({
  text,
  label,
  variant = 'outline',
  size = 'sm',
  track,
}: {
  text: string
  label: string
  variant?: 'outline' | 'default' | 'ghost'
  size?: 'sm' | 'default' | 'lg'
  track?: string
}) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      data-track={track}
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      }}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </Button>
  )
}

export function SharePanel({
  link,
  qr,
  message,
}: {
  link: string
  qr: string
  message: string
}) {
  return (
    <section className="flex flex-col gap-3 rounded-xl bg-card p-4 sticker">
      <h2 className="font-semibold">Share the invite</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        One link works everywhere. Paste it in a group chat, a text, or an email.
      </p>
      <div className="truncate rounded-lg bg-muted px-3 py-2 font-mono text-xs">{link}</div>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={link} label="Copy link" variant="default" track="share_copy_link" />
        <CopyButton text={message} label="Copy message" track="share_copy_message" />
        <Button
          variant="outline"
          size="sm"
          data-track="share_whatsapp"
          render={<a href={whatsappHref(null, message)} target="_blank" rel="noreferrer" />}
        >
          <MessageCircle aria-hidden="true" />
          WhatsApp
        </Button>
        <Button variant="outline" size="sm" data-track="share_text" render={<a href={smsHref(null, message)} />}>
          <Smartphone aria-hidden="true" />
          Text
        </Button>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">QR code for printed invites</summary>
        <div className="mt-3 flex flex-col items-start gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code that opens the invite" className="size-40 rounded-lg" />
          <a href={qr} download="invite-qr.png" data-track="share_qr" className="underline underline-offset-4">
            Download PNG
          </a>
        </div>
      </details>
    </section>
  )
}
