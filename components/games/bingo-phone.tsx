'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Check, Images, Loader2, Lock } from 'lucide-react'
import { useUploader } from '@/components/album/use-uploader'
import type { RoomAlbum } from '@/lib/games/album'
import type { BingoCard, View } from '@/lib/games/engine'
import { cn } from '@/lib/utils'

type Send = (body: Record<string, unknown>) => Promise<string>
type AlbumLink = RoomAlbum & { onUnlock: () => void }

/** Asks for the album password, so photos from the game can go in. Playing without it is fine too. */
export function AlbumGate({ album }: { album: AlbumLink }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [skipped, setSkipped] = useState(false)
  const skipKey = `seeya:bingo-skip:${album.token.slice(0, 8)}`
  useEffect(() => setSkipped(sessionStorage.getItem(skipKey) === '1'), [skipKey])
  const skip = (on: boolean) => {
    setSkipped(on)
    if (on) sessionStorage.setItem(skipKey, '1')
    else sessionStorage.removeItem(skipKey)
  }

  if (album.unlocked)
    return <p className="text-center text-xs font-semibold text-muted-foreground">Your photos go into the party album 📸</p>
  if (skipped)
    return (
      <p className="text-center text-xs font-semibold text-muted-foreground">
        Your photos stay on this phone.{' '}
        <button type="button" onClick={() => skip(false)} className="font-bold text-foreground underline underline-offset-4">
          Add them to the party album
        </button>
      </p>
    )
  return (
    <form
      className="flex flex-col gap-2 rounded-3xl bg-card p-4 sticker"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!pin.trim()) return setErr('Type the password first.')
        setBusy(true)
        const res = await fetch(`/api/album/${album.token}/unlock`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin }),
        }).catch(() => null)
        const data = res ? await res.json().catch(() => ({})) : {}
        setBusy(false)
        if (!res?.ok) return setErr(data.error ?? 'No connection. Try again.')
        setErr('')
        album.onUnlock()
      }}
    >
      <label htmlFor="album-pin" className="flex items-center gap-2 font-display text-lg font-extrabold">
        <Lock className="size-4" aria-hidden="true" /> Add your photos to the party album?
      </label>
      <p className="text-sm text-muted-foreground">Type the album password from the host. Your photos show on the TV too.</p>
      <div className="flex gap-2">
        <input
          id="album-pin"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={60}
          placeholder="Password"
          className="h-12 min-w-0 flex-1 rounded-full border-2 border-foreground bg-background px-4 font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        />
        <button
          type="submit"
          disabled={busy}
          className="press h-12 rounded-full border-2 border-foreground bg-primary px-5 font-extrabold text-primary-foreground disabled:opacity-50"
        >
          {busy ? 'Checking…' : 'Add'}
        </button>
      </div>
      {err && (
        <p role="alert" className="text-sm font-bold text-destructive">
          {err}
        </p>
      )}
      <button type="button" onClick={() => skip(true)} className="self-center py-1 text-sm font-bold underline underline-offset-4">
        Keep photos on my phone
      </button>
    </form>
  )
}

export function BingoPlay({ v, send, album }: { v: View; send: Send; album: AlbumLink | null }) {
  const squares = (v.card.squares as string[]) ?? []
  const order = (v.card.order as number[]) ?? []
  const mine = v.me?.mine as BingoCard | null
  const [open, setOpen] = useState<number | null>(null)
  const [err, setErr] = useState('')
  // Squares show as done the moment a photo is taken, without waiting for the server.
  const [quick, setQuick] = useState<Record<number, File>>({})
  const found = new Set([...Object.keys(mine?.cells ?? {}).map(Number), ...Object.keys(quick).map(Number)])
  const camera = useRef<HTMLInputElement>(null)
  const library = useRef<HTMLInputElement>(null)

  async function take(files: FileList | null) {
    const file = files?.[0]
    if (!file || open === null) return
    const cell = open
    setOpen(null)
    setErr('')
    setQuick((q) => ({ ...q, [cell]: file }))
    navigator.vibrate?.(40)
    const out = await send({ op: 'move', stage: 'snap', value: { cell } })
    if (out) {
      setErr(out)
      setQuick(({ [cell]: _gone, ...rest }) => rest)
    }
  }

  const label = open === null ? '' : squares[open]
  return (
    <>
      <ul className="grid grid-cols-3 gap-2" aria-label="Your bingo card">
        {order.map((cell) => (
          <Square
            key={cell}
            text={squares[cell]}
            done={found.has(cell)}
            active={open === cell}
            file={quick[cell] ?? null}
            item={mine?.cells[cell] ?? null}
            album={album}
            name={v.me?.name ?? ''}
            onTap={() => setOpen(open === cell ? null : cell)}
            onUploaded={(item) => send({ op: 'move', stage: 'snap', value: { cell, item } })}
          />
        ))}
      </ul>
      {err && (
        <p role="alert" className="text-center text-sm font-bold text-destructive">
          {err}
        </p>
      )}
      <section className="flex flex-col gap-3 rounded-3xl bg-card p-4 text-center sticker" aria-live="polite">
        {open === null ? (
          <p className="text-sm font-semibold">
            {mine?.lineAt ? 'Bingo! 🎉 Keep going, a full card ends the game.' : 'Tap a square, then snap it. Three in a row is bingo.'}
          </p>
        ) : (
          <>
            <p className="font-display text-xl leading-tight font-extrabold text-balance">{label}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => camera.current?.click()}
                className="press flex h-14 items-center justify-center gap-2 rounded-full border-2 border-foreground bg-primary font-extrabold text-primary-foreground"
              >
                <Camera className="size-5" aria-hidden="true" /> {found.has(open) ? 'Retake' : 'Take photo'}
              </button>
              <button
                type="button"
                onClick={() => library.current?.click()}
                className="press flex h-14 items-center justify-center gap-2 rounded-full border-2 border-foreground bg-card font-extrabold"
              >
                <Images className="size-5" aria-hidden="true" /> Choose one
              </button>
            </div>
          </>
        )}
      </section>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden data-testid="bingo-camera" onChange={(e) => (take(e.target.files), (e.target.value = ''))} />
      <input ref={library} type="file" accept="image/*" hidden data-testid="bingo-library" onChange={(e) => (take(e.target.files), (e.target.value = ''))} />
      {album && <AlbumGate album={album} />}
    </>
  )
}

/** One square. It looks after its own upload, so nine can be on their way at once and none get mixed up. */
function Square({
  text,
  done,
  active,
  file,
  item,
  album,
  name,
  onTap,
  onUploaded,
}: {
  text: string
  done: boolean
  active: boolean
  file: File | null
  item: string | null
  album: AlbumLink | null
  name: string
  onTap: () => void
  onUploaded: (item: string) => void
}) {
  const latest = useRef<File | null>(null)
  const { jobs, add, retry } = useUploader(album?.token ?? '', (m) => onUploaded(m.id))
  const canUpload = Boolean(album?.unlocked)
  // Runs when a photo is taken, and again if the album is unlocked after that.
  useEffect(() => {
    if (!file || !canUpload || latest.current === file) return
    latest.current = file
    add([file], name)
  }, [file, canUpload, add, name])

  const [local, setLocal] = useState<string | null>(null)
  useEffect(() => {
    if (!file) return setLocal(null)
    const url = URL.createObjectURL(file)
    setLocal(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const job = jobs[jobs.length - 1]
  const src = job?.preview ?? local ?? (item && album?.unlocked ? `/api/album/${album.token}/m/${item}/thumb` : null)
  const [broken, setBroken] = useState<string | null>(null)
  const onError = useCallback(() => setBroken(src), [src])
  const busy = job?.state === 'waiting' || job?.state === 'uploading'
  return (
    <li>
      <button
        type="button"
        onClick={() => (job?.state === 'failed' && !active ? (retry(job.key), onTap()) : onTap())}
        aria-pressed={done}
        aria-label={`${text}${done ? ', found' : ''}`}
        className={cn(
          'press relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-foreground p-1.5 text-center text-[13px] leading-tight font-bold text-balance',
          done ? 'bg-[#2fb380] text-white' : 'bg-card',
          active && 'ring-4 ring-ring',
        )}
      >
        {done && src && broken !== src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" onError={onError} className="absolute inset-0 size-full object-cover" />
        )}
        <span className={cn('relative', done && src && broken !== src && 'absolute inset-x-0 bottom-0 bg-foreground/70 px-1 py-0.5 text-[10px]')}>{text}</span>
        {done && (
          <span className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full border-2 border-foreground bg-[#2fb380] text-white">
            {busy ? <Loader2 className="size-3.5 animate-spin" aria-label="Adding to the album" /> : <Check className="size-4" aria-hidden="true" />}
          </span>
        )}
      </button>
      {job?.state === 'failed' && <p className="mt-1 text-center text-[10px] leading-tight font-semibold">Counted, but not in the album</p>}
    </li>
  )
}
