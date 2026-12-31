'use client'

import { PartyPopper, Rocket, Sparkles, type LucideIcon, Wind } from 'lucide-react'
import type { ThemeChoice } from '@/lib/themes'
import { cn } from '@/lib/utils'

const ICONS: Record<string, LucideIcon> = { confetti: PartyPopper, balloons: Wind, sparkle: Sparkles, fireworks: Rocket }

/** Picture tiles for every invite theme, with the ones that suit this kind of party first. */
export function ThemePicker({
  themes,
  kind,
  color,
  theme,
  onPick,
}: {
  themes: ThemeChoice[]
  kind: string
  color?: string
  theme: string
  onPick: (key: string) => void
}) {
  const sorted = [...themes].sort((a, b) => Number(b.bestFor.includes(kind)) - Number(a.bestFor.includes(kind)))
  return (
    <fieldset className="flex min-w-0 flex-col gap-2 md:col-span-2">
      <legend className="mb-2 text-sm font-medium">Invite theme</legend>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {sorted.map((t) => {
          const Icon = ICONS[t.key] ?? Sparkles
          const night = t.key === 'fireworks'
          return (
            <label
              key={t.key}
              className={cn(
                'flex cursor-pointer flex-col overflow-hidden rounded-xl bg-card text-sm sticker-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                theme === t.key && 'bg-foreground text-background ring-2 ring-foreground',
              )}
            >
              <input
                type="radio"
                name="theme"
                value={t.key}
                checked={theme === t.key}
                onChange={() => onPick(t.key)}
                className="sr-only"
              />
              {t.picture ? (
                <img src={t.picture} alt="" loading="lazy" className="aspect-[10/11] w-full object-cover" />
              ) : (
                <span
                  className="flex aspect-[10/11] w-full items-center justify-center"
                  style={night ? { background: '#120d45', color: '#f5c95c' } : { background: color, color: '#ffffff' }}
                >
                  <Icon className="size-9" aria-hidden="true" />
                </span>
              )}
              <span className="px-2 py-1.5 text-center text-xs leading-tight font-semibold sm:text-sm">{t.label}</span>
            </label>
          )
        })}
      </div>
      <p className="text-sm text-muted-foreground">
        If you add a cover photo above, it takes the place of the drawing and the moving pieces stay.{' '}
        <a href="/themes" target="_blank" className="font-medium underline underline-offset-4">
          See every theme full size
        </a>
      </p>
    </fieldset>
  )
}
