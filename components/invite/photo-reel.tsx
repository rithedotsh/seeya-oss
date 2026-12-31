'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type ReelPhoto = { id: string; src: string; w: number; h: number }

const TILTS = ['-rotate-3', 'rotate-2', '-rotate-1', 'rotate-3', '-rotate-2', 'rotate-1']

export function PhotoReel({ photos, title }: { photos: ReelPhoto[]; title: string }) {
  const [active, setActive] = useState<number | null>(null)
  const touchX = useRef<number | null>(null)

  const go = useCallback(
    (d: number) => setActive((i) => (i === null ? i : (i + d + photos.length) % photos.length)),
    [photos.length],
  )

  useEffect(() => {
    if (active === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [active, go])

  return (
    <>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pt-3 pb-6 [scrollbar-width:none]">
        {photos.map((p, i) => (
          <li key={p.id} className="snap-center">
            <button
              type="button"
              onClick={() => setActive(i)}
              className={cn(
                'press block w-56 shrink-0 rounded-md bg-card p-2 pb-7 transition-transform hover:rotate-0 sticker sm:w-64',
                TILTS[i % TILTS.length],
              )}
            >
              <img
                src={p.src}
                alt={`Photo ${i + 1} for ${title}`}
                width={p.w}
                height={p.h}
                loading={i < 2 ? 'eager' : 'lazy'}
                className="aspect-[4/5] w-full rounded-sm border border-foreground/20 object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      {active !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo ${active + 1} of ${photos.length}`}
          className="fixed inset-0 z-50 flex animate-pop-in flex-col bg-foreground/95 text-background"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return
            const dx = e.changedTouches[0].clientX - touchX.current
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
            touchX.current = null
          }}
        >
          <div className="flex items-center justify-between px-4 pt-safe-3 pb-3">
            <span className="text-sm font-medium tabular-nums">
              {active + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={() => setActive(null)}
              className="flex size-11 items-center justify-center rounded-full bg-background/15"
              aria-label="Close photo"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-safe-6">
            <img
              key={photos[active].id}
              src={photos[active].src}
              alt={`Photo ${active + 1} for ${title}`}
              className="animate-pop-in max-h-full max-w-full rounded-xl object-contain"
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous photo"
                  className="absolute left-3 flex size-11 items-center justify-center rounded-full bg-background text-foreground sticker-sm"
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next photo"
                  className="absolute right-3 flex size-11 items-center justify-center rounded-full bg-background text-foreground sticker-sm"
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
