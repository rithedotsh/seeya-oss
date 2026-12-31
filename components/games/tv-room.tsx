'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ChevronRight, Crown, Loader2, Maximize, Play, RotateCcw, Square, X } from 'lucide-react'
import { Avatar, CHOICES, Clock, Dial, Doodle, useSecondsLeft } from '@/components/games/bits'
import { NO_FULLSCREEN_NOTE, toggleFullscreen } from '@/components/baby/tv-controls'
import { useRoom, type Snapshot } from '@/components/games/use-room'
import { BingoReveal, BingoScreen } from '@/components/games/bingo-tv'
import { PackPicker } from '@/components/games/pack-picker'
import { nextLabel } from '@/components/games/player-room'
import { GAME_KINDS, GAMES, placeOf, winnerLine, type PublicPlayer, type Reveal, type Stroke, type View } from '@/lib/games/engine'
import { celebrate } from '@/lib/confetti'
import { cn } from '@/lib/utils'


// The big screen. Open it on a laptop or smart TV browser and cast or plug into the TV.
// It shows the join code, runs the clock and the reveals, and has the host's buttons.
export function TvRoom({ code, initial, qr, joinUrl }: { code: string; initial: Snapshot; qr: string; joinUrl: string }) {
  const { snap, error, send, now } = useRoom(code, { tv: true, initial })
  const [note, setNote] = useState('')
  useEffect(() => {
    if (!note) return
    const t = setTimeout(() => setNote(''), 6000)
    return () => clearTimeout(t)
  }, [note])

  const s = snap ?? initial
  const v = s.view
  const run = async (body: Record<string, unknown>) => {
    const err = await send(body)
    if (err) setNote(err)
  }
  const left = useSecondsLeft(v.deadline, now)

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-foreground text-primary-foreground select-none">
      <Backdrop color={GAMES[v.kind].color} />
      <header className="relative flex items-center gap-4 px-6 pt-5 md:px-10">
        <Link href="/games" className="font-display text-xl font-extrabold tracking-tight opacity-80 hover:opacity-100">
          seeya<span className="text-pop">!</span> games
        </Link>
        {v.phase !== 'lobby' && (
          <span className="rounded-full bg-primary-foreground/10 px-3 py-1 text-sm font-bold">
            {GAMES[v.kind].emoji} {GAMES[v.kind].title}
            {v.phase !== 'final' && v.rounds > 1 && ` · Round ${v.round + 1} of ${v.rounds}`}
          </span>
        )}
        <span className="ml-auto rounded-full bg-primary-foreground/10 px-4 py-1.5 text-base font-bold md:text-lg">
          {joinUrl.replace(/^https?:\/\//, '').replace(/\/[A-Z]{4}$/, '')} · <span className="font-mono tracking-widest text-pop">{code}</span>
        </span>
        <Clock left={left} className="size-16 text-3xl" />
      </header>

      <main className="relative flex min-h-0 flex-1 flex-col px-6 py-4 md:px-10">
        <Screen key={`${v.game}-${v.round}-${v.phase}-${v.card.spot ?? ''}`} v={v} album={s.album?.token ?? null} qr={qr} joinUrl={joinUrl} run={run} code={code} title={s.room.title} />
      </main>

      <footer className="relative flex items-center gap-3 px-6 pb-5 md:px-10">
        <PlayerStrip v={v} />
        <div className="ml-auto flex shrink-0 items-center gap-2 transition-opacity [@media(hover:hover)]:opacity-50 [@media(hover:hover)]:hover:opacity-100">
          {(note || error) && (
            <p role="status" className="max-w-sm rounded-xl bg-primary-foreground/15 px-3 py-2 text-sm">
              {note || error}
            </p>
          )}
          {v.phase !== 'lobby' && v.phase !== 'final' && (
            <TvButton onClick={() => run({ op: 'cmd', cmd: 'end' })}>
              <Square className="size-4" aria-hidden="true" /> End game
            </TvButton>
          )}
          {(v.phase === 'play' || v.phase === 'vote' || v.phase === 'clue') && (
            <TvButton onClick={() => run({ op: 'cmd', cmd: 'next' })}>Skip timer</TvButton>
          )}
          <TvButton onClick={() => toggleFullscreen() || setNote(NO_FULLSCREEN_NOTE)}>
            <Maximize className="size-4" aria-hidden="true" /> Full screen
          </TvButton>
        </div>
      </footer>
    </div>
  )
}

function Backdrop({ color }: { color: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-1/3 -left-1/4 size-[70vmax] rounded-full opacity-25 blur-3xl transition-colors duration-1000" style={{ background: color }} />
      <div className="absolute -right-1/4 -bottom-1/2 size-[60vmax] rounded-full bg-pop opacity-15 blur-3xl" />
    </div>
  )
}

function TvButton({ onClick, children, className }: { onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('flex min-h-11 items-center gap-2 rounded-full bg-primary-foreground/10 px-4 py-2 text-sm font-bold hover:bg-primary-foreground/20', className)}
    >
      {children}
    </button>
  )
}

function BigAction({ onClick, children, disabled }: { onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="press flex h-16 items-center justify-center gap-3 rounded-full border-2 border-primary-foreground bg-pop px-8 font-display text-2xl font-extrabold text-primary-foreground shadow-[4px_4px_0_0_var(--primary-foreground)] disabled:opacity-50"
    >
      {children}
    </button>
  )
}

function PlayerStrip({ v }: { v: View }) {
  const counting = v.phase === 'play' || v.phase === 'vote' || v.phase === 'clue'
  const done = v.players.filter((p) => p.done).length
  if (v.phase === 'lobby') return <span className="text-sm opacity-70">{v.players.length} joined · up to 24</span>
  return (
    <div className="flex min-w-0 items-center gap-3">
      {counting && (
        <span className="shrink-0 rounded-full bg-primary-foreground/10 px-3 py-1 text-sm font-bold tabular-nums">
          {done}/{v.phase === 'clue' ? 1 : v.players.length - (v.turn ? 1 : 0)} {v.kind === 'bingo' ? 'have bingo' : 'in'}
        </span>
      )}
      <ul className="flex min-w-0 gap-1.5 overflow-hidden">
        {v.players.map((p) => (
          <li key={p.id} className="relative">
            <Avatar n={p.avatar} title={p.name} className={cn('size-9 text-lg transition-opacity', counting && !p.done && p.id !== v.turn && 'opacity-40')} />
            {counting && p.done && (
              <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-[#2fb380] text-[10px] font-bold">✓</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Screen({
  v,
  album,
  qr,
  joinUrl,
  run,
  code,
  title,
}: {
  v: View
  album: string | null
  qr: string
  joinUrl: string
  run: (b: Record<string, unknown>) => Promise<void>
  code: string
  title: string | null
}) {
  if (v.phase === 'lobby') return <Lobby v={v} album={Boolean(album)} qr={qr} joinUrl={joinUrl} run={run} code={code} title={title} />
  if (v.phase === 'final') return <Final v={v} run={run} />
  if (v.phase === 'reveal' && v.reveal) return <RevealScreen v={v} album={album} r={v.reveal} run={run} />
  switch (v.kind) {
    case 'quiz':
      return <QuizScreen v={v} />
    case 'zingers':
      return v.phase === 'vote' ? <ZingerBallot v={v} /> : <PromptScreen v={v} prompt={String(v.card.prompt)} hint="Write your funniest answer on your phone ✍️" />
    case 'likely':
      return <PromptScreen v={v} prompt={String(v.card.prompt)} hint="Pick someone on your phone 👉" />
    case 'dial':
      return <DialScreen v={v} />
    case 'doodle':
      return <DoodleScreen v={v} />
    case 'whosaid':
      return v.phase === 'vote' ? (
        <WhoScreen v={v} />
      ) : (
        <PromptScreen v={v} prompt={String(v.card.prompt)} hint="Answer on your phone. Don’t say it out loud 🤫" />
      )
    case 'bingo':
      return <BingoScreen v={v} album={album} />
  }
}

function Lobby({
  v,
  album,
  qr,
  joinUrl,
  run,
  code,
  title,
}: {
  v: View
  album: boolean
  qr: string
  joinUrl: string
  run: (b: Record<string, unknown>) => Promise<void>
  code: string
  title: string | null
}) {
  const info = GAMES[v.kind]
  const [busy, setBusy] = useState(false)
  return (
    <div className="grid min-h-0 flex-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="flex min-h-0 flex-col justify-center gap-5">
        {title && <p className="text-lg font-bold opacity-80">{title}</p>}
        <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance xl:text-7xl">Grab your phone!</h1>
        <div className="flex items-center gap-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={`QR code for ${joinUrl}`} className="size-40 rounded-2xl bg-white p-2 xl:size-52" />
          <div className="flex flex-col gap-2">
            <p className="text-xl font-semibold opacity-90">Scan, or go to</p>
            <p className="font-display text-2xl font-extrabold xl:text-3xl">{joinUrl.replace(/^https?:\/\//, '').replace(/\/[A-Z]{4}$/, '')}</p>
            <p className="text-xl font-semibold opacity-90">and type</p>
            <p className="flex gap-2">
              {code.split('').map((c, i) => (
                <span
                  key={i}
                  className="flex size-14 items-center justify-center rounded-xl border-2 border-primary-foreground bg-pop font-mono text-4xl font-extrabold xl:size-16"
                >
                  {c}
                </span>
              ))}
            </p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Players">
          {v.players.map((p) => (
            <li key={p.id} className="group animate-pop-in relative flex items-center gap-2 rounded-full bg-primary-foreground/10 py-1 pr-3 pl-1">
              <Avatar n={p.avatar} className="size-9 text-lg" />
              <span className="font-bold">{p.name}</span>
              {p.lead && <Crown className="size-4 text-[#ffd23f]" aria-label="Game captain" />}
              <button
                type="button"
                onClick={() => run({ op: 'cmd', cmd: 'kick', args: { playerId: p.id } })}
                aria-label={`Remove ${p.name}`}
                className="ml-1 hidden rounded-full p-1 hover:bg-primary-foreground/20 group-hover:block focus-visible:block"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
          {!v.players.length && <li className="text-lg opacity-70">Waiting for players…</li>}
        </ul>
      </section>

      <section className="flex min-h-0 flex-col gap-4 rounded-3xl bg-primary-foreground/5 p-5">
        {/* The list scrolls on a short screen; Start always stays in view. */}
        <div className="-m-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-1">
        <div className="grid grid-cols-3 gap-2 xl:grid-cols-4">
          {GAME_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => run({ op: 'cmd', cmd: 'select', args: { kind: k } })}
              aria-pressed={v.kind === k}
              className={cn(
                'flex flex-col items-start rounded-2xl border-2 px-3 py-2 text-left transition-transform',
                v.kind === k ? 'scale-[1.02] border-primary-foreground' : 'border-transparent bg-primary-foreground/5 hover:bg-primary-foreground/10',
              )}
              style={v.kind === k ? { background: GAMES[k].color } : undefined}
            >
              <span className="text-2xl" aria-hidden="true">
                {GAMES[k].emoji}
              </span>
              <span className="font-display text-base leading-tight font-extrabold">{GAMES[k].title}</span>
              <span className="text-xs font-semibold opacity-80">{GAMES[k].minPlayers}+ players</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-extrabold xl:text-3xl">
            {info.emoji} {info.title}
          </h2>
          <p className="text-base leading-snug opacity-90 xl:text-lg">{info.tagline}</p>
        </div>
        <PackPicker
          kind={v.kind}
          pack={v.pack}
          onPick={(pack) => run({ op: 'cmd', cmd: 'select', args: { pack } })}
          className="px-3 py-1 text-sm"
          on="border-primary-foreground bg-primary-foreground/20"
          off="border-primary-foreground/20"
        />
        {v.kind === 'bingo' && (
          <p className="text-sm font-semibold opacity-80">
            {album
              ? 'Photos go into your party album and show up here. Guests type the album password once.'
              : 'Photos stay on each phone. To collect them, open the game room from a party whose album is on.'}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold opacity-80">{info.unit ?? 'Rounds'}</span>
          {[0, ...info.lengths].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => run({ op: 'cmd', cmd: 'select', args: { length: n } })}
              aria-pressed={v.length === n}
              className={cn('rounded-full border-2 px-3 py-1 text-sm font-bold', v.length === n ? 'border-primary-foreground bg-primary-foreground/20' : 'border-primary-foreground/20')}
            >
              {n === 0 ? 'Auto' : n}
            </button>
          ))}
        </div>
        <ol className="flex flex-col gap-1 text-base opacity-80">
          {info.howTo.map((h, i) => (
            <li key={i}>
              {i + 1}. {h}
            </li>
          ))}
        </ol>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <BigAction
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              await run({ op: 'cmd', cmd: 'start' })
              setBusy(false)
            }}
          >
            {busy ? <Loader2 className="size-6 animate-spin" aria-hidden="true" /> : <Play className="size-6" aria-hidden="true" />} Start
          </BigAction>
          <p className="text-sm opacity-70">The first player to join gets a 👑 and can start from their phone too.</p>
        </div>
      </section>
    </div>
  )
}

function PromptScreen({ v, prompt, hint }: { v: View; prompt: string; hint: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
      <h1 className="animate-pop-in max-w-5xl font-display text-5xl leading-[1.05] font-extrabold text-balance xl:text-7xl">{prompt}</h1>
      <p className="text-2xl font-semibold opacity-80">{hint}</p>
      <Waiters v={v} />
    </div>
  )
}

function Waiters({ v }: { v: View }) {
  return (
    <ul className="flex max-w-5xl flex-wrap justify-center gap-3">
      {v.players
        .filter((p) => p.id !== v.turn)
        .map((p) => (
          <li key={p.id} className={cn('flex flex-col items-center gap-1 transition-all', p.done ? 'scale-110' : 'opacity-40')}>
            <Avatar n={p.avatar} className="size-14 text-2xl" />
            <span className="max-w-24 truncate text-sm font-bold">{p.name}</span>
          </li>
        ))}
    </ul>
  )
}

function QuizScreen({ v }: { v: View }) {
  const options = (v.card.options as string[]) ?? []
  return (
    <div className="flex flex-1 flex-col gap-8">
      <p className="text-center text-lg font-bold opacity-70">{String(v.card.pack)}</p>
      <h1 className="animate-pop-in mx-auto max-w-5xl text-center font-display text-4xl leading-tight font-extrabold text-balance xl:text-6xl">
        {String(v.card.question)}
      </h1>
      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-2 gap-4">
        {options.map((o, i) => (
          <div
            key={i}
            style={{ background: CHOICES[i].color }}
            className="flex items-center gap-4 rounded-3xl border-2 border-primary-foreground px-6 py-4 font-display text-3xl font-extrabold xl:text-4xl"
          >
            <span className="text-4xl" aria-label={CHOICES[i].label}>
              {CHOICES[i].shape}
            </span>
            {o}
          </div>
        ))}
      </div>
    </div>
  )
}

function WhoScreen({ v }: { v: View }) {
  const spots = Number(v.card.spots ?? 1)
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <p className="text-2xl font-semibold opacity-80">{String(v.card.prompt)}</p>
      <h1 className="animate-pop-in max-w-5xl rounded-[2rem] bg-card px-10 py-8 font-display text-5xl leading-[1.05] font-extrabold text-balance text-foreground sticker xl:text-7xl">
        “{String(v.card.text)}”
      </h1>
      <p className="font-display text-3xl font-extrabold">
        Who said it?{spots > 1 && <span className="ml-3 text-xl opacity-70">Answer {Number(v.card.spot) + 1} of {spots}</span>}
      </p>
      <Waiters v={v} />
    </div>
  )
}

function ZingerBallot({ v }: { v: View }) {
  const entries = (v.card.entries as { i: number; text: string }[]) ?? []
  return (
    <div className="flex flex-1 flex-col gap-6">
      <h1 className="text-center font-display text-4xl font-extrabold text-balance xl:text-5xl">{String(v.card.prompt)}</h1>
      <p className="-mt-3 text-center text-xl font-semibold opacity-80">Vote for your favourite on your phone</p>
      <ul className={cn('mx-auto grid w-full max-w-6xl gap-4', entries.length > 4 ? 'grid-cols-3' : 'grid-cols-2')}>
        {entries.map((e, n) => (
          <li
            key={e.i}
            className="animate-pop-in rounded-3xl bg-card p-5 font-display text-2xl leading-snug font-extrabold text-foreground sticker xl:text-3xl"
            style={{ animationDelay: `${n * 120}ms` }}
          >
            {e.text}
          </li>
        ))}
      </ul>
    </div>
  )
}

function DialScreen({ v }: { v: View }) {
  const turn = v.players.find((p) => p.id === v.turn)
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6">
      {v.phase === 'clue' ? (
        <h1 className="flex items-center gap-4 font-display text-4xl font-extrabold xl:text-5xl">
          <Avatar n={turn?.avatar ?? 0} className="size-16 text-3xl" /> {turn?.name} is thinking of a clue…
        </h1>
      ) : (
        <>
          <p className="text-2xl font-semibold opacity-80">{turn?.name}&apos;s clue</p>
          <h1 className="animate-pop-in -mt-4 font-display text-6xl font-extrabold xl:text-8xl">“{String(v.card.clue)}”</h1>
        </>
      )}
      <Dial left={String(v.card.left)} right={String(v.card.right)} className="max-w-3xl text-2xl" />
      {v.phase === 'play' && <p className="text-xl font-semibold opacity-80">Slide to your guess on your phone 🎯</p>}
    </div>
  )
}

function DoodleScreen({ v }: { v: View }) {
  const artist = v.players.find((p) => p.id === v.turn)
  const feed = (v.card.feed as { playerId: string; text: string }[]) ?? []
  const solved = v.players.filter((p) => p.done)
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)] gap-8">
      <div className="flex min-h-0 items-center justify-center">
        <Doodle strokes={(v.card.strokes as Stroke[]) ?? []} className="h-full max-h-full w-auto border-4 border-primary-foreground" />
      </div>
      <aside className="flex min-h-0 flex-col gap-4">
        <p className="flex items-center gap-3 text-xl font-bold">
          <Avatar n={artist?.avatar ?? 0} className="size-12 text-2xl" /> {artist?.name} is drawing
        </p>
        <p className="font-mono text-4xl font-bold tracking-[0.3em]" aria-label="Letters in the word">
          {String(v.card.hint)}
        </p>
        <div className="flex flex-col gap-2">
          <p className="text-sm font-bold opacity-70">GUESSES</p>
          {feed.map((f, i) => {
            const p = v.players.find((x) => x.id === f.playerId)
            return (
              <p key={`${f.playerId}-${i}`} className="animate-slide-fade truncate rounded-xl bg-primary-foreground/10 px-3 py-2 text-lg">
                <b>{p?.name}:</b> {f.text}
              </p>
            )
          })}
        </div>
        {solved.length > 0 && (
          <div className="mt-auto flex flex-col gap-2">
            <p className="text-sm font-bold opacity-70">GOT IT</p>
            {solved.map((p) => (
              <p key={p.id} className="animate-pop-in flex items-center gap-2 rounded-xl bg-[#2fb380] px-3 py-2 text-lg font-bold">
                <Avatar n={p.avatar} className="size-8 text-base" /> {p.name}
              </p>
            ))}
          </div>
        )}
      </aside>
    </div>
  )
}

function Leaderboard({ v, deltas }: { v: View; deltas: Record<string, number> }) {
  const ranked = [...v.players].sort((a, b) => b.score - a.score).slice(0, 8)
  return (
    <ol className="flex flex-col gap-2">
      {ranked.map((p, i) => (
        <li key={p.id} className="animate-slide-fade flex items-center gap-3 rounded-2xl bg-primary-foreground/10 px-3 py-2" style={{ animationDelay: `${i * 80}ms` }}>
          <span className="w-6 text-center font-display text-xl font-extrabold opacity-70">{placeOf(v.players, p.score)}</span>
          <Avatar n={p.avatar} className="size-9 text-lg" />
          <span className="min-w-0 flex-1 truncate text-lg font-bold">{p.name}</span>
          {deltas[p.id] ? <span className="font-bold text-[#7be0a6]">+{deltas[p.id]}</span> : null}
          <span className="w-20 text-right font-display text-xl font-extrabold tabular-nums">{p.score.toLocaleString()}</span>
        </li>
      ))}
    </ol>
  )
}

function RevealScreen({ v, album, r, run }: { v: View; album: string | null; r: Reveal; run: (b: Record<string, unknown>) => Promise<void> }) {
  return (
    <div className="grid min-h-0 flex-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,26rem)]">
      <section className="flex min-h-0 flex-col justify-center gap-6">
        {r.kind === 'bingo' ? <BingoReveal v={v} r={r} album={album} /> : <RevealBody v={v} r={r} />}
      </section>
      <aside className="flex min-h-0 flex-col gap-4">
        <h2 className="font-display text-2xl font-extrabold">Scores</h2>
        <Leaderboard v={v} deltas={r.deltas} />
        <div className="mt-auto">
          <BigAction onClick={() => run({ op: 'cmd', cmd: 'next' })}>
            {nextLabel(v)} <ChevronRight className="size-6" aria-hidden="true" />
          </BigAction>
        </div>
      </aside>
    </div>
  )
}

function name(v: View, id: string): PublicPlayer | undefined {
  return v.players.find((p) => p.id === id)
}

function RevealBody({ v, r }: { v: View; r: Exclude<Reveal, { kind: 'bingo' }> }) {
  switch (r.kind) {
    case 'quiz': {
      const options = (v.card.options as string[]) ?? []
      const max = Math.max(1, ...r.counts)
      return (
        <>
          <h1 className="font-display text-4xl leading-tight font-extrabold text-balance">{String(v.card.question)}</h1>
          <div className="flex flex-col gap-3">
            {options.map((o, i) => (
              <div
                key={i}
                className={cn(
                  'relative flex items-center gap-4 overflow-hidden rounded-2xl border-2 px-5 py-3 font-display text-2xl font-extrabold',
                  i === r.correct ? 'animate-slap border-primary-foreground' : 'border-transparent opacity-50',
                )}
              >
                <span className="absolute inset-y-0 left-0 transition-all duration-700" style={{ width: `${(r.counts[i] / max) * 100}%`, background: CHOICES[i].color }} />
                <span className="relative">{CHOICES[i].shape}</span>
                <span className="relative flex-1">{o}</span>
                <span className="relative tabular-nums">{r.counts[i]}</span>
                {i === r.correct && <span className="relative">✓</span>}
              </div>
            ))}
          </div>
        </>
      )
    }
    case 'zingers': {
      const top = r.entries[0]?.voters.length ?? 0
      return (
        <>
          <h1 className="font-display text-3xl font-extrabold text-balance opacity-90">{String(v.card.prompt ?? '')}</h1>
          <ul className="flex flex-col gap-3">
            {r.entries.slice(0, 6).map((e, i) => {
              const p = name(v, e.playerId)
              const best = top > 0 && e.voters.length === top
              return (
                <li
                  key={e.playerId}
                  className={cn('animate-slide-fade flex items-center gap-4 rounded-3xl p-4', best ? 'bg-card text-foreground sticker' : 'bg-primary-foreground/10')}
                  style={{ animationDelay: `${i * 150}ms` }}
                >
                  <Avatar n={p?.avatar ?? 0} className="size-12 text-2xl" />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-2xl leading-snug font-extrabold">{e.text}</p>
                    <p className="text-sm font-bold opacity-70">{p?.name}</p>
                  </div>
                  {best && <Crown className="size-8 text-pop" aria-label="Room favourite" />}
                  <span className="font-display text-3xl font-extrabold tabular-nums">{e.voters.length}</span>
                </li>
              )
            })}
          </ul>
        </>
      )
    }
    case 'whosaid': {
      const authors = r.authors.map((id) => name(v, id)).filter(Boolean) as PublicPlayer[]
      const right = r.guesses.filter((g) => r.authors.includes(g.pick))
      const wrong = r.guesses.filter((g) => !r.authors.includes(g.pick))
      if (!r.authors.length) return <h1 className="font-display text-4xl font-extrabold">Nobody answered this one!</h1>
      return (
        <>
          <p className="text-xl font-semibold opacity-80">{String(v.card.prompt ?? '')}</p>
          <h1 className="-mt-3 font-display text-4xl leading-tight font-extrabold text-balance xl:text-5xl">“{r.text}”</h1>
          <div className="flex flex-wrap items-end gap-6">
            {authors.map((a) => (
              <div key={a.id} className="animate-slap flex items-center gap-5">
                <Avatar n={a.avatar} className="size-28 border-4 text-6xl" />
                <p className="font-display text-5xl font-extrabold">{a.name}!</p>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-3 text-lg font-bold">
            <p className="flex flex-wrap items-center gap-2">
              {right.length ? 'Got it:' : 'Nobody got it!'}
              {right.map((g) => (
                <span key={g.playerId} className="flex items-center gap-2 rounded-full bg-[#2fb380] py-1 pr-4 pl-1">
                  <Avatar n={name(v, g.playerId)?.avatar ?? 0} className="size-9 text-lg" /> {name(v, g.playerId)?.name}
                </span>
              ))}
            </p>
            {wrong.length > 0 && (
              <p className="flex flex-wrap items-center gap-2">
                Fooled:
                {wrong.map((g) => (
                  <span key={g.playerId} className="flex items-center gap-2 rounded-full bg-primary-foreground/10 py-1 pr-4 pl-1">
                    <Avatar n={name(v, g.playerId)?.avatar ?? 0} className="size-9 text-lg" /> {name(v, g.playerId)?.name}
                    <span className="text-sm opacity-70">said {name(v, g.pick)?.name}</span>
                  </span>
                ))}
              </p>
            )}
          </div>
        </>
      )
    }
    case 'likely': {
      const winners = r.top.map((id) => name(v, id)).filter(Boolean) as PublicPlayer[]
      return (
        <>
          <h1 className="font-display text-3xl font-extrabold text-balance opacity-90">{String(v.card.prompt ?? '')}</h1>
          {winners.length ? (
            <div className="flex flex-wrap items-end gap-6">
              {winners.map((w) => (
                <div key={w.id} className="animate-slap flex flex-col items-center gap-2">
                  <Crown className="size-12 text-[#ffd23f]" aria-hidden="true" />
                  <Avatar n={w.avatar} className="size-32 border-4 text-7xl" />
                  <p className="font-display text-4xl font-extrabold">{w.name}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-2xl">Nobody voted!</p>
          )}
          <ul className="flex flex-wrap gap-3">
            {r.tally.map((t) => {
              const p = name(v, t.playerId)
              return (
                <li key={t.playerId} className="flex items-center gap-2 rounded-full bg-primary-foreground/10 py-1 pr-4 pl-1 text-lg font-bold">
                  <Avatar n={p?.avatar ?? 0} className="size-9 text-lg" /> {p?.name} · {t.voters.length}
                </li>
              )
            })}
          </ul>
        </>
      )
    }
    case 'dial': {
      const marks = r.guesses.map((g) => ({ key: g.playerId, value: g.value, avatar: name(v, g.playerId)?.avatar ?? 0 }))
      return (
        <>
          <h1 className="text-center font-display text-5xl font-extrabold">{r.clue ? `“${r.clue}”` : 'No clue this time!'}</h1>
          <Dial left={String(v.card.left ?? '')} right={String(v.card.right ?? '')} target={r.target} marks={marks} className="mx-auto max-w-3xl text-2xl" />
        </>
      )
    }
    case 'doodle':
      return (
        <div className="flex min-h-0 flex-1 items-center gap-8">
          <Doodle strokes={(v.card.strokes as Stroke[]) ?? []} className="h-full max-h-[60vh] w-auto border-4 border-primary-foreground" />
          <div className="flex flex-col gap-3">
            <p className="text-xl font-semibold opacity-80">It was</p>
            <h1 className="animate-slap font-display text-6xl font-extrabold uppercase">{r.word}</h1>
            <p className="text-xl font-semibold">
              {r.solved.length ? `${r.solved.length} got it` : 'Nobody got it!'}
              {r.solved.length ? `, ${name(v, r.solved[0])?.name} first` : ''}
            </p>
          </div>
        </div>
      )
  }
}

function Final({ v, run }: { v: View; run: (b: Record<string, unknown>) => Promise<void> }) {
  const ranked = [...v.players].sort((a, b) => b.score - a.score)
  useEffect(() => {
    celebrate()
    const t = setTimeout(celebrate, 1200)
    return () => clearTimeout(t)
  }, [])
  const podium = [ranked[1], ranked[0], ranked[2]]
  const heights = ['h-40', 'h-56', 'h-28']
  return (
    <div className="flex flex-1 flex-col items-center gap-6">
      <h1 className="font-display text-5xl font-extrabold xl:text-6xl">
        {winnerLine(v.players, GAMES[v.kind].title)}
      </h1>
      <div className="flex items-end gap-4">
        {podium.map((p, i) =>
          p ? (
            <div key={p.id} className="animate-pop-in flex w-44 flex-col items-center gap-2" style={{ animationDelay: `${[400, 900, 0][i]}ms` }}>
              {i === 1 && <Crown className="size-12 text-[#ffd23f]" aria-hidden="true" />}
              <Avatar n={p.avatar} className={cn(i === 1 ? 'size-28 text-6xl' : 'size-20 text-4xl', 'border-4')} />
              <p className="max-w-full truncate font-display text-2xl font-extrabold">{p.name}</p>
              <div className={cn('flex w-full flex-col items-center justify-start rounded-t-2xl pt-3 font-display text-2xl font-extrabold', heights[i], i === 1 ? 'bg-pop' : 'bg-primary-foreground/15')}>
                {placeOf(v.players, p.score)}
                <span className="text-base font-bold">{p.score.toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div key={i} className="w-44" />
          ),
        )}
      </div>
      {ranked.length > 3 && (
        <ol start={4} className="flex flex-wrap justify-center gap-2">
          {ranked.slice(3).map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-full bg-primary-foreground/10 py-1 pr-4 pl-1 font-bold">
              <Avatar n={p.avatar} className="size-8 text-base" /> {placeOf(v.players, p.score)}. {p.name} · {p.score.toLocaleString()}
            </li>
          ))}
        </ol>
      )}
      <div className="mt-auto flex gap-4">
        <BigAction
          onClick={async () => {
            await run({ op: 'cmd', cmd: 'again' })
            await run({ op: 'cmd', cmd: 'start' })
          }}
        >
          <RotateCcw className="size-6" aria-hidden="true" /> Play again
        </BigAction>
        <TvButton className="h-16 px-8 text-xl" onClick={() => run({ op: 'cmd', cmd: 'again' })}>
          Pick another game
        </TvButton>
      </div>
    </div>
  )
}
