'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ImagePlus, Star, Trash2 } from 'lucide-react'
import { ConfirmAction } from '@/components/confirm-action'
import type { EventPhoto } from '@/lib/db/schema'
import { MAX_PHOTOS } from '@/lib/invite'
import { cn } from '@/lib/utils'

const MAX_EDGE = 1800

async function shrink(file: File): Promise<{ blob: Blob; w: number; h: number }> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
    const w = Math.round(bitmap.width * scale)
    const h = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85))
    if (blob) return { blob, w, h }
  } catch {
    // Fall through and upload the original when the browser can't decode it.
  }
  return { blob: file, w: 1200, h: 1200 }
}

export function PhotoManager({
  eventId,
  slug,
  initial,
}: {
  eventId: string
  slug: string
  initial: EventPhoto[]
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState(initial)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState('')
  const endpoint = `/api/events/${eventId}/photos`

  async function upload(files: FileList | null) {
    if (!files?.length) return
    setError('')
    const list = Array.from(files).slice(0, MAX_PHOTOS - photos.length)
    if (list.length < files.length) setError(`Only ${MAX_PHOTOS} photos fit on an invite.`)
    setProgress({ done: 0, total: list.length })
    for (const [i, file] of list.entries()) {
      const { blob, w, h } = await shrink(file)
      const body = new FormData()
      body.append('file', blob, file.name.replace(/\.\w+$/, '') + '.jpg')
      body.append('w', String(w))
      body.append('h', String(h))
      const res = await fetch(endpoint, { method: 'POST', body })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error ?? 'Upload failed. Try again.')
        break
      }
      setPhotos(data.photos)
      setProgress({ done: i + 1, total: list.length })
    }
    setProgress(null)
    if (inputRef.current) inputRef.current.value = ''
    router.refresh()
  }

  async function makeCover(id: string) {
    const order = [id, ...photos.filter((p) => p.id !== id).map((p) => p.id)]
    setPhotos((ps) => order.map((o) => ps.find((p) => p.id === o)!))
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order }),
    })
    if (res.ok) setPhotos((await res.json()).photos)
    router.refresh()
  }

  async function setFocus(id: string, y: number) {
    const res = await fetch(endpoint, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ focus: { id, y } }),
    })
    if (!res.ok) {
      setError('Could not save the photo position.')
      return false
    }
    setPhotos((await res.json()).photos)
    router.refresh()
    return true
  }

  async function remove(id: string) {
    setPhotos((ps) => ps.filter((p) => p.id !== id))
    const res = await fetch(`${endpoint}?photo=${encodeURIComponent(id)}`, { method: 'DELETE' })
    if (res.ok) setPhotos((await res.json()).photos)
    else setError('Could not remove that photo.')
    router.refresh()
  }

  const busy = progress !== null

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">Photos</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The first photo is the big cover on the invite. The rest show up as a swipeable Photos section.
          No photos? We use a fun default for the kind of party.
        </p>
      </div>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p.id} className="relative overflow-hidden rounded-xl bg-card sticker-sm">
            <img
              src={`/i/${slug}/photo/${p.id}`}
              alt={`Invite photo ${i + 1}`}
              className="aspect-square w-full object-cover"
            />
            {i === 0 && (
              <span className="absolute top-1.5 left-1.5 rounded-full bg-pop px-2 py-0.5 text-xs font-bold text-primary-foreground">
                Cover
              </span>
            )}
            <div className="absolute inset-x-1.5 bottom-1.5 flex justify-end gap-1">
              {i !== 0 && (
                <button
                  type="button"
                  onClick={() => makeCover(p.id)}
                  className="flex size-9 items-center justify-center rounded-full bg-card text-foreground sticker-sm"
                  aria-label={`Make photo ${i + 1} the cover`}
                >
                  <Star className="size-4" aria-hidden="true" />
                </button>
              )}
              <ConfirmAction
                onConfirm={() => remove(p.id)}
                title={`Remove photo ${i + 1}?`}
                body="It disappears from the invite for everyone. This can't be undone."
                confirmLabel="Remove photo"
                variant="ghost"
                className="size-9 bg-card text-destructive sticker-sm hover:bg-card"
                aria-label={`Remove photo ${i + 1}`}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </ConfirmAction>
            </div>
          </li>
        ))}
        {photos.length < MAX_PHOTOS && (
          <li>
            <label
              className={cn(
                'press flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-foreground/40 bg-card p-2 text-center text-sm font-semibold',
                busy && 'pointer-events-none opacity-60',
              )}
            >
              <ImagePlus className="size-6 text-event" aria-hidden="true" />
              {busy ? `Adding ${progress.done + 1} of ${progress.total}` : 'Add photos'}
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={busy}
                onChange={(e) => upload(e.target.files)}
              />
            </label>
          </li>
        )}
      </ul>
      {photos[0] && (
        <CoverCrop key={photos[0].id} photo={photos[0]} src={`/i/${slug}/photo/${photos[0].id}`} onSave={setFocus} />
      )}
      <p role="status" className="text-sm text-destructive">
        {error}
      </p>
    </section>
  )
}

// A preview the shape of the envelope postcard. Drag the photo (or use the slider) to choose
// which part shows; saved as the photo's focusY and used on the envelope and the invite cover.
function CoverCrop({ photo, src, onSave }: { photo: EventPhoto; src: string; onSave: (id: string, y: number) => Promise<boolean> }) {
  const saved = photo.focusY ?? 50
  const [y, setY] = useState(saved)
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const drag = useRef<{ startY: number; startFocus: number; overflow: number } | null>(null)

  const start = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const overflow = box.width * (photo.h / photo.w) - box.height
    if (overflow <= 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { startY: e.clientY, startFocus: y, overflow }
  }
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const next = d.startFocus - ((e.clientY - d.startY) / d.overflow) * 100
    setY(Math.round(Math.min(100, Math.max(0, next))))
    setState('idle')
  }
  const save = async () => {
    setState('saving')
    setState((await onSave(photo.id, y)) ? 'saved' : 'idle')
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-card p-4 sticker-sm">
      <div>
        <h3 className="font-semibold">Position the cover photo</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">
          This is how it looks on the envelope card. Drag the photo up or down so nothing important is cut off.
        </p>
      </div>
      <div
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        className="relative mx-auto aspect-[288/103] w-full max-w-sm cursor-grab touch-none overflow-hidden rounded-lg border-2 border-foreground active:cursor-grabbing"
      >
        <img
          src={src}
          alt="Cover photo crop preview"
          draggable={false}
          className="size-full object-cover select-none"
          style={{ objectPosition: `50% ${y}%` }}
        />
      </div>
      <label className="mx-auto flex w-full max-w-sm items-center gap-3 text-sm font-medium">
        <span className="shrink-0 text-muted-foreground">Top</span>
        <input
          type="range"
          min={0}
          max={100}
          value={y}
          onChange={(e) => {
            setY(Number(e.target.value))
            setState('idle')
          }}
          className="w-full accent-foreground"
          aria-label="Photo position"
        />
        <span className="shrink-0 text-muted-foreground">Bottom</span>
      </label>
      <div className="flex items-center justify-end gap-3">
        {state === 'saved' && y === saved && <span className="text-sm font-semibold text-event">Saved</span>}
        <button
          type="button"
          onClick={save}
          disabled={y === saved || state === 'saving'}
          className="press h-10 rounded-full bg-foreground px-5 text-sm font-bold text-background disabled:opacity-40"
        >
          {state === 'saving' ? 'Saving…' : 'Save position'}
        </button>
      </div>
    </div>
  )
}
