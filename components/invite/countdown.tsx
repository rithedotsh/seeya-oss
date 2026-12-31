'use client'

import { useEffect, useState } from 'react'

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return [
    { label: 'days', value: Math.floor(s / 86400) },
    { label: 'hrs', value: Math.floor((s % 86400) / 3600) },
    { label: 'min', value: Math.floor((s % 3600) / 60) },
    { label: 'sec', value: s % 60 },
  ]
}

export function Countdown({ startsAt, endsAt }: { startsAt: string; endsAt: string | null }) {
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const start = Date.parse(startsAt)
  const end = endsAt ? Date.parse(endsAt) : start + 3 * 3_600_000

  if (now !== null && now >= start) {
    return (
      <div className="countdown rounded-3xl bg-foreground p-5 text-center text-background sticker">
        <p className="font-display text-3xl font-extrabold">
          {now < end ? "It's party time!" : 'That was a good one.'}
        </p>
      </div>
    )
  }

  const parts = split(now === null ? 0 : start - now)

  return (
    <div className="countdown flex flex-col gap-3 rounded-3xl bg-foreground p-4 text-background sticker">
      <p className="text-center text-xs font-semibold tracking-[0.2em] uppercase opacity-70">
        The countdown is on
      </p>
      <div className="grid grid-cols-4 gap-2" role="timer" aria-live="off">
        {parts.map((p) => (
          <div key={p.label} className="flex flex-col items-center gap-1 [perspective:400px]">
            <span
              key={now === null ? 'x' : p.value}
              className="animate-flip-in flex h-16 w-full items-center justify-center rounded-xl bg-background font-display text-3xl font-extrabold text-foreground tabular-nums sm:h-20 sm:text-4xl"
            >
              {now === null ? '--' : String(p.value).padStart(2, '0')}
            </span>
            <span className="text-xs font-medium opacity-70">{p.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
