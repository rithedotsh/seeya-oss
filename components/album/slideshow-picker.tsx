'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { Check, ImagePlus, Monitor, RotateCcw, X } from 'lucide-react'
import { saveSlideshow } from '@/app/actions/album'
import { useUploader } from '@/components/album/use-uploader'
import { Button } from '@/components/ui/button'
import type { AlbumMedia } from '@/lib/album'
import { cn } from '@/lib/utils'

type Photo = { id: string; thumb: string; name: string; bytes: number }

const fileKey = (name: string, bytes: number) => `${name.toLowerCase()}:${bytes}`

// Host picks which album photos play on the TV slideshow. Tap to add or remove; they play in the order
// picked. "Add photos" uploads straight into the album and picks them in one go.
export function SlideshowPicker({
  eventId,
  token,
  hostName,
  photos: initialPhotos,
  picked: initialPicked,
}: {
  eventId: string
  token: string
  hostName: string
  photos: Photo[]
  picked: string[]
}) {
  const [photos, setPhotos] = useState(initialPhotos)
  const [picked, setPicked] = useState(() => initialPicked.filter((id) => initialPhotos.some((p) => p.id === id)))
  const [saving, startSaving] = useTransition()
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const latest = useRef(picked)

  const save = useCallback(
    (next: string[]) => {
      latest.current = next
      setPicked(next)
      setError('')
      startSaving(async () => {
        try {
          await saveSlideshow(eventId, next)
        } catch {
          setError("Couldn't save. Check the connection and try again.")
        }
      })
    },
    [eventId],
  )

  const onUploaded = useCallback(
    (item: AlbumMedia) => {
      if (item.kind !== 'photo') return
      setPhotos((list) => [
        ...list.filter((p) => p.id !== item.id),
        { id: item.id, thumb: item.thumb || item.view, name: '', bytes: -1 },
      ])
      save([...latest.current.filter((i) => i !== item.id), item.id])
    },
    [save],
  )
  const { jobs, add, retry, clear, busy } = useUploader(token, onUploaded)
  const uploading = jobs.filter((j) => j.state === 'waiting' || j.state === 'uploading').length
  const done = jobs.filter((j) => j.state === 'done').length
  const [skipped, setSkipped] = useState(0)
  // Files uploaded while this page has been open, so re-adding them is skipped too.
  const uploaded = useRef(new Set<string>())
  useEffect(() => {
    for (const j of jobs) if (j.state === 'done') uploaded.current.add(fileKey(j.file.name, j.file.size))
  }, [jobs])

  // Skip files that are already in the album (same name and size) or already queued, so adding the
  // same set again after a hiccup only uploads what's missing.
  const addFiles = (files: File[]) => {
    const seen = new Set([
      ...photos.filter((p) => p.bytes >= 0).map((p) => fileKey(p.name, p.bytes)),
      ...uploaded.current,
      ...jobs.filter((j) => j.state !== 'failed').map((j) => fileKey(j.file.name, j.file.size)),
    ])
    const fresh: File[] = []
    for (const f of files) {
      const k = fileKey(f.name, f.size)
      if (seen.has(k)) continue
      seen.add(k)
      fresh.push(f)
    }
    setSkipped(files.length - fresh.length)
    if (fresh.length) add(fresh, hostName)
  }

  const toggle = (id: string) => save(picked.includes(id) ? picked.filter((i) => i !== id) : [...picked, id])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" render={<a href={`/tv/${eventId}/slideshow`} target="_blank" rel="noreferrer" />}>
          <Monitor aria-hidden="true" /> Open slideshow on TV
        </Button>
        <Button size="sm" variant="outline" onClick={() => input.current?.click()}>
          <ImagePlus aria-hidden="true" /> Add photos
        </Button>
        {picked.length > 0 && (
          <Button size="sm" variant="ghost" onClick={() => save([])}>
            Clear picks
          </Button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            e.target.value = ''
            if (files.length) addFiles(files)
          }}
        />
      </div>
      <p className="text-sm font-medium" aria-live="polite">
        {picked.length
          ? `${picked.length} ${picked.length === 1 ? 'photo' : 'photos'} picked. They play in this order.`
          : photos.length
            ? 'Nothing picked yet, so the slideshow plays every photo in the album. Tap photos to pick just the ones you want.'
            : 'No photos in the album yet. Add some to get started.'}
        {saving && <span className="text-muted-foreground"> Saving…</span>}
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {skipped > 0 && (
        <p className="text-sm text-muted-foreground">
          Skipped {skipped} already in the album.
        </p>
      )}
      {jobs.length > 0 && (
        <div aria-label="Uploads" className="flex flex-col gap-2 rounded-xl bg-muted/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold" aria-live="polite">
              {busy
                ? `${done} of ${jobs.length} added… keep this page open and the screen on`
                : jobs.some((j) => j.state === 'failed')
                  ? `${done} of ${jobs.length} added. Some didn't make it.`
                  : `All ${done} added.`}
            </p>
            {!busy && (
              <Button size="sm" variant="ghost" onClick={() => { clear(); setSkipped(0) }}>
                <X aria-hidden="true" /> Dismiss
              </Button>
            )}
          </div>
          <span className="h-2 overflow-hidden rounded-full bg-card">
            <span
              className="block h-full rounded-full bg-event transition-[width] duration-300"
              style={{ width: `${Math.round((jobs.reduce((n, j) => n + (j.state === 'done' ? 1 : j.state === 'failed' ? 0 : j.progress), 0) / jobs.length) * 100)}%` }}
            />
          </span>
          <ul className="flex flex-col gap-2">
            {jobs
              .filter((j) => j.state !== 'done')
              .map((j) => (
                <li key={j.key} className="flex items-center gap-3">
                  <span className="size-10 shrink-0 overflow-hidden rounded-lg bg-card">
                    {j.preview && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={j.preview} alt="" className="size-full object-cover" />
                    )}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className={cn('truncate text-xs', j.state === 'failed' ? 'text-destructive' : 'text-muted-foreground')}>
                      {j.state === 'waiting' ? `Waiting · ${j.file.name}` : j.error || j.file.name}
                    </span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-card">
                      <span
                        className={cn('block h-full rounded-full transition-[width] duration-300', j.state === 'failed' ? 'bg-destructive' : 'bg-event')}
                        style={{ width: `${Math.round((j.state === 'failed' ? 1 : j.progress) * 100)}%` }}
                      />
                    </span>
                  </div>
                  {j.state === 'failed' && (
                    <Button size="sm" variant="outline" onClick={() => retry(j.key)}>
                      <RotateCcw aria-hidden="true" /> Retry
                    </Button>
                  )}
                </li>
              ))}
          </ul>
        </div>
      )}
      {photos.length > 0 && (
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
          {photos.map((p) => {
            const n = picked.indexOf(p.id)
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => toggle(p.id)}
                  aria-pressed={n >= 0}
                  aria-label={n >= 0 ? `Picked, number ${n + 1}. Tap to remove.` : 'Tap to pick for the slideshow'}
                  className={cn(
                    'relative block aspect-square w-full overflow-hidden rounded-xl bg-muted outline-offset-2',
                    n >= 0 ? 'outline-4 outline-event' : 'opacity-80 hover:opacity-100',
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.thumb} alt="" loading="lazy" className="size-full object-cover" />
                  {n >= 0 ? (
                    <span className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full border-2 border-foreground bg-event text-sm font-extrabold">
                      {n + 1}
                    </span>
                  ) : (
                    <span className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full border-2 border-foreground/40 bg-card/70">
                      <Check className="size-4 opacity-0" aria-hidden="true" />
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Photos you add here go into the party album too. On the TV only the photos show. Move the mouse or tap to bring up
        the controls. Keys: ← → step · P pause · F full screen.
      </p>
    </div>
  )
}
