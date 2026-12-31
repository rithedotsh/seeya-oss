'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Maximize } from 'lucide-react'
import { NO_FULLSCREEN_NOTE, toggleFullscreen } from '@/components/baby/tv-controls'

// Bottom controls for the TV pages. Dimmed on a laptop until hovered, full strength on touch screens
// (which have no hover), with big tap targets so a phone can drive the show.
export function TvBar({ onBack, onNext, children }: { onBack: () => void; onNext: () => void; children?: ReactNode }) {
  const [note, setNote] = useState('')
  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(''), 6000)
    return () => clearTimeout(t)
  }, [note])

  return (
    <div className="flex flex-col gap-2 px-3 pb-safe-3 transition-opacity [@media(hover:hover)]:opacity-40 [@media(hover:hover)]:hover:opacity-100">
      {note && (
        <p role="status" className="mx-auto max-w-md rounded-xl bg-primary-foreground/15 px-3 py-2 text-center text-sm">
          {note}
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="rounded-full p-3 active:bg-primary-foreground/15" aria-label="Back">
          <ChevronLeft className="size-8" />
        </button>
        <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
          {children}
          <TvButton onClick={() => toggleFullscreen() || setNote(NO_FULLSCREEN_NOTE)}>
            <Maximize className="size-4" aria-hidden="true" /> Full screen
          </TvButton>
        </div>
        <button type="button" onClick={onNext} className="rounded-full p-3 active:bg-primary-foreground/15" aria-label="Next">
          <ChevronRight className="size-8" />
        </button>
      </div>
    </div>
  )
}

export function TvButton({ onClick, active, children }: { onClick: () => void; active?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-11 items-center gap-2 rounded-full px-3 py-2 active:bg-primary-foreground/15 ${active ? 'bg-primary-foreground/15' : ''}`}
    >
      {children}
    </button>
  )
}
