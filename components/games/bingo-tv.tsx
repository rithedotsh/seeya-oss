'use client'

import { useState } from 'react'
import { Crown } from 'lucide-react'
import { Avatar } from '@/components/games/bits'
import type { BingoPhoto, Reveal, View } from '@/lib/games/engine'
import { cn } from '@/lib/utils'

type Cards = Record<string, { order: number[]; found: number[] }>

/** The latest photos, each with who took it and which square it was for. */
function PhotoWall({ v, album, max, className }: { v: View; album: string; max: number; className?: string }) {
  const squares = (v.card.squares as string[]) ?? []
  const photos = ((v.card.photos as BingoPhoto[]) ?? []).slice(0, max)
  // A photo the host deleted mid-game drops out instead of showing as broken.
  const [gone, setGone] = useState<string[]>([])
  return (
    <ul className={cn('grid min-h-0 flex-1 auto-rows-fr grid-cols-3 gap-3 xl:grid-cols-4', className)}>
      {photos
        .filter((p) => !gone.includes(p.item))
        .map((p) => {
          const who = v.players.find((x) => x.id === p.playerId)
          return (
            <li key={p.item} className="animate-pop-in relative min-h-0 overflow-hidden rounded-2xl border-2 border-primary-foreground bg-primary-foreground/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/album/${album}/m/${p.item}/view`}
                alt={squares[p.cell]}
                onError={(e) => {
                  // Formats the phone couldn't make a copy of only have the original.
                  if (e.currentTarget.src.endsWith('/view')) e.currentTarget.src = `/api/album/${album}/m/${p.item}/orig`
                  else setGone((g) => [...g, p.item])
                }}
                className="absolute inset-0 size-full object-cover"
              />
              <p className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-foreground/75 px-2 py-1.5 text-sm leading-tight font-bold">
                <Avatar n={who?.avatar ?? 0} title={who?.name} className="size-7 text-sm" />
                <span className="line-clamp-2">{squares[p.cell]}</span>
              </p>
            </li>
          )
        })}
    </ul>
  )
}

function MiniCard({ order, found }: { order: number[]; found: number[] }) {
  return (
    <span className="grid shrink-0 grid-cols-3 gap-0.5" aria-hidden="true">
      {order.map((cell) => (
        <span key={cell} className={cn('size-4 rounded-[4px]', found.includes(cell) ? 'bg-[#7be0a6]' : 'bg-primary-foreground/20')} />
      ))}
    </span>
  )
}

export function BingoScreen({ v, album }: { v: View; album: string | null }) {
  const squares = (v.card.squares as string[]) ?? []
  const cards = (v.card.cards as Cards) ?? {}
  const photos = (v.card.photos as BingoPhoto[]) ?? []
  const wall = album && photos.length > 0
  const players = [...v.players].sort((a, b) => (cards[b.id]?.found.length ?? 0) - (cards[a.id]?.found.length ?? 0))
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] gap-8">
      <section className="flex min-h-0 flex-col gap-5">
        <h1 className="font-display text-4xl leading-tight font-extrabold xl:text-5xl">Find it. Snap it. Three in a row!</h1>
        {wall && <PhotoWall v={v} album={album} max={8} />}
        <ul className={cn('grid grid-cols-3 gap-3', !wall && 'min-h-0 flex-1 auto-rows-fr')} aria-label="Things to find">
          {squares.map((q, i) => {
            const n = Object.values(cards).filter((c) => c.found.includes(i)).length
            return (
              <li
                key={i}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-2xl bg-primary-foreground/10 font-display font-extrabold',
                  wall ? 'px-3 py-1.5 text-sm' : 'px-5 py-2 text-2xl leading-tight 2xl:text-4xl',
                )}
              >
                <span className="text-balance">{q}</span>
                {n > 0 && <span className="shrink-0 rounded-full bg-[#2fb380] px-2 text-base tabular-nums">{n}</span>}
              </li>
            )
          })}
        </ul>
      </section>
      <aside className="flex min-h-0 flex-col gap-2 overflow-hidden">
        <p className="text-sm font-bold opacity-70">CARDS</p>
        {players.map((p) => {
          const c = cards[p.id]
          return (
            <div key={p.id} className={cn('flex items-center gap-3 rounded-2xl px-3 py-2', p.done ? 'bg-pop' : 'bg-primary-foreground/10')}>
              <Avatar n={p.avatar} className="size-10 text-xl" />
              <span className="min-w-0 flex-1 truncate text-lg font-bold">
                {p.name}
                {p.done && <span className="block text-sm font-extrabold">BINGO!</span>}
              </span>
              <MiniCard order={c?.order ?? [0, 1, 2, 3, 4, 5, 6, 7, 8]} found={c?.found ?? []} />
            </div>
          )
        })}
      </aside>
    </div>
  )
}

export function BingoReveal({ v, r, album }: { v: View; r: Extract<Reveal, { kind: 'bingo' }>; album: string | null }) {
  const first = v.players.find((p) => p.id === r.first)
  const photos = (v.card.photos as BingoPhoto[]) ?? []
  return (
    <>
      <div className="flex items-center gap-5">
        {first && <Avatar n={first.avatar} className="animate-slap size-20 border-4 text-5xl" />}
        <h1 className="font-display text-4xl leading-tight font-extrabold text-balance xl:text-5xl">
          {first ? `${first.name} got bingo first!` : 'Time’s up! No bingo this time.'}
        </h1>
        {first && <Crown className="size-10 text-[#ffd23f]" aria-hidden="true" />}
      </div>
      {album && photos.length > 0 ? (
        <PhotoWall v={v} album={album} max={12} />
      ) : (
        <ul className="flex flex-col gap-3">
          {r.results.slice(0, 8).map((x) => {
            const p = v.players.find((y) => y.id === x.playerId)
            return (
              <li key={x.playerId} className="flex items-center gap-4 rounded-2xl bg-primary-foreground/10 px-4 py-3 text-xl font-bold">
                <Avatar n={p?.avatar ?? 0} className="size-10 text-xl" />
                <span className="flex-1 truncate">{p?.name}</span>
                <span>
                  {x.found} of 9 found{x.lines ? ` · ${x.lines} line${x.lines === 1 ? '' : 's'}` : ''}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
