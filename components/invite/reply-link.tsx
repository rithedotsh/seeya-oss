'use client'

import { useEffect, useState } from 'react'
import { Check, Copy, Link2, MessageSquareText } from 'lucide-react'

export function ReplyLink({ path, phone, texted }: { path: string; phone: string; texted: boolean }) {
  const [url, setUrl] = useState('')
  const [copied, setCopied] = useState(false)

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

  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl bg-card p-4 text-left sticker-sm">
      <div className="flex items-start gap-3">
        <Link2 className="mt-0.5 size-5 shrink-0 text-event" aria-hidden="true" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-bold">Save your reply link</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Open it on any phone to change your reply.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate rounded-xl bg-secondary px-3 py-2.5 font-mono text-sm" title={url}>
          {url.replace(/^https?:\/\//, '') || '…'}
        </p>
        <button
          type="button"
          onClick={copy}
          className="press flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-bold text-background"
        >
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {texted && lastFour && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <MessageSquareText className="size-4 shrink-0 text-event" aria-hidden="true" />
          We also texted this link to (•••) •••-{lastFour}.
        </p>
      )}
    </div>
  )
}
