'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Camera, Check, ImagePlus, Play, RotateCcw, Settings, Trash2, X } from 'lucide-react'
import { AlbumViewer } from '@/components/album/album-viewer'
import { HostOffer } from '@/components/host-offer'
import { useUploader } from '@/components/album/use-uploader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { AlbumMedia } from '@/lib/album'
import { fileKey, formatDuration } from '@/lib/album-media'
import { cn } from '@/lib/utils'

type Filter = 'all' | 'photo' | 'video' | 'mine'
const NAME_KEY = 'seeya_album_name'

function readName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}
function saveName(n: string) {
  try {
    localStorage.setItem(NAME_KEY, n)
  } catch {}
}

export function AlbumApp({
  token,
  title,
  initial,
  uploadsOpen: initialOpen,
  approval: initialApproval,
  isHost,
  hostName,
  manageHref,
  offer,
}: {
  token: string
  title: string
  initial: AlbumMedia[]
  uploadsOpen: boolean
  approval: boolean
  isHost: boolean
  hostName: string
  manageHref: string | null
  /** "Throw your own" link for guests who replied to the party. */
  offer: string | null
}) {
  const [items, setItems] = useState(initial)
  const [uploadsOpen, setUploadsOpen] = useState(initialOpen)
  const [approval, setApproval] = useState(initialApproval)
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<number | null>(null)
  const [editing, setEditing] = useState<AlbumMedia | null>(null)
  const [askName, setAskName] = useState(false)
  const [name, setName] = useState('')
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => setName(readName() || (isHost ? hostName : '')), [isHost, hostName])

  const addItem = useCallback((item: AlbumMedia) => {
    setItems((list) => [item, ...list.filter((i) => i.id !== item.id)])
  }, [])
  const { jobs, add, retry, retryAll, clear, busy } = useUploader(token, addItem)
  const [skipped, setSkipped] = useState(0)

  // Guests often pick the same photos again ("did that go through?"). Skip anything already in the
  // album from this phone, or already on its way, so only what's missing goes up.
  const addFiles = (files: File[]) => {
    const seen = new Set([
      ...items.flatMap((i) => (i.fileKey ? [i.fileKey] : [])),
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
    if (fresh.length) add(fresh, name.trim())
  }

  const shown = useMemo(
    () =>
      items.filter((i) =>
        filter === 'all' ? true : filter === 'mine' ? i.mine : i.kind === filter,
      ),
    [items, filter],
  )
  const counts = useMemo(
    () => ({
      photo: items.filter((i) => i.kind === 'photo').length,
      video: items.filter((i) => i.kind === 'video').length,
      mine: items.filter((i) => i.mine).length,
    }),
    [items],
  )

  // Pick up everyone else's uploads every so often while the page is open.
  const refresh = useCallback(async () => {
    const res = await fetch(`/api/album/${token}/items`, { cache: 'no-store' }).catch(() => null)
    if (res?.status === 401 || res?.status === 404) return window.location.reload()
    if (!res?.ok) return
    const data = await res.json()
    setUploadsOpen(data.uploadsOpen)
    setApproval(data.approval)
    setItems(data.items)
  }, [token])
  const openRef = useRef(open)
  openRef.current = open
  useEffect(() => {
    const tick = () => {
      // Don't reshuffle the photos under someone who is swiping through them.
      if (document.visibilityState === 'visible' && openRef.current === null && !busy) refresh()
    }
    const t = setInterval(tick, 20000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [refresh, busy])

  // The phone's back button closes the viewer instead of leaving the album.
  const openViewer = (i: number) => {
    setOpen(i)
    history.pushState({ albumViewer: true }, '')
  }
  const closeViewer = useCallback(() => {
    if (history.state?.albumViewer) history.back()
    else setOpen(null)
  }, [])
  useEffect(() => {
    const onPop = () => {
      setOpen(null)
      setEditing(null)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const startUpload = () => {
    if (!name.trim()) return setAskName(true)
    picker.current?.click()
  }

  const updated = (item: AlbumMedia) => setItems((list) => list.map((i) => (i.id === item.id ? item : i)))
  const removed = (id: string) => {
    const at = shown.findIndex((i) => i.id === id)
    setItems((list) => list.filter((i) => i.id !== id))
    if (open !== null) {
      if (shown.length <= 1) closeViewer()
      else setOpen(Math.min(at, shown.length - 2))
    }
  }

  const failedJobs = jobs.filter((j) => j.state === 'failed')
  const doneJobs = jobs.filter((j) => j.state === 'done').length
  const waitingJobs = jobs.filter((j) => j.state === 'waiting').length
  const shownJobs = jobs.filter((j) => j.state === 'uploading' || j.state === 'failed')
  const overall = jobs.length ? jobs.reduce((sum, j) => sum + (j.state === 'done' ? 1 : j.state === 'failed' ? 0 : j.progress), 0) / jobs.length : 0

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col pb-safe-28">
      <header className="sprinkles mx-3 mt-safe-3 flex flex-col gap-3 rounded-3xl bg-event p-5 text-primary-foreground sticker sm:mx-4">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-foreground sticker-sm">
            <Camera className="size-6" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="font-display text-2xl leading-tight font-extrabold text-balance sm:text-3xl">{title}</h1>
            <p className="text-sm font-bold">
              Party photos &amp; videos 📸 · {items.length} {items.length === 1 ? 'thing' : 'things'} so far
            </p>
          </div>
          {manageHref && (
            <Button variant="outline" size="sm" render={<a href={manageHref} />}>
              <Settings aria-hidden="true" /> Manage
            </Button>
          )}
        </div>
        <p className="text-sm leading-relaxed">
          {uploadsOpen || isHost
            ? 'Add the pics and videos you took, and see everyone else’s. Only people with the link and password can see them.'
            : 'The host has closed uploads, but you can still look and download.'}
          {approval && !isHost && uploadsOpen && ' The host checks new ones before everyone sees them.'}
        </p>
      </header>

      <nav aria-label="Filter" className="sticky top-0 z-20 -mb-1 bg-background/90 px-3 pt-3 pb-2 backdrop-blur sm:px-4">
        <ul className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {(
            [
              ['all', `All ${items.length}`],
              ['photo', `Photos ${counts.photo}`],
              ['video', `Videos ${counts.video}`],
              ['mine', `Mine ${counts.mine}`],
            ] as [Filter, string][]
          ).map(([f, label]) => (
            <li key={f}>
              <button
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={cn(
                  'h-9 rounded-full border-2 border-foreground px-3.5 text-sm font-bold whitespace-nowrap',
                  filter === f ? 'bg-foreground text-background' : 'bg-card',
                )}
              >
                {label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {(jobs.length > 0 || skipped > 0) && (
        <section aria-label="Uploads" aria-live="polite" className="mx-3 mt-2 flex flex-col gap-2 rounded-2xl bg-card p-3 sticker-sm sm:mx-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-col">
              <p className="text-sm font-bold">
                {busy
                  ? `Uploading… ${doneJobs} of ${jobs.length} done`
                  : failedJobs.length
                    ? `${failedJobs.length} didn’t make it${doneJobs ? ` · ${doneJobs} added` : ''}`
                    : doneJobs
                      ? `${doneJobs === 1 ? "Added" : `All ${doneJobs} added`}. Thank you! 🎉`
                      : 'Already in the album'}
              </p>
              {busy && <p className="text-xs text-muted-foreground">Keep this page open until it’s done.</p>}
            </div>
            {!busy && failedJobs.length > 0 && (
              <Button size="sm" variant="outline" onClick={() => retryAll()}>
                <RotateCcw aria-hidden="true" /> Retry all
              </Button>
            )}
            {!busy && (
              <Button size="sm" variant="ghost" onClick={() => { clear(); setSkipped(0) }} aria-label="Dismiss">
                <X aria-hidden="true" />
              </Button>
            )}
          </div>
          {jobs.length > 0 && (busy || failedJobs.length > 0) && (
            <span className="h-2 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-event transition-[width] duration-300" style={{ width: `${Math.round(overall * 100)}%` }} />
            </span>
          )}
          {skipped > 0 && (
            <p className="text-xs text-muted-foreground">
              Skipped {skipped} you’d already added.
            </p>
          )}
          {shownJobs.length > 0 && (
            <ul className="flex flex-col gap-2">
              {shownJobs.map((j) => (
                <li key={j.key} className="flex items-center gap-3">
                  <span className="size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {j.preview && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={j.preview} alt="" className="size-full object-cover" />
                    )}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate text-xs text-muted-foreground">{j.error || j.file.name}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-muted">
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
          )}
          {waitingJobs > 0 && <p className="text-xs text-muted-foreground">{waitingJobs} more waiting their turn</p>}
        </section>
      )}

      {shown.length ? (
        <ul className="mt-2 grid grid-cols-3 gap-0.5 sm:mx-4 sm:grid-cols-4 sm:gap-1 md:grid-cols-5 lg:grid-cols-6">
          {shown.map((m, i) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => openViewer(i)}
                className="group relative block aspect-square w-full overflow-hidden bg-muted sm:rounded-md"
                aria-label={`${m.kind === 'video' ? 'Video' : 'Photo'}${m.name ? ` from ${m.name}` : ''}`}
              >
                {m.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.thumb}
                    alt=""
                    loading={i < 24 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="size-full object-cover transition-transform duration-200 group-active:scale-95"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-muted-foreground">
                    <Play className="size-8" aria-hidden="true" />
                  </span>
                )}
                {m.kind === 'video' && (
                  <span className="absolute right-1 bottom-1 flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[11px] font-bold text-white">
                    <Play className="size-3 fill-current" aria-hidden="true" />
                    {formatDuration(m.duration)}
                  </span>
                )}
                {m.pending && (
                  <span className="absolute inset-x-1 top-1 truncate rounded-full bg-amber-300 px-1.5 py-0.5 text-center text-[10px] font-bold text-black">
                    {isHost ? 'Needs OK' : 'Waiting for host'}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mx-3 mt-6 flex flex-col items-center gap-2 rounded-3xl bg-card p-8 text-center sticker-sm sm:mx-4">
          <ImagePlus className="size-10" aria-hidden="true" />
          <p className="font-display text-xl font-extrabold">
            {filter === 'all' ? 'No photos yet' : filter === 'mine' ? 'You haven’t added any yet' : `No ${filter}s yet`}
          </p>
          {(uploadsOpen || isHost) && <p className="text-sm text-muted-foreground">Be the first! Tap the button below.</p>}
        </div>
      )}

      {offer && items.length > 0 && (
        <div className="mx-3 mt-6 sm:mx-4">
          <HostOffer href={offer} at="album" className="mx-auto max-w-md" />
        </div>
      )}

      {(uploadsOpen || isHost) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-safe-4">
          <Button size="lg" onClick={startUpload} className="pointer-events-auto h-14 w-full max-w-sm text-base">
            <ImagePlus aria-hidden="true" className="size-5" /> Add photos &amp; videos
          </Button>
        </div>
      )}
      <input
        ref={picker}
        type="file"
        multiple
        accept="image/*,video/*"
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          if (files.length) addFiles(files)
          e.target.value = ''
        }}
      />

      {askName && (
        <NameSheet
          initial={name}
          onCancel={() => setAskName(false)}
          onSave={(n) => {
            setName(n)
            saveName(n)
            setAskName(false)
            // Opening the file picker straight from the tap keeps phones happy.
            picker.current?.click()
          }}
        />
      )}

      {open !== null && shown[open] && (
        <AlbumViewer items={shown} index={open} onIndex={setOpen} onClose={closeViewer} onEdit={setEditing} />
      )}

      {editing && (
        <EditSheet
          token={token}
          item={editing}
          isHost={isHost}
          onClose={() => setEditing(null)}
          onSaved={(item) => {
            updated(item)
            setEditing(null)
          }}
          onRemoved={(id) => {
            setEditing(null)
            removed(id)
          }}
        />
      )}
    </main>
  )
}

function Sheet({ children, onClose, label }: { children: React.ReactNode; onClose: () => void; label: string }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md animate-pop-in rounded-t-3xl bg-card p-5 pb-safe-5 text-foreground sm:rounded-3xl sm:pb-5 sm:sticker"
      >
        {children}
      </div>
    </div>
  )
}

function NameSheet({ initial, onSave, onCancel }: { initial: string; onSave: (n: string) => void; onCancel: () => void }) {
  const [value, setValue] = useState(initial)
  return (
    <Sheet onClose={onCancel} label="Your name">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) onSave(value.trim())
        }}
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-extrabold">What&apos;s your name?</h2>
          <p className="text-sm text-muted-foreground">So everyone knows who took the good ones.</p>
        </div>
        <Input autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder="Your name" maxLength={60} />
        <Button type="submit" size="lg" disabled={!value.trim()}>
          Pick photos &amp; videos
        </Button>
      </form>
    </Sheet>
  )
}

function EditSheet({
  token,
  item,
  isHost,
  onClose,
  onSaved,
  onRemoved,
}: {
  token: string
  item: AlbumMedia
  isHost: boolean
  onClose: () => void
  onSaved: (item: AlbumMedia) => void
  onRemoved: (id: string) => void
}) {
  const [caption, setCaption] = useState(item.caption)
  const [name, setName] = useState(item.name)
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const url = `/api/album/${token}/item/${item.id}`

  async function save(extra: Record<string, unknown> = {}) {
    setBusy(true)
    setError('')
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caption, name, ...extra }),
    }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : {}
    setBusy(false)
    if (!res?.ok) return setError(data.error ?? 'Could not save. Try again.')
    onSaved(data.item)
  }

  async function remove() {
    setBusy(true)
    const res = await fetch(url, { method: 'DELETE' }).catch(() => null)
    setBusy(false)
    if (!res?.ok) return setError('Could not remove it. Try again.')
    onRemoved(item.id)
  }

  return (
    <Sheet onClose={onClose} label="Edit">
      {confirm ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-xl font-extrabold">Remove this {item.kind}?</h2>
            <p className="text-sm text-muted-foreground">It&apos;s gone for everyone, for good.</p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setConfirm(false)} disabled={busy}>
              Keep it
            </Button>
            <Button
              onClick={remove}
              disabled={busy}
              className="border-destructive bg-destructive text-white shadow-none hover:bg-destructive/90"
            >
              <Trash2 aria-hidden="true" /> {busy ? 'Removing…' : 'Remove'}
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <h2 className="font-display text-xl font-extrabold">Edit {item.kind}</h2>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Caption
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={2}
              maxLength={300}
              placeholder="Say something about it (optional)"
              className="w-full rounded-xl border-2 border-input bg-card px-3 py-2 text-sm font-normal outline-none focus-visible:border-pop"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Added by
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </label>
          {error && <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              <Check aria-hidden="true" /> {busy ? 'Saving…' : 'Save'}
            </Button>
            {isHost && item.pending && (
              <Button type="button" variant="outline" disabled={busy} onClick={() => save({ status: 'live' })}>
                OK it for everyone
              </Button>
            )}
            <Button type="button" variant="ghost" className="ml-auto text-destructive" onClick={() => setConfirm(true)}>
              <Trash2 aria-hidden="true" /> Remove
            </Button>
          </div>
        </form>
      )}
    </Sheet>
  )
}
