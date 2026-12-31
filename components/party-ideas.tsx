'use client'

import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { AiPlanner } from '@/components/ai-planner'
import { ThemeDetails, type PlanContext } from '@/components/theme-board'
import type { PartyTheme } from '@/lib/party-ideas'
import { cn } from '@/lib/utils'

// A starting point for hosts who don't know where to begin: pick a theme, see the colors and
// the feel, then add the food and decor ideas to the menu and to-do list in one tap each.
// The last chip opens the AI planner, which runs on the host's own AI key.
export function PartyIdeas({
  themes,
  brief,
  ...ctx
}: PlanContext & { themes: PartyTheme[]; brief: string }) {
  const [id, setId] = useState(themes[0]?.id)
  const ai = id === 'ai'
  const theme = themes.find((t) => t.id === id) ?? themes[0]
  if (!theme) return null

  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Theme" className="flex flex-wrap gap-2">
        {themes.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={!ai && t.id === theme.id}
            onClick={() => setId(t.id)}
            className={cn(
              'flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-bold sticker-sm',
              !ai && t.id === theme.id ? 'bg-foreground text-background' : 'bg-card',
            )}
          >
            <span className="flex -space-x-1" aria-hidden="true">
              {t.palette.slice(0, 3).map((c) => (
                <span key={c} className="size-4 rounded-full border border-foreground/30" style={{ backgroundColor: c }} />
              ))}
            </span>
            {t.name}
          </button>
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={ai}
          onClick={() => setId('ai')}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold sticker-sm',
            ai ? 'bg-event text-primary-foreground' : 'bg-card',
          )}
        >
          <Sparkles className="size-4" aria-hidden="true" />
          Plan with AI
        </button>
      </div>

      {ai ? <AiPlanner brief={brief} ctx={ctx} /> : <ThemeDetails theme={theme} ctx={ctx} />}
    </div>
  )
}
