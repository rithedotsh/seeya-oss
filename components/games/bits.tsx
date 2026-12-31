'use client'

import { useEffect, useState } from 'react'
import { AVATARS } from '@/lib/games/content'
import { INK, PEN, type Stroke } from '@/lib/games/engine'
import { cn } from '@/lib/utils'

export function Avatar({ n, className, title }: { n: number; className?: string; title?: string }) {
  const a = AVATARS[n % AVATARS.length]
  return (
    <span
      title={title}
      aria-hidden={title ? undefined : true}
      style={{ background: a.color }}
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-foreground text-xl leading-none',
        className,
      )}
    >
      {a.emoji}
    </span>
  )
}

/** Re-renders every quarter second while a deadline is running and returns seconds left. */
export function useSecondsLeft(deadline: number | null, now: () => number) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (deadline === null) return
    const t = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(t)
  }, [deadline])
  if (deadline === null) return null
  return Math.max(0, Math.ceil((deadline - now()) / 1000))
}

export function Clock({ left, className }: { left: number | null; className?: string }) {
  if (left === null) return null
  // Photo Bingo runs for minutes, so long clocks read 9:58 instead of 598.
  const long = left >= 100
  return (
    <span
      role="timer"
      aria-label={`${left} seconds left`}
      className={cn(
        'inline-flex size-14 items-center justify-center rounded-full border-2 border-foreground bg-card font-display text-2xl font-extrabold text-foreground tabular-nums',
        left <= 5 && 'animate-wobble bg-pop text-primary-foreground',
        className,
        long && 'w-auto min-w-14 px-3 text-lg',
      )}
    >
      {long ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : left}
    </span>
  )
}

// Quiz answers get a colour and a shape each, so colour-blind players can match phone to TV.
export const CHOICES = [
  { color: '#ff4f8b', shape: '▲', label: 'Triangle' },
  { color: '#4f8bff', shape: '◆', label: 'Diamond' },
  { color: '#f5b82e', shape: '●', label: 'Circle' },
  { color: '#2fb380', shape: '■', label: 'Square' },
]

/** A half-circle scale from 0 (left) to 100 (right). */
export function Dial({
  left,
  right,
  target,
  marks = [],
  value,
  className,
}: {
  left: string
  right: string
  target?: number | null
  marks?: { value: number; avatar: number; key: string }[]
  value?: number | null
  className?: string
}) {
  const point = (v: number, r: number) => {
    const a = Math.PI * (1 - v / 100)
    return [200 + r * Math.cos(a), 200 - r * Math.sin(a)]
  }
  const arc = (from: number, to: number, r: number) => {
    const [x1, y1] = point(Math.max(0, from), r)
    const [x2, y2] = point(Math.min(100, to), r)
    return `M200 200 L${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2} Z`
  }
  return (
    <div className={cn('flex w-full flex-col items-center', className)}>
      <svg viewBox="0 0 400 215" className="w-full" role="img" aria-label={`Scale from ${left} to ${right}`}>
        <defs>
          <linearGradient id="dial-face" x1="0" x2="1">
            <stop offset="0" stopColor="#4f8bff" />
            <stop offset="0.5" stopColor="#c38cf0" />
            <stop offset="1" stopColor="#ff4f8b" />
          </linearGradient>
        </defs>
        <path d="M20 200 A180 180 0 0 1 380 200 Z" fill="url(#dial-face)" stroke="#24143d" strokeWidth="4" />
        {typeof target === 'number' && (
          <g>
            <path d={arc(target - 18, target + 18, 176)} fill="#fff1c7" />
            <path d={arc(target - 10, target + 10, 176)} fill="#ffd23f" />
            <path d={arc(target - 4, target + 4, 176)} fill="#ff6b2c" />
          </g>
        )}
        {marks.map((m) => {
          const [x, y] = point(m.value, 150)
          return (
            <g key={m.key}>
              <line x1="200" y1="200" x2={x} y2={y} stroke="#24143d" strokeWidth="3" opacity="0.5" />
              <circle cx={x} cy={y} r="17" fill={AVATARS[m.avatar % AVATARS.length].color} stroke="#24143d" strokeWidth="3" />
              <text x={x} y={y + 7} textAnchor="middle" fontSize="20">
                {AVATARS[m.avatar % AVATARS.length].emoji}
              </text>
            </g>
          )
        })}
        {typeof value === 'number' &&
          (() => {
            const [x, y] = point(value, 170)
            return (
              <g>
                <line x1="200" y1="200" x2={x} y2={y} stroke="#24143d" strokeWidth="8" strokeLinecap="round" />
                <circle cx="200" cy="200" r="14" fill="#24143d" />
              </g>
            )
          })()}
      </svg>
      <div className="flex w-full justify-between gap-4 font-display font-extrabold">
        <span className="rounded-full bg-[#4f8bff] px-3 py-1 text-white">← {left}</span>
        <span className="rounded-full bg-[#ff4f8b] px-3 py-1 text-white">{right} →</span>
      </div>
    </div>
  )
}

export function strokePath(p: number[]) {
  let d = `M${p[0]} ${p[1]}`
  for (let i = 2; i < p.length; i += 2) d += ` L${p[i]} ${p[i + 1]}`
  if (p.length === 2) d += ` L${p[0] + 0.1} ${p[1]}`
  return d
}

/** Draws a Doodle Dash picture. Coordinates are 0–1000 on both axes. */
export function Doodle({ strokes, className }: { strokes: Stroke[]; className?: string }) {
  return (
    <svg viewBox="0 0 1000 1000" className={cn('aspect-square w-full rounded-2xl bg-white', className)} role="img" aria-label="Drawing">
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
  )
}
