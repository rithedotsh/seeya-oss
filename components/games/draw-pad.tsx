'use client'

import { useEffect, useRef, useState } from 'react'
import { Eraser, Trash2, Undo2 } from 'lucide-react'
import { INK, MAX_STROKE_POINTS, PEN, type Stroke } from '@/lib/games/engine'
import { strokePath } from '@/components/games/bits'
import { cn } from '@/lib/utils'

/**
 * The Doodle Dash drawing pad on the artist's phone. Strokes are kept as 0–1000 coordinates and
 * the whole picture is sent a couple of times a second while drawing, so the TV fills in live.
 */
export function DrawPad({ initial, onChange }: { initial: Stroke[]; onChange: (strokes: Stroke[]) => void }) {
  const [strokes, setStrokes] = useState<Stroke[]>(initial)
  const [ink, setInk] = useState(0)
  const [pen, setPen] = useState(1)
  const live = useRef<Stroke | null>(null)
  const box = useRef<SVGSVGElement>(null)
  const dirty = useRef(false)
  const latest = useRef(strokes)
  latest.current = strokes
  const send = useRef(onChange)
  send.current = onChange

  const total = strokes.reduce((n, s) => n + s.p.length / 2, 0)
  const full = total >= MAX_STROKE_POINTS - 50

  // Send at most every 600 ms while something changed.
  useEffect(() => {
    const t = setInterval(() => {
      if (!dirty.current) return
      dirty.current = false
      send.current(latest.current)
    }, 600)
    return () => clearInterval(t)
  }, [])

  function pos(e: React.PointerEvent) {
    const r = box.current!.getBoundingClientRect()
    const x = Math.round(((e.clientX - r.left) / r.width) * 1000)
    const y = Math.round(((e.clientY - r.top) / r.height) * 1000)
    return [Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, y))]
  }

  function down(e: React.PointerEvent) {
    if (full) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const [x, y] = pos(e)
    live.current = { c: ink, w: pen, p: [x, y] }
    setStrokes((s) => [...s, live.current!])
  }

  function move(e: React.PointerEvent) {
    const s = live.current
    if (!s) return
    const [x, y] = pos(e)
    const lx = s.p[s.p.length - 2]
    const ly = s.p[s.p.length - 1]
    if (Math.hypot(x - lx, y - ly) < 8) return
    if (total >= MAX_STROKE_POINTS - 2) return
    s.p = [...s.p, x, y]
    setStrokes((all) => [...all.slice(0, -1), { ...s }])
  }

  function up() {
    if (!live.current) return
    live.current = null
    dirty.current = true
  }

  function change(next: Stroke[]) {
    setStrokes(next)
    dirty.current = true
  }

  return (
    <div className="flex flex-col gap-3">
      <svg
        ref={box}
        viewBox="0 0 1000 1000"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="aspect-square w-full touch-none rounded-2xl border-2 border-foreground bg-white"
        role="img"
        aria-label="Drawing pad"
      >
        {strokes.map((s, i) => (
          <path
            key={i}
            d={strokePath(s.p)}
            fill="none"
            stroke={INK[s.c]}
            strokeWidth={PEN[s.w]}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      {full && <p className="text-center text-xs font-bold text-destructive">The page is full! Undo a stroke to keep drawing.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5" role="radiogroup" aria-label="Colour">
          {INK.slice(0, 6).map((c, i) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={ink === i}
              aria-label={`Colour ${i + 1}`}
              onClick={() => setInk(i)}
              style={{ background: c }}
              className={cn('size-8 rounded-full border-2 border-foreground', ink === i && 'ring-3 ring-foreground ring-offset-2')}
            />
          ))}
          <button
            type="button"
            role="radio"
            aria-checked={ink === 6}
            aria-label="Eraser"
            onClick={() => {
              setInk(6)
              setPen(2)
            }}
            className={cn(
              'flex size-8 items-center justify-center rounded-full border-2 border-foreground bg-card',
              ink === 6 && 'ring-3 ring-foreground ring-offset-2',
            )}
          >
            <Eraser className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex gap-1.5" role="radiogroup" aria-label="Pen size">
          {PEN.map((w, i) => (
            <button
              key={w}
              type="button"
              role="radio"
              aria-checked={pen === i}
              aria-label={['Thin', 'Medium', 'Thick'][i]}
              onClick={() => setPen(i)}
              className={cn(
                'flex size-8 items-center justify-center rounded-full border-2 border-foreground bg-card',
                pen === i && 'bg-secondary ring-3 ring-foreground ring-offset-2',
              )}
            >
              <span className="rounded-full bg-foreground" style={{ width: 4 + i * 5, height: 4 + i * 5 }} />
            </button>
          ))}
        </div>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => change(strokes.slice(0, -1))}
          disabled={!strokes.length}
          className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-full border-2 border-foreground bg-card font-bold disabled:opacity-40"
        >
          <Undo2 className="size-4" aria-hidden="true" /> Undo
        </button>
        <button
          type="button"
          onClick={() => change([])}
          disabled={!strokes.length}
          className="press flex h-11 flex-1 items-center justify-center gap-2 rounded-full border-2 border-foreground bg-card font-bold disabled:opacity-40"
        >
          <Trash2 className="size-4" aria-hidden="true" /> Clear
        </button>
      </div>
    </div>
  )
}
