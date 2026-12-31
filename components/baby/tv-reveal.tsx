'use client'

import { useCallback, useEffect, useState } from 'react'
import { TvBar } from '@/components/baby/tv-bar'
import { toggleFullscreen, useSwipe } from '@/components/baby/tv-controls'
import { celebrate } from '@/lib/confetti'

type Photo = { id: string; src: string; name: string; correct: number }
type Player = { name: string; score: number }

// Full-screen reveal for the TV. Arrow keys or space step through: each baby, then its name, then the winners.
export function TvReveal({
  title,
  photos,
  players,
}: {
  title: string
  photos: Photo[]
  players: Player[]
}) {
  // Steps: title card, gallery of every baby, then two per photo (guess, reveal),
  // then a recap of every baby with its name, then the top 3.
  const first = 2
  const recap = first + photos.length * 2
  const last = recap + 1
  const [step, setStep] = useState(0)
  const go = useCallback((d: number) => setStep((s) => Math.min(last, Math.max(0, s + d))), [last])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (['ArrowRight', ' ', 'Enter', 'PageDown'].includes(e.key)) {
        e.preventDefault()
        go(1)
      } else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault()
        go(-1)
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  useSwipe(go)

  useEffect(() => {
    if (step === last && players.length) celebrate()
  }, [step, last, players.length])

  const inReveal = step >= first && step < recap
  const index = inReveal ? Math.floor((step - first) / 2) : -1
  const revealed = inReveal && (step - first) % 2 === 1
  const podium = players.slice(0, 3)
  const photo = index >= 0 ? photos[index] : null
  const playerCount = players.length

  return (
    <div className="fixed inset-0 flex flex-col bg-foreground text-primary-foreground select-none">
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        {step === 0 && (
          <div className="flex flex-col items-center gap-6 text-center">
            <p className="text-2xl font-bold opacity-80">{title}</p>
            <h1 className="font-display text-6xl font-extrabold md:text-8xl">Guess Who&apos;s the Baby?</h1>
            <p className="text-2xl">
              {photos.length} babies · {playerCount} {playerCount === 1 ? 'player' : 'players'}
            </p>
            <p className="text-base opacity-60">Press → or swipe to go on. Reload the page to pick up late answers.</p>
          </div>
        )}

        {(step === 1 || step === recap) && (
          <div className="flex h-full w-full flex-col items-center gap-4">
            <p className="font-display text-4xl font-extrabold">{step === 1 ? 'Meet the babies' : 'All the babies'}</p>
            <ol
              className="grid min-h-0 w-full flex-1 content-center gap-3"
              style={{ gridTemplateColumns: `repeat(${Math.min(6, Math.max(2, Math.ceil(Math.sqrt(photos.length * 1.6))))}, minmax(0, 1fr))` }}
            >
              {photos.map((p, i) => (
                <li key={p.id} className="relative overflow-hidden rounded-2xl bg-primary-foreground/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt={`Baby ${i + 1}`} className="aspect-square w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-foreground/80 px-2 py-1 text-center text-lg font-bold">
                    Baby {i + 1}
                    {step === recap ? ` · ${p.name}` : ''}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {photo && (
          <div className="flex h-full w-full flex-col items-center justify-center gap-5">
            <p className="font-display text-4xl font-extrabold">Baby {index + 1}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={photo.id}
              src={photo.src}
              alt={`Baby photo number ${index + 1}`}
              className="min-h-0 max-w-full flex-1 rounded-3xl object-contain"
            />
            <div className="flex h-28 flex-col items-center justify-center">
              {revealed ? (
                <div className="flex flex-col items-center gap-1 animate-pop-in">
                  <p className="font-display text-6xl font-extrabold text-pop">{photo.name}</p>
                  <p className="text-xl opacity-80">
                    {playerCount ? `${photo.correct} of ${playerCount} guessed right` : ''}
                  </p>
                </div>
              ) : (
                <p className="text-3xl opacity-70">Who is it?</p>
              )}
            </div>
          </div>
        )}

        {step === last && (
          <div className="flex w-full max-w-4xl flex-col items-center gap-10">
            <h2 className="font-display text-6xl font-extrabold">Top 3</h2>
            {podium.length ? (
              <ol className="flex w-full items-end justify-center gap-4">
                {[1, 0, 2].map((rank) => {
                  const p = podium[rank]
                  if (!p) return <li key={rank} className="flex-1" />
                  const height = ['h-64', 'h-44', 'h-32'][rank]
                  return (
                    <li key={rank} className="flex flex-1 flex-col items-center gap-3 animate-pop-in">
                      <span className="text-center font-display text-4xl font-extrabold">{p.name}</span>
                      <span className="text-2xl">
                        {p.score}/{photos.length} right
                      </span>
                      <div
                        className={`flex w-full items-start justify-center rounded-t-3xl pt-4 font-display text-6xl font-extrabold ${height} ${rank === 0 ? 'bg-pop' : 'bg-primary-foreground/15'}`}
                      >
                        {rank + 1}
                      </div>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className="text-2xl opacity-70">No one played yet.</p>
            )}
          </div>
        )}
      </div>

      <TvBar onBack={() => go(-1)} onNext={() => go(1)} />
    </div>
  )
}
