'use client'

import { packsFor, type GameKind } from '@/lib/games/engine'
import { cn } from '@/lib/utils'

/** The question packs a game has, as pills. Shows nothing for games without packs. */
export function PackPicker({
  kind,
  pack,
  onPick,
  className,
  on,
  off,
}: {
  kind: GameKind
  pack: string
  onPick: (id: string) => void
  className: string
  on: string
  off: string
}) {
  const packs = packsFor(kind)
  if (packs.length < 2) return null
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pack">
      {packs.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onPick(p.id)}
          aria-pressed={pack === p.id}
          className={cn('rounded-full border-2 font-bold', className, pack === p.id ? on : off)}
        >
          {p.emoji} {p.title}
        </button>
      ))}
    </div>
  )
}
