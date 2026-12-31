'use client'

import { useEffect, useRef, useState } from 'react'
import { NightSky } from '@/components/invite/night-sky'
import { celebrate } from '@/lib/confetti'
import { cn } from '@/lib/utils'

type Phase = 'sealed' | 'opening' | 'leaving' | 'gone'

export function EnvelopeIntro({
  slug,
  to,
  from,
  title,
  when,
  photo,
  photoPosition,
  stamp,
  color,
  skip,
  night = false,
  year = '',
}: {
  slug: string
  to: string
  from: string
  title: string
  when: string
  photo: string | null
  photoPosition: string
  stamp: { month: string; day: string }
  color: string
  skip: boolean
  night?: boolean
  year?: string
}) {
  const [phase, setPhase] = useState<Phase>(skip ? 'gone' : 'sealed')
  const buttonRef = useRef<HTMLButtonElement>(null)
  const finishedRef = useRef(false)
  const storageKey = `seeya-opened-${slug}`

  useEffect(() => {
    if (phase === 'gone') return
    if (sessionStorage.getItem(storageKey)) {
      setPhase('gone')
      return
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    buttonRef.current?.focus()
    return () => {
      document.body.style.overflow = previous
    }
  }, [phase === 'gone', storageKey]) // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'gone') return null

  const open = () => {
    if (phase !== 'sealed') return
    sessionStorage.setItem(storageKey, '1')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setPhase('gone')
      return
    }
    navigator.vibrate?.(18)
    setPhase('opening')
    // One tap: the note slides out with the who and when, a burst of confetti, then the invite.
    setTimeout(() => {
      celebrate(night ? ['#f5c95c', '#ff5fa2', '#5fe3ff', '#fff3c4'] : color)
      navigator.vibrate?.([10, 30, 10])
    }, 1000)
    setTimeout(finish, 2700)
  }

  function finish() {
    if (finishedRef.current) return
    finishedRef.current = true
    window.scrollTo({ top: 0 })
    setPhase('leaving')
    setTimeout(() => setPhase('gone'), 500)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your invitation"
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center gap-10 px-6 transition-all duration-500',
        night ? 'theme-midnight' : 'sprinkles bg-event-soft',
        phase === 'leaving' && 'pointer-events-none scale-110 opacity-0',
      )}
    >
      <p
        className={cn(
          'text-center font-display text-2xl font-bold text-balance transition-opacity duration-300',
          phase === 'sealed' ? 'animate-pop-in' : 'opacity-0',
        )}
      >
        {to ? (
          <>
            Psst, <span className="text-event">{to}</span>
          </>
        ) : (
          'Psst'
        )}
        <span className="mt-1 block text-base font-medium text-muted-foreground">
          {from ? `${from} sent you something` : "You've got an invite"}
        </span>
      </p>

      <button
        ref={buttonRef}
        type="button"
        onClick={open}
        data-open={phase !== 'sealed'}
        aria-label="Open the invitation"
        className={cn(
          'envelope relative block h-52 w-80 outline-none transition-[translate] duration-700 sm:h-60 sm:w-[22rem]',
          phase === 'sealed' ? 'animate-wobble' : 'translate-y-24',
        )}
      >
        {/* The note is a little postcard: party photo, a postage stamp with the date, then who and when. */}
        <span className="envelope-letter absolute inset-x-4 top-3 bottom-3 flex flex-col overflow-hidden rounded-lg bg-card text-left sticker-sm">
          <span className="relative h-[56%] shrink-0 overflow-hidden border-b-2 border-foreground">
            {photo ? (
              <img src={photo} alt="" className="size-full object-cover" style={{ objectPosition: photoPosition }} />
            ) : (
              <span className="relative block size-full">
                <NightSky skyline={false} />
                <span className="gold-text absolute inset-0 flex items-center justify-center font-display text-5xl font-extrabold tracking-tighter">
                  {year}
                </span>
              </span>
            )}
            <span className="absolute top-2 right-2 flex rotate-6 flex-col items-center rounded-sm border-2 border-dashed border-event bg-card px-2 py-1 leading-none shadow-sm">
              <span className="text-[10px] font-bold tracking-widest text-event uppercase">{stamp.month}</span>
              <span className="font-display text-xl font-extrabold">{stamp.day}</span>
            </span>
          </span>
          <span className="flex min-h-0 flex-1 flex-col justify-center gap-0.5 px-3">
            <span className="line-clamp-1 font-display text-lg leading-tight font-extrabold">{title}</span>
            <span className="line-clamp-1 text-[11px] font-semibold text-muted-foreground">{when}</span>
          </span>
        </span>
        <span className="absolute inset-0 rounded-xl bg-event sticker" />
        <span
          className="absolute inset-0 rounded-b-xl opacity-25"
          style={{
            background: 'var(--foreground)',
            clipPath: 'polygon(0 100%, 50% 45%, 100% 100%)',
          }}
        />
        <span
          className="envelope-flap absolute inset-x-0 top-0 h-[58%] border-x-2 border-t-2 border-foreground"
          style={{ background: color, filter: 'brightness(0.92)' }}
        />
        <span
          className={cn(
            'envelope-seal absolute top-[46%] left-1/2 flex size-14 -translate-x-1/2 items-center justify-center rounded-full font-display text-2xl font-extrabold sticker-sm',
            night ? 'bg-[#120f33] text-[#f5c95c]' : 'bg-pop text-primary-foreground',
          )}
        >
          {night && !from ? '✦' : (from || title).trim().charAt(0).toUpperCase() || 'S'}
        </span>
      </button>

      <p
        className={cn(
          'flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity',
          phase !== 'sealed' && 'opacity-0',
        )}
      >
        Tap the envelope to open
      </p>
    </div>
  )
}
