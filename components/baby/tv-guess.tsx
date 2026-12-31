'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { LayoutGrid, Pause, Play } from 'lucide-react'
import { TvBar, TvButton } from '@/components/baby/tv-bar'
import { toggleFullscreen, useSwipe } from '@/components/baby/tv-controls'
import { cn } from '@/lib/utils'

const AUTO_SECONDS = 10

// Full-screen guessing slideshow for the TV, with no names. Guests answer on their phones or on paper.
// Order: title, all-babies sheet, Baby 1..N, then the sheet again. The host can park on the sheet
// (G or Home from anywhere), click a tile to open that baby, or let it advance on its own (P).
export function TvGuess({
  title,
  playLink,
  qr,
  photos,
}: {
  title: string
  playLink: string
  qr: string
  photos: { id: string; src: string }[]
}) {
  const n = photos.length
  const SHEET = 1
  const last = n + 2 // the sheet again, as the closing slide
  const [step, setStep] = useState(0)
  const [auto, setAuto] = useState(false)
  const go = useCallback((d: number) => setStep((s) => Math.min(last, Math.max(0, s + d))), [last])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (['ArrowRight', ' ', 'Enter', 'PageDown'].includes(e.key)) {
        e.preventDefault()
        go(1)
      } else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault()
        go(-1)
      } else if (e.key === 'g' || e.key === 'G' || e.key === 'Home') {
        e.preventDefault()
        setAuto(false)
        setStep(SHEET)
      } else if (e.key === 'p' || e.key === 'P') {
        setAuto((a) => !a)
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  useSwipe(go)

  // Auto-advance through the babies and stop on the closing sheet.
  useEffect(() => {
    if (!auto) return
    if (step >= last) {
      setAuto(false)
      return
    }
    const t = setTimeout(() => go(1), AUTO_SECONDS * 1000)
    return () => clearTimeout(t)
  }, [auto, step, last, go])

  const babyIndex = step >= 2 && step <= n + 1 ? step - 2 : -1
  const photo = babyIndex >= 0 ? photos[babyIndex] : null

  return (
    <div className="fixed inset-0 flex flex-col bg-foreground text-primary-foreground select-none">
      {/* While auto is on, a bar fills across the top so it's clear the next slide is coming. */}
      {auto && step < last && <AutoBar key={step} seconds={AUTO_SECONDS} />}
      {/* Preload every photo so slides change instantly. */}
      <div className="hidden">
        {photos.map((p) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.id} src={p.src} alt="" />
        ))}
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        {step === 0 && (
          <div className="flex max-h-full flex-col items-center gap-4 overflow-y-auto text-center sm:gap-6">
            <p className="text-lg font-bold opacity-80 sm:text-2xl">{title}</p>
            <h1 className="font-display text-4xl font-extrabold sm:text-6xl md:text-8xl">Guess who&apos;s the baby? 👶</h1>
            <p className="text-lg sm:text-2xl">Open the game on your phone and pick a name for each baby.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR code for the game link" className="size-36 rounded-2xl bg-white p-2 sm:size-48" />
            <p className="font-mono text-sm break-all opacity-80 sm:text-xl">{playLink}</p>
            <p className="text-sm opacity-60 sm:text-base">
              {n} babies. Press → or swipe to start.
              <span className="[@media(hover:none)]:hidden"> Keys: G all babies · P auto · F full screen.</span>
            </p>
          </div>
        )}
        {(step === SHEET || step === last) && (
          <div className="flex h-full w-full flex-col gap-3">
            <h2 className="text-center font-display text-4xl font-extrabold">
              {step === last ? "That's all the babies!" : `Meet the babies (${n})`}
            </h2>
            <Sheet photos={photos} onPick={(i) => setStep(i + 2)} />
          </div>
        )}
        {photo && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-4">
            <p className="font-display text-5xl font-extrabold">
              Baby {babyIndex + 1}
              <span className="ml-3 text-2xl font-bold opacity-60">of {n}</span>
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={photo.id}
              src={photo.src}
              alt={`Baby ${babyIndex + 1}`}
              className="min-h-0 max-w-full flex-1 rounded-3xl object-contain animate-pop-in"
            />
          </div>
        )}
      </div>
      <TvBar onBack={() => go(-1)} onNext={() => go(1)}>
        <TvButton
          onClick={() => {
            setAuto(false)
            setStep(SHEET)
          }}
        >
          <LayoutGrid className="size-4" aria-hidden="true" /> All babies
        </TvButton>
        <TvButton onClick={() => setAuto((a) => !a)} active={auto}>
          {auto ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
          {auto ? 'Stop auto' : `Auto ${AUTO_SECONDS}s`}
        </TvButton>
      </TvBar>
    </div>
  )
}

// Every baby on one screen, as big as the space allows. Picks the column count that gives the largest
// square tiles for the available width and height, so nothing scrolls on a TV.
function Sheet({ photos, onPick }: { photos: { id: string; src: string }[]; onPick: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 1600, h: 800 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const n = Math.max(1, photos.length)
  const gap = n > 40 ? 6 : 12
  let best = { cols: 1, size: 0 }
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols)
    const size = Math.min((box.w - gap * (cols - 1)) / cols, (box.h - gap * (rows - 1)) / rows)
    if (size > best.size) best = { cols, size }
  }
  const size = Math.max(40, Math.floor(best.size))
  const label = size < 90 ? 'text-xs' : size < 160 ? 'text-base' : 'text-2xl'

  return (
    <div ref={ref} className="flex min-h-0 flex-1 items-center justify-center overflow-hidden">
      <ol className="grid" style={{ gridTemplateColumns: `repeat(${best.cols}, ${size}px)`, gap }}>
        {photos.map((p, i) => (
          <li key={p.id} style={{ width: size, height: size }}>
            <button
              type="button"
              onClick={() => onPick(i)}
              className="relative block size-full overflow-hidden rounded-xl bg-primary-foreground/10"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt="" className="size-full object-cover" />
              <span className={cn('absolute inset-x-0 bottom-0 bg-foreground/80 px-1 py-0.5 text-center font-extrabold', label)}>
                Baby {i + 1}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

function AutoBar({ seconds }: { seconds: number }) {
  const [full, setFull] = useState(false)
  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setFull(true)))
    return () => cancelAnimationFrame(r)
  }, [])
  return (
    <div className="absolute inset-x-0 top-0 z-10 h-1.5 bg-primary-foreground/10">
      <div
        className="h-full bg-pop"
        style={{ width: full ? '100%' : '0%', transition: `width ${seconds}s linear` }}
      />
    </div>
  )
}
