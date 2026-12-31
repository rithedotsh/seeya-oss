'use client'

import { useState } from 'react'
import { Check, Copy, MessageCircle, Share2, Smartphone } from 'lucide-react'
import { InviteCard } from '@/components/invite-card'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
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

// The invite's link, ready-made message, WhatsApp, text, card image and QR code, in one place. Opened from
// the Share button in every party's header so it's never more than a tap away.
export function ShareDialog({
  link,
  qr,
  message,
}: {
  link: string
  qr: string
  message: string
}) {
  return (
    <Sheet
      title="Share the invite"
      description="One link works everywhere. Paste it in a group chat, a text, or an email."
      trigger={(open) => (
        <Button type="button" onClick={open} data-track="share_open">
          <Share2 aria-hidden="true" />
          Share
        </Button>
      )}
    >
      {() => (
        <>
          <div className="truncate rounded-lg bg-muted px-3 py-2 font-mono text-xs">{link}</div>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={link} label="Copy link" variant="default" track="share_copy_link" />
            <CopyButton text={message} label="Copy message" track="share_copy_message" />
            <Button
              variant="outline"
              size="sm"
              data-track="share_whatsapp"
              render={<a href={whatsappHref(null, message, null)} target="_blank" rel="noreferrer" />}
            >
              <MessageCircle aria-hidden="true" />
              WhatsApp
            </Button>
            <Button variant="outline" size="sm" data-track="share_text" render={<a href={smsHref(null, message, null)} />}>
              <Smartphone aria-hidden="true" />
              Text
            </Button>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">Invitation card image</summary>
            <div className="mt-3">
              <InviteCard link={link} message={message} />
            </div>
          </details>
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
        </>
      )}
    </Sheet>
  )
}
