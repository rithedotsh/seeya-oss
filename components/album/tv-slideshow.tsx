'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize, Pause, Play, Timer } from 'lucide-react'
import { TvButton } from '@/components/baby/tv-bar'
import { NO_FULLSCREEN_NOTE, toggleFullscreen, useSwipe } from '@/components/baby/tv-controls'
import { cn } from '@/lib/utils'

const SPEEDS = [5, 8, 12] as const
const HIDE_AFTER_MS = 2500

// Photos-only slideshow for the TV. It starts playing right away and loops. Nothing but the photo is on
// screen while it plays: the controls show up only when someone moves the mouse, taps or presses a key,
// and fade away again after a moment.
export function TvSlideshow({ photos, emptyHref }: { photos: { id: string; src: string }[]; emptyHref: string }) {
  const n = photos.length
  const [index, setIndex] = useState(0)
  const [prev, setPrev] = useState<number | null>(null)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(8)
  const [controls, setControls] = useState(false)
  const [note, setNote] = useState('')
  const indexRef = useRef(0)
  indexRef.current = index
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const go = useCallback(
    (d: number) => {
      if (n < 2) return
      const i = indexRef.current
      setPrev(i)
      setIndex((i + d + n) % n)
    },
    [n],
  )

  const poke = useCallback(() => {
    setControls(true)
    if (hideTimer.current) clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setControls(false), HIDE_AFTER_MS)
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (['ArrowRight', ' ', 'Enter', 'PageDown'].includes(e.key)) {
        e.preventDefault()
        go(1)
      } else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault()
        go(-1)
      } else if (e.key === 'p' || e.key === 'P') {
        setPlaying((p) => !p)
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen()
        return
      } else return
      poke()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousemove', poke)
    window.addEventListener('touchstart', poke, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousemove', poke)
      window.removeEventListener('touchstart', poke)
    }
  }, [go, poke])

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current)
  }, [])

  useSwipe(go)

  useEffect(() => {
    if (!playing || n < 2) return
    const t = setTimeout(() => go(1), speed * 1000)
    return () => clearTimeout(t)
  }, [playing, index, speed, n, go])

  // Load the next two photos ahead so each one is ready before it fades in.
  useEffect(() => {
    for (const d of [1, 2]) {
      const p = photos[(index + d) % Math.max(1, n)]
      if (p) new Image().src = p.src
    }
  }, [index, n, photos])

  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(''), 6000)
    return () => clearTimeout(t)
  }, [note])

  if (!n) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-3 bg-black p-6 text-center text-primary-foreground">
        <p className="font-display text-3xl font-extrabold">No photos for the slideshow yet</p>
        <p className="opacity-70">
          Add some in the{' '}
          <a href={emptyHref} className="underline underline-offset-4">
            Album tab
          </a>
          , then reload this page.
        </p>
      </div>
    )
  }

  const layers = prev !== null && prev !== index ? [prev, index] : [index]

  return (
    <div className={cn('fixed inset-0 overflow-hidden bg-black text-primary-foreground select-none', !controls && 'cursor-none')}>
      {layers.map((i) => {
        const p = photos[i]
        const current = i === index
        return (
          <div key={`${p.id}-${current ? 'cur' : 'prev'}`} className={cn('absolute inset-0', current && 'animate-slide-fade')}>
            {/* The same photo, blurred, fills the edges so a tall phone photo doesn't sit between black bars. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt="" aria-hidden="true" className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-3xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt="" className="absolute inset-0 size-full object-contain" />
          </div>
        )
      })}

      <div
        className={cn(
          'absolute inset-x-0 bottom-0 flex flex-col gap-2 bg-gradient-to-t from-black/70 to-transparent px-3 pt-16 pb-safe-3 transition-opacity duration-500',
          controls ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        {note && (
          <p role="status" className="mx-auto max-w-md rounded-xl bg-primary-foreground/15 px-3 py-2 text-center text-sm">
            {note}
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => go(-1)} className="rounded-full p-3 active:bg-primary-foreground/15" aria-label="Back">
            <ChevronLeft className="size-8" />
          </button>
          <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
            <span className="px-2 tabular-nums opacity-70">
              {index + 1} / {n}
            </span>
            <TvButton onClick={() => setPlaying((p) => !p)} active={!playing}>
              {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
              {playing ? 'Pause' : 'Play'}
            </TvButton>
            <TvButton onClick={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])}>
              <Timer className="size-4" aria-hidden="true" /> {speed}s each
            </TvButton>
            <TvButton onClick={() => toggleFullscreen() || setNote(NO_FULLSCREEN_NOTE)}>
              <Maximize className="size-4" aria-hidden="true" /> Full screen
            </TvButton>
          </div>
          <button type="button" onClick={() => go(1)} className="rounded-full p-3 active:bg-primary-foreground/15" aria-label="Next">
            <ChevronRight className="size-8" />
          </button>
        </div>
      </div>
    </div>
  )
}
