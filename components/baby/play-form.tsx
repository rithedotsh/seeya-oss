'use client'

import { useActionState, useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, EyeOff } from 'lucide-react'
import { submitGuesses, type GuessState } from '@/app/actions/baby'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SubmitButton } from '@/components/submit-button'
import { cn } from '@/lib/utils'

type Photo = { id: string; src: string; w: number; h: number }

// Answer sheet that follows the TV slideshow: one baby per screen, names as a two-column radio grid.
// Answers live in state and go up as hidden inputs, so Back and Next never lose a pick.
export function BabyPlayForm({ token, photos, names }: { token: string; photos: Photo[]; names: string[] }) {
  const [state, action] = useActionState<GuessState, FormData>(submitGuesses.bind(null, token), null)
  const [player, setPlayer] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [step, setStep] = useState(0) // 0 = player name, 1..N = baby N
  const [showPhoto, setShowPhoto] = useState(false)
  const [hint, setHint] = useState('')

  const total = photos.length
  const photo = step > 0 ? photos[step - 1] : null
  const missing = photos.findIndex((p) => !answers[p.id])

  function go(to: number) {
    setHint('')
    setStep(to)
    window.scrollTo({ top: 0 })
  }

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (missing >= 0) {
          e.preventDefault()
          go(missing + 1)
          setHint(`Pick a name for Baby ${missing + 1} first.`)
        }
      }}
      className="flex flex-col gap-5"
    >
      <input type="hidden" name="player" value={player} />
      {photos.map((p) => (
        <input key={p.id} type="hidden" name={`p_${p.id}`} value={answers[p.id] ?? ''} />
      ))}

      {step === 0 ? (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="player" className="text-base font-bold">
              Player name
            </Label>
            <p className="text-xs text-muted-foreground">So we can score you.</p>
            <Input
              id="player"
              value={player}
              onChange={(e) => setPlayer(e.target.value)}
              maxLength={60}
              autoComplete="name"
              placeholder="E.g., John"
            />
          </div>
          <p className="text-sm text-muted-foreground">
            The host shows each baby on the TV. Pick a name for each one here, then submit at the end.
          </p>
          {hint && <p role="alert" className="text-sm font-medium text-destructive">{hint}</p>}
          <Button
            type="button"
            size="lg"
            onClick={() => (player.trim() ? go(1) : setHint('Add your name first.'))}
          >
            Start <ChevronRight aria-hidden="true" />
          </Button>
        </>
      ) : (
        photo && (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-3xl font-extrabold">Baby {step}</h2>
              <span className="text-sm text-muted-foreground">
                {step} of {total}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowPhoto((v) => !v)}
              className="flex items-center gap-2 self-start text-sm font-bold underline underline-offset-4"
            >
              {showPhoto ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              {showPhoto ? 'Hide photo' : 'Show photo'}
            </button>
            {showPhoto && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={photo.id}
                src={photo.src}
                alt={`Baby ${step}`}
                width={photo.w}
                height={photo.h}
                className="max-h-[45vh] w-full rounded-2xl bg-muted object-contain sticker-sm"
              />
            )}

            {/* Keyed by baby so each screen gets fresh radio inputs; reusing them across babies left
                React's checked tracking stale and blocked picking a name used on another baby. */}
            <fieldset key={photo.id} className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">Who is Baby {step}?</legend>
              <div className="grid grid-cols-2 gap-2">
                {names.map((n) => {
                  const checked = answers[photo.id] === n
                  return (
                    <label
                      key={n}
                      className={cn(
                        'flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-medium',
                        checked ? 'border-foreground bg-pop-soft font-bold' : 'border-input bg-card',
                      )}
                    >
                      <input
                        type="radio"
                        name={`pick_${photo.id}`}
                        checked={checked}
                        onChange={() => {
                          setHint('')
                          setAnswers((a) => ({ ...a, [photo.id]: n }))
                        }}
                        className="size-4 shrink-0 accent-[var(--pop)]"
                      />
                      <span className="min-w-0 flex-1 break-words">{n}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            {(hint || (state && !state.ok)) && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                {hint || state?.message}{' '}
                {!hint && state?.message.includes('already played') && (
                  <button type="button" onClick={() => go(0)} className="font-bold underline">
                    Change name
                  </button>
                )}
              </p>
            )}

            <div className="flex gap-2">
              <Button type="button" variant="outline" size="lg" onClick={() => go(step - 1)}>
                <ChevronLeft aria-hidden="true" /> Back
              </Button>
              {step < total ? (
                <Button type="button" size="lg" className="flex-1" onClick={() => go(step + 1)}>
                  Next <ChevronRight aria-hidden="true" />
                </Button>
              ) : (
                <SubmitButton pendingLabel="Sending…" className="flex-1">
                  Submit answers
                </SubmitButton>
              )}
            </div>
            <p className="text-center text-xs text-muted-foreground">
              {Object.keys(answers).length} of {total} answered. You can go back and change any answer before you submit.
            </p>
          </>
        )
      )}
    </form>
  )
}
