'use client'

import { useState } from 'react'
import { Download, Loader2, Share } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const FORMATS = [
  { value: 'story', label: 'Story', hint: 'WhatsApp status, Instagram story' },
  { value: 'square', label: 'Square', hint: 'Group chats and posts' },
] as const
type Format = (typeof FORMATS)[number]['value']

// The invitation as a picture, for places a link doesn't travel well: a WhatsApp status,
// a story, a printed card. The QR code on it opens the invite.
export function InviteCard({ link, message }: { link: string; message: string }) {
  const [format, setFormat] = useState<Format>('story')
  const [busy, setBusy] = useState(false)
  const src = `${link}/card?f=${format}`
  const filename = `invite-${format}.jpg`

  async function share() {
    setBusy(true)
    try {
      const blob = await fetch(src).then((r) => r.blob())
      const file = new File([blob], filename, { type: 'image/jpeg' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: message })
      } else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = filename
        a.click()
        URL.revokeObjectURL(a.href)
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') console.error('Card share failed:', error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Card shape" className="flex gap-2">
        {FORMATS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={format === f.value}
            onClick={() => setFormat(f.value)}
            className={cn(
              'flex flex-1 flex-col rounded-lg px-3 py-2 text-left text-sm sticker-sm',
              format === f.value ? 'bg-event text-primary-foreground' : 'bg-card',
            )}
          >
            <span className="font-bold">{f.label}</span>
            <span className="text-xs opacity-80">{f.hint}</span>
          </button>
        ))}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={src}
        src={src}
        alt="Your invitation card"
        loading="lazy"
        className={cn(
          'mx-auto rounded-lg bg-muted object-contain sticker-sm',
          format === 'story' ? 'aspect-[9/16] h-72' : 'aspect-square h-56',
        )}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={share} disabled={busy} data-track="card_share">
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Share aria-hidden="true" />}
          Share image
        </Button>
        <Button
          variant="outline"
          size="sm"
          data-track="card_download"
          render={<a href={src} download={filename} />}
        >
          <Download aria-hidden="true" />
          Download
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        On a phone, Share image opens WhatsApp, Instagram and the rest with the card attached. The QR code opens the invite.
      </p>
    </div>
  )
}
