'use client'

import { useEffect, useState } from 'react'
import { Download, Film, Loader2, RotateCcw, Share } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { GIF_SHAPES, GIF_SPEEDS, MAX_GIF_FRAMES, makeGif, type GifShape, type GifSpeed } from '@/lib/gif-maker'
import { cn } from '@/lib/utils'

type Photo = { id: string; thumb: string; view: string }

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-sm font-medium">{label}</span>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-full px-3 py-1 text-sm font-bold sticker-sm',
            value === o.value ? 'bg-event text-primary-foreground' : 'bg-card',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// Pick a few album photos and get a looping GIF to drop into the group chat. It's all drawn in
// the browser, so nothing is uploaded and it costs nothing to run.
export function GifMaker({ photos, defaultCaption }: { photos: Photo[]; defaultCaption: string }) {
  const [picked, setPicked] = useState<string[]>([])
  const [speed, setSpeed] = useState<GifSpeed>('normal')
  const [shape, setShape] = useState<GifShape>('square')
  const [bounce, setBounce] = useState(false)
  const [caption, setCaption] = useState(defaultCaption)
  const [progress, setProgress] = useState<number | null>(null)
  const [gif, setGif] = useState<{ url: string; blob: Blob } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => () => void (gif && URL.revokeObjectURL(gif.url)), [gif])

  if (photos.length < 2) {
    return <p className="text-sm text-muted-foreground">Once there are at least two photos in the album, you can make a GIF here.</p>
  }

  function toggle(id: string) {
    setPicked((list) =>
      list.includes(id) ? list.filter((i) => i !== id) : list.length >= MAX_GIF_FRAMES ? list : [...list, id],
    )
  }

  async function make() {
    setError('')
    setProgress(0)
    try {
      const sources = picked.map((id) => photos.find((p) => p.id === id)!.view)
      const blob = await makeGif(sources, { speed, shape, bounce, caption }, (done, total) =>
        setProgress(Math.round((done / total) * 100)),
      )
      setGif({ url: URL.createObjectURL(blob), blob })
    } catch (e) {
      console.error('GIF failed:', e)
      setError("Couldn't make the GIF. Try fewer photos, or check the connection.")
    } finally {
      setProgress(null)
    }
  }

  async function share() {
    if (!gif) return
    const file = new File([gif.blob], 'party.gif', { type: 'image/gif' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
      } catch (e) {
        if ((e as Error).name !== 'AbortError') console.error('GIF share failed:', e)
      }
    } else {
      const a = document.createElement('a')
      a.href = gif.url
      a.download = 'party.gif'
      a.click()
    }
  }

  if (gif) {
    return (
      <div className="flex flex-col gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={gif.url} alt="Your party GIF" className="max-h-80 self-start rounded-lg sticker-sm" />
        <p className="text-sm text-muted-foreground">{(gif.blob.size / 1024 / 1024).toFixed(1)} MB</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={share} data-track="gif_share">
            <Share aria-hidden="true" /> Share GIF
          </Button>
          <Button variant="outline" size="sm" render={<a href={gif.url} download="party.gif" />} data-track="gif_download">
            <Download aria-hidden="true" /> Download
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setGif(null)}>
            <RotateCcw aria-hidden="true" /> Make another
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Tap photos in the order they should play (up to {MAX_GIF_FRAMES}). {picked.length > 0 && `${picked.length} picked.`}
      </p>
      <ul className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
        {photos.map((p) => {
          const n = picked.indexOf(p.id)
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => toggle(p.id)}
                aria-pressed={n >= 0}
                aria-label={n >= 0 ? `Remove photo ${n + 1} from the GIF` : 'Add this photo to the GIF'}
                className={cn(
                  'relative block aspect-square w-full overflow-hidden rounded-lg',
                  n >= 0 && 'ring-4 ring-event',
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumb} alt="" loading="lazy" className="size-full object-cover" />
                {n >= 0 && (
                  <span className="absolute top-1 left-1 flex size-6 items-center justify-center rounded-full bg-event text-xs font-bold text-primary-foreground">
                    {n + 1}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <Choice label="Speed" value={speed} options={GIF_SPEEDS} onChange={setSpeed} />
      <Choice label="Shape" value={shape} options={GIF_SHAPES} onChange={setShape} />
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={bounce} onChange={(e) => setBounce(e.target.checked)} className="size-4 accent-[var(--event)]" />
        Bounce (play forward, then back)
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Caption (optional)
        <Input value={caption} maxLength={40} onChange={(e) => setCaption(e.target.value)} placeholder="Happy birthday Maya!" />
      </label>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="button" className="self-start" disabled={picked.length < 2 || progress !== null} onClick={make} data-track="gif_make">
        {progress !== null ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Film aria-hidden="true" />}
        {progress !== null ? `Making… ${progress}%` : picked.length < 2 ? 'Pick at least 2 photos' : 'Make GIF'}
      </Button>
    </div>
  )
}
