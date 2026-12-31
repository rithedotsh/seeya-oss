import type { Occasion } from '@/lib/occasions'
import { cn } from '@/lib/utils'

/** The occasion's picture, or a drawn night sky for New Year's Eve. */
export function OccasionPicture({ occasion, className, eager }: { occasion: Occasion; className?: string; eager?: boolean }) {
  if (occasion.cover)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/covers/small/${occasion.cover}.jpg`}
        alt=""
        width={640}
        height={800}
        loading={eager ? 'eager' : 'lazy'}
        className={cn('object-cover', className)}
      />
    )
  return (
    <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={cn('bg-[#0d0b26]', className)}>
      {BURSTS.map((b) => (
        <g key={b.x} transform={`translate(${b.x} ${b.y})`} stroke={b.color} fill={b.color} strokeWidth="4" strokeLinecap="round">
          {Array.from({ length: 16 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 22.5})`}>
              <line x1={b.r * 0.3} x2={b.r * (i % 2 ? 0.7 : 0.85)} />
              <circle cx={b.r * (i % 2 ? 0.85 : 1)} r="3" stroke="none" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  )
}

const BURSTS = [
  { x: 215, y: 165, r: 125, color: '#f5c95c' },
  { x: 440, y: 120, r: 85, color: '#ff4f8b' },
  { x: 425, y: 295, r: 70, color: '#3dccc7' },
]

/** A made-up invite for the occasion, with the start of the reply form under it. */
export function OccasionInvite({ occasion, question }: { occasion: Occasion; question?: string }) {
  return (
    <div className="mx-auto w-full max-w-sm rotate-1 overflow-hidden rounded-3xl bg-card sticker" aria-hidden="true">
      <OccasionPicture occasion={occasion} eager className="h-64 w-full border-b-2 border-foreground" />
      <div className="flex flex-col gap-4 p-5">
        <div>
          <p className="text-sm font-bold text-muted-foreground">You’re invited to</p>
          <p className="font-display text-3xl leading-none font-extrabold">{occasion.sample.title}</p>
          <p className="mt-2 text-sm font-semibold">{occasion.sample.when}</p>
          <p className="text-sm font-semibold">{occasion.sample.where}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-sm font-bold">
          <span className="rounded-xl border-2 border-foreground bg-aqua py-2">Going</span>
          <span className="rounded-xl border-2 border-foreground/30 py-2">Maybe</span>
          <span className="rounded-xl border-2 border-foreground/30 py-2">Can’t</span>
        </div>
        <p className="flex justify-between rounded-xl bg-muted px-3 py-2 text-sm font-semibold">
          <span>2 adults, 1 kid</span>
          <span>Allergies: peanuts</span>
        </p>
        {question && (
          <p className="rounded-xl border-2 border-dashed border-foreground/40 px-3 py-2 text-sm font-semibold">{question}</p>
        )}
      </div>
    </div>
  )
}
