'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Check, ChevronRight, Loader2, Play, RotateCcw, Send } from 'lucide-react'
import { Avatar, CHOICES, Clock, Dial, Doodle, useSecondsLeft } from '@/components/games/bits'
import { HostOffer } from '@/components/host-offer'
import { DrawPad } from '@/components/games/draw-pad'
import { useRoom, type Snapshot } from '@/components/games/use-room'
import { PackPicker } from '@/components/games/pack-picker'
import { GAME_KINDS, GAMES, MAX_CLUE, MAX_TEXT, packsFor, placeOf, type DoodleGuess, type Reveal, type Stroke, type View } from '@/lib/games/engine'
import { celebrate } from '@/lib/confetti'
import { cn } from '@/lib/utils'

// Brings the album's uploader with it, so it only loads for Photo Bingo.
const BingoPlay = dynamic(() => import('@/components/games/bingo-phone').then((m) => m.BingoPlay))
const AlbumGate = dynamic(() => import('@/components/games/bingo-phone').then((m) => m.AlbumGate))

type AlbumLink = NonNullable<Snapshot['album']> & { onUnlock: () => void }
type Send = (body: Record<string, unknown>) => Promise<string>

// A guest's phone: join with a name, then answer, vote, draw or guess as the TV runs the game.
export function PlayerRoom({
  code,
  initial,
  offer,
}: {
  code: string
  initial: Snapshot | null
  /** "Throw your own" link, shown when a game ends. */
  offer: string | null
}) {
  const { snap, error, gone, send, now } = useRoom(code, { initial })
  const [unlocked, setUnlocked] = useState(false)

  if (gone)
    return (
      <Frame>
        <Panel>
          <h1 className="font-display text-2xl font-extrabold">This game has ended</h1>
          <p className="text-sm text-muted-foreground">The room {code} is closed or the code is wrong.</p>
          <Link href="/play" className="font-bold underline underline-offset-4">
            Join another game
          </Link>
        </Panel>
      </Frame>
    )
  if (!snap)
    return (
      <Frame>
        <Panel>
          <Loader2 className="mx-auto size-8 animate-spin" aria-label="Loading" />
        </Panel>
      </Frame>
    )
  if (snap.kicked)
    return (
      <Frame>
        <Panel>
          <h1 className="font-display text-2xl font-extrabold">You&apos;re out of this game</h1>
          <p className="text-sm text-muted-foreground">The host took you out of room {code}.</p>
        </Panel>
      </Frame>
    )
  if (!snap.joined) return <JoinForm code={code} title={snap.room.title} view={snap.view} send={send} />

  const v = snap.view
  const me = v.me!
  const album = snap.album ? { ...snap.album, unlocked: snap.album.unlocked || unlocked, onUnlock: () => setUnlocked(true) } : null
  return (
    <Frame>
      <header className="flex items-center gap-3 rounded-3xl bg-card p-3 sticker-sm">
        <Avatar n={me.avatar} className="size-12 text-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-tight font-extrabold">{me.name}</p>
          <p className="text-xs font-semibold text-muted-foreground">
            {v.phase === 'lobby' ? `Room ${code}` : `${GAMES[v.kind].title} · ${me.score.toLocaleString()} pts`}
          </p>
        </div>
        <Timer v={v} now={now} />
      </header>
      {error && (
        <p role="status" className="rounded-xl bg-pop-soft px-3 py-2 text-center text-sm font-bold">
          {error}
        </p>
      )}
      <Stage key={`${v.game}-${v.round}-${v.phase}-${v.card.spot ?? ''}`} v={v} send={send} album={album} />
      {offer && v.phase === 'final' && <HostOffer href={offer} at="game" />}
    </Frame>
  )
}

function Frame({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pt-safe-4 pb-safe-8">{children}</main>
}

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn('flex flex-col gap-4 rounded-3xl bg-card p-5 text-center sticker', className)}>{children}</section>
}

function Timer({ v, now }: { v: View; now: () => number }) {
  const left = useSecondsLeft(v.deadline, now)
  return <Clock left={left} className="size-12 text-xl" />
}

function JoinForm({ code, title, view, send }: { code: string; title: string | null; view: View; send: Send }) {
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const saved = localStorage.getItem('seeya:play-name')
    if (saved) setName(saved)
  }, [])
  return (
    <Frame>
      <header className="sprinkles flex flex-col gap-1 rounded-3xl bg-pop p-5 text-primary-foreground sticker">
        <p className="text-sm font-bold">Room {code}</p>
        <h1 className="font-display text-3xl leading-none font-extrabold text-balance">{title || 'Party games'} 🎮</h1>
        <p className="text-sm font-semibold">
          {view.players.length} playing{view.phase !== 'lobby' ? ` · ${GAMES[view.kind].title} is on` : ''}
        </p>
      </header>
      <form
        className="flex flex-col gap-3 rounded-3xl bg-card p-5 sticker"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!name.trim()) return setErr('Type your name first.')
          setBusy(true)
          localStorage.setItem('seeya:play-name', name.trim())
          const out = await send({ op: 'join', name })
          setBusy(false)
          setErr(out)
        }}
      >
        <label htmlFor="name" className="font-display text-xl font-extrabold">
          What should we call you?
        </label>
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={20}
          autoComplete="given-name"
          autoFocus
          placeholder="Your name"
          className="h-14 rounded-2xl border-2 border-foreground bg-background px-4 text-xl font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
        />
        {err && (
          <p role="alert" className="text-sm font-bold text-destructive">
            {err}
          </p>
        )}
        <BigButton disabled={busy} type="submit">
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : null} Join the game
        </BigButton>
        <p className="text-xs text-muted-foreground">No sign-up. Your name only shows on the TV for this game.</p>
      </form>
    </Frame>
  )
}

function BigButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        'press flex h-14 w-full items-center justify-center gap-2 rounded-full border-2 border-foreground bg-primary text-lg font-extrabold text-primary-foreground shadow-[3px_3px_0_0_var(--pop)] disabled:opacity-50',
        className,
      )}
    />
  )
}

function useSend(send: Send) {
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function go(body: Record<string, unknown>) {
    setBusy(true)
    const out = await send(body)
    setBusy(false)
    setErr(out)
    return !out
  }
  return { err, busy, go }
}

function ErrorLine({ err }: { err: string }) {
  return err ? (
    <p role="alert" className="text-sm font-bold text-destructive">
      {err}
    </p>
  ) : null
}

function Waiting({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <Panel>
      <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-secondary text-3xl">
        <Check className="size-8" aria-hidden="true" />
      </div>
      <h2 className="font-display text-2xl font-extrabold text-balance">{title}</h2>
      {children}
    </Panel>
  )
}

function Stage({ v, send, album }: { v: View; send: Send; album: AlbumLink | null }) {
  if (v.phase === 'lobby') return <Lobby v={v} send={send} album={album} />
  if (v.phase === 'final') return <Final v={v} send={send} />
  if (v.phase === 'reveal') return <RoundResult v={v} send={send} />
  switch (v.kind) {
    case 'quiz':
      return <QuizPlay v={v} send={send} />
    case 'zingers':
      return v.phase === 'vote' ? <ZingerVote v={v} send={send} /> : <ZingerWrite v={v} send={send} />
    case 'likely':
      return <LikelyPlay v={v} send={send} />
    case 'dial':
      return <DialPlay v={v} send={send} />
    case 'doodle':
      return <DoodlePlay v={v} send={send} />
    case 'whosaid':
      return v.phase === 'vote' ? <WhoVote v={v} send={send} /> : <WhoWrite v={v} send={send} />
    case 'bingo':
      return <BingoPlay v={v} send={send} album={album} />
  }
}

function Lobby({ v, send, album }: { v: View; send: Send; album: AlbumLink | null }) {
  const me = v.me!
  const { err, busy, go } = useSend(send)
  const info = GAMES[v.kind]
  return (
    <>
      <Panel>
        <p className="text-5xl" aria-hidden="true">
          {info.emoji}
        </p>
        <h2 className="font-display text-2xl font-extrabold">You&apos;re in!</h2>
        <p className="text-sm text-muted-foreground">
          Next up: <b className="text-foreground">{info.title}</b>
          {packsFor(v.kind).length ? ` · ${packsFor(v.kind).find((p) => p.id === v.pack)?.title}` : ''}. Look at the TV.
        </p>
        <ul className="flex flex-wrap justify-center gap-1.5" aria-label="Players">
          {v.players.map((p) => (
            <li key={p.id}>
              <Avatar n={p.avatar} title={p.name} className="size-9 text-lg" />
            </li>
          ))}
        </ul>
      </Panel>
      {v.kind === 'bingo' && album && <AlbumGate album={album} />}
      {me.lead ? (
        <section className="flex flex-col gap-3 rounded-3xl bg-card p-5 sticker">
          <h3 className="font-display text-lg font-extrabold">You&apos;re the game captain 👑</h3>
          <p className="-mt-2 text-xs text-muted-foreground">Pick a game and start when everyone&apos;s in.</p>
          <div className="grid grid-cols-2 gap-2">
            {GAME_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => go({ op: 'cmd', cmd: 'select', args: { kind: k } })}
                className={cn(
                  'flex items-center gap-2 rounded-2xl border-2 px-2.5 py-2 text-left',
                  v.kind === k ? 'border-foreground bg-pop-soft' : 'border-input bg-card',
                )}
              >
                <span className="text-2xl" aria-hidden="true">
                  {GAMES[k].emoji}
                </span>
                <span className="min-w-0 flex-1 text-sm leading-tight font-bold">
                  {GAMES[k].title}
                  <span className="block text-xs font-normal text-muted-foreground">{GAMES[k].minPlayers}+ players</span>
                </span>
              </button>
            ))}
          </div>
          <PackPicker
            kind={v.kind}
            pack={v.pack}
            onPick={(pack) => go({ op: 'cmd', cmd: 'select', args: { pack } })}
            className="px-3 py-1 text-sm"
            on="border-foreground bg-secondary"
            off="border-input"
          />
          <ErrorLine err={err} />
          <BigButton disabled={busy} onClick={() => go({ op: 'cmd', cmd: 'start' })}>
            <Play className="size-5" aria-hidden="true" /> Start {info.title}
          </BigButton>
        </section>
      ) : (
        <p className="text-center text-sm font-semibold text-muted-foreground">Waiting for the host to start…</p>
      )}
    </>
  )
}

function QuizPlay({ v, send }: { v: View; send: Send }) {
  const { err, go } = useSend(send)
  const [picked, setPicked] = useState<number | null>((v.me?.mine as number | null) ?? null)
  const options = (v.card.options as string[]) ?? []
  if (picked !== null)
    return (
      <Waiting title="Locked in!">
        <p className="mx-auto flex items-center gap-2 font-bold">
          <span style={{ background: CHOICES[picked].color }} className="inline-flex size-8 items-center justify-center rounded-lg text-white">
            {CHOICES[picked].shape}
          </span>
          {options[picked]}
        </p>
        <p className="text-sm text-muted-foreground">Fingers crossed. The answer shows on the TV.</p>
      </Waiting>
    )
  return (
    <>
      <p className="px-1 text-center font-display text-xl leading-snug font-extrabold text-balance">{String(v.card.question)}</p>
      <div className="grid flex-1 grid-cols-1 gap-3">
        {options.map((o, i) => (
          <button
            key={i}
            type="button"
            onClick={async () => {
              setPicked(i)
              if (!(await go({ op: 'move', stage: 'answer', value: i }))) setPicked(null)
            }}
            style={{ background: CHOICES[i].color }}
            className="press flex min-h-16 items-center gap-3 rounded-2xl border-2 border-foreground px-4 py-3 text-left text-lg font-extrabold text-white shadow-[3px_3px_0_0_var(--foreground)]"
          >
            <span className="text-2xl" aria-label={CHOICES[i].label}>
              {CHOICES[i].shape}
            </span>
            {o}
          </button>
        ))}
      </div>
      <ErrorLine err={err} />
    </>
  )
}

function TextAnswer({
  prompt,
  stage,
  max,
  label,
  placeholder,
  send,
}: {
  prompt: React.ReactNode
  stage: 'answer' | 'clue'
  max: number
  label: string
  placeholder: string
  send: Send
}) {
  const [text, setText] = useState('')
  const { err, busy, go } = useSend(send)
  return (
    <form
      className="flex flex-col gap-3 rounded-3xl bg-card p-5 sticker"
      onSubmit={(e) => {
        e.preventDefault()
        go({ op: 'move', stage, value: text })
      }}
    >
      {prompt}
      <label htmlFor="answer" className="sr-only">
        {label}
      </label>
      <textarea
        id="answer"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={max}
        rows={stage === 'clue' ? 1 : 3}
        autoFocus
        placeholder={placeholder}
        className="resize-none rounded-2xl border-2 border-foreground bg-background px-4 py-3 text-lg font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
      />
      <p className="-mt-2 text-right text-xs text-muted-foreground">
        {text.length}/{max}
      </p>
      <ErrorLine err={err} />
      <BigButton type="submit" disabled={busy || !text.trim()}>
        <Send className="size-5" aria-hidden="true" /> Send
      </BigButton>
    </form>
  )
}

function ZingerWrite({ v, send }: { v: View; send: Send }) {
  if (v.me?.mine) return <Waiting title="Nice one!">Your answer: “{String(v.me.mine)}”. Waiting for everyone else.</Waiting>
  return (
    <TextAnswer
      send={send}
      stage="answer"
      max={MAX_TEXT}
      label="Your answer"
      placeholder="Make the room laugh…"
      prompt={<p className="font-display text-2xl leading-tight font-extrabold text-balance">{String(v.card.prompt)}</p>}
    />
  )
}

function ZingerVote({ v, send }: { v: View; send: Send }) {
  const { err, go } = useSend(send)
  const [picked, setPicked] = useState<number | null>((v.me?.mine as number | null) ?? null)
  const entries = (v.card.entries as { i: number; text: string; mine: boolean }[]) ?? []
  if (picked !== null) return <Waiting title="Vote in!">Watch the TV for the results.</Waiting>
  const canVote = entries.some((e) => !e.mine)
  return (
    <>
      <p className="text-center font-display text-xl font-extrabold text-balance">{String(v.card.prompt)}</p>
      <p className="-mt-2 text-center text-sm font-semibold text-muted-foreground">Tap your favourite</p>
      <div className="flex flex-col gap-2">
        {entries.map((e) => (
          <button
            key={e.i}
            type="button"
            disabled={e.mine}
            onClick={async () => {
              setPicked(e.i)
              if (!(await go({ op: 'move', stage: 'vote', value: e.i }))) setPicked(null)
            }}
            className="press rounded-2xl border-2 border-foreground bg-card px-4 py-3 text-left text-lg font-bold shadow-[3px_3px_0_0_var(--foreground)] disabled:opacity-50 disabled:shadow-none"
          >
            {e.text}
            {e.mine && <span className="ml-2 text-xs font-semibold">(yours)</span>}
          </button>
        ))}
      </div>
      {!canVote && <p className="text-center text-sm">Only your answer is in. Sit back and enjoy.</p>}
      <ErrorLine err={err} />
    </>
  )
}

function WhoWrite({ v, send }: { v: View; send: Send }) {
  if (v.me?.mine) return <Waiting title="Got it. Act natural.">You said: “{String(v.me.mine)}”. Waiting for everyone else.</Waiting>
  return (
    <TextAnswer
      send={send}
      stage="answer"
      max={MAX_TEXT}
      label="Your answer"
      placeholder="Your answer…"
      prompt={
        <>
          <p className="font-display text-2xl leading-tight font-extrabold text-balance">{String(v.card.prompt)}</p>
          <p className="text-sm text-muted-foreground">It shows on the TV without your name, then everyone guesses who said it.</p>
        </>
      }
    />
  )
}

function WhoVote({ v, send }: { v: View; send: Send }) {
  const yours = v.card.yours === true
  const spot = Number(v.card.spot ?? 0)
  const before = Array.isArray(v.me?.mine) ? (v.me.mine as (string | null)[])[spot] : null
  return (
    <PlayerPick
      v={v}
      send={send}
      before={before ?? null}
      hideMe
      locked={(name) => (yours ? 'Nice bluff!' : `You think it’s ${name}`)}
      note={yours ? 'Keep a straight face.' : 'The answer is coming up on the TV.'}
    >
      <p className="text-center text-sm font-semibold text-muted-foreground">{String(v.card.prompt)}</p>
      <p className="-mt-2 text-center font-display text-2xl leading-tight font-extrabold text-balance">“{String(v.card.text)}”</p>
      <p className={cn('-mt-1 text-center text-sm font-bold', yours && 'rounded-xl bg-pop-soft px-3 py-2')}>
        {yours ? 'This one’s yours! 🤫 Tap anyone to blend in. It won’t count.' : 'Who said it?'}
      </p>
    </PlayerPick>
  )
}

function LikelyPlay({ v, send }: { v: View; send: Send }) {
  return (
    <PlayerPick
      v={v}
      send={send}
      before={(v.me?.mine as string | null) ?? null}
      locked={(name) => `You picked ${name}`}
      note="No take-backs. See what the room thinks on the TV."
    >
      <p className="text-center font-display text-2xl leading-tight font-extrabold text-balance">{String(v.card.prompt)}</p>
    </PlayerPick>
  )
}

/** A grid of everyone in the room to vote for. */
function PlayerPick({
  v,
  send,
  before,
  hideMe = false,
  locked,
  note,
  children,
}: {
  v: View
  send: Send
  before: string | null
  hideMe?: boolean
  locked: (name: string) => string
  note: string
  children: React.ReactNode
}) {
  const { err, go } = useSend(send)
  const [picked, setPicked] = useState<string | null>(before)
  if (picked)
    return (
      <Waiting title={locked(v.players.find((x) => x.id === picked)?.name ?? 'someone')}>
        <p className="text-sm text-muted-foreground">{note}</p>
      </Waiting>
    )
  return (
    <>
      {children}
      <div className="grid grid-cols-2 gap-2">
        {v.players
          .filter((p) => !hideMe || p.id !== v.me?.id)
          .map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={async () => {
                setPicked(p.id)
                if (!(await go({ op: 'move', stage: 'vote', value: p.id }))) setPicked(null)
              }}
              className="press flex flex-col items-center gap-1 rounded-2xl border-2 border-foreground bg-card px-2 py-3 font-bold shadow-[3px_3px_0_0_var(--foreground)]"
            >
              <Avatar n={p.avatar} className="size-12 text-2xl" />
              <span className="w-full truncate">{p.id === v.me?.id ? `${p.name} (you)` : p.name}</span>
            </button>
          ))}
      </div>
      <ErrorLine err={err} />
    </>
  )
}

function DialPlay({ v, send }: { v: View; send: Send }) {
  const me = v.me!
  const giver = v.players.find((p) => p.id === v.turn)
  const left = String(v.card.left)
  const right = String(v.card.right)
  const myTurn = me.id === v.turn
  const [value, setValue] = useState(50)
  const { err, busy, go } = useSend(send)

  if (v.phase === 'clue') {
    if (!myTurn)
      return (
        <Panel>
          <Avatar n={giver?.avatar ?? 0} className="mx-auto size-16 text-3xl" />
          <h2 className="font-display text-2xl font-extrabold">{giver?.name} is thinking of a clue…</h2>
          <Dial left={left} right={right} />
        </Panel>
      )
    return (
      <>
        <Panel className="gap-2">
          <h2 className="font-display text-xl font-extrabold">Your turn! Only you can see the target.</h2>
          <Dial left={left} right={right} target={v.card.target as number} />
        </Panel>
        <TextAnswer
          send={send}
          stage="clue"
          max={MAX_CLUE}
          label="Your clue"
          placeholder="One word or a short phrase"
          prompt={
            <p className="text-sm font-semibold">
              Give a clue that sits right on the orange spot between <b>{left}</b> and <b>{right}</b>.
            </p>
          }
        />
      </>
    )
  }
  if (myTurn)
    return (
      <Waiting title="Your clue is out!">
        <Dial left={left} right={right} target={v.card.target as number} />
        <p className="text-sm text-muted-foreground">Everyone is guessing now. You score when they get close.</p>
      </Waiting>
    )
  if (me.mine !== null && me.mine !== undefined)
    return (
      <Waiting title="Locked in!">
        <Dial left={left} right={right} value={me.mine as number} />
      </Waiting>
    )
  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-card p-5 sticker">
      <p className="text-center text-sm font-semibold">{giver?.name}&apos;s clue</p>
      <p className="-mt-2 text-center font-display text-3xl font-extrabold">“{String(v.card.clue)}”</p>
      <Dial left={left} right={right} value={value} />
      <label htmlFor="dial" className="sr-only">
        Your guess
      </label>
      <input
        id="dial"
        type="range"
        min={0}
        max={100}
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="h-10 w-full accent-[var(--pop)]"
      />
      <ErrorLine err={err} />
      <BigButton disabled={busy} onClick={() => go({ op: 'move', stage: 'guess', value })}>
        <Check className="size-5" aria-hidden="true" /> Lock it in
      </BigButton>
    </section>
  )
}

function DoodlePlay({ v, send }: { v: View; send: Send }) {
  const me = v.me!
  const myTurn = me.id === v.turn
  const artist = v.players.find((p) => p.id === v.turn)
  const strokes = (v.card.strokes as Stroke[]) ?? []
  const [guess, setGuess] = useState('')
  const { err, busy, go } = useSend(send)
  const mine = me.mine as DoodleGuess | null
  const [initial] = useState(strokes)

  if (myTurn)
    return (
      <section className="flex flex-col gap-3 rounded-3xl bg-card p-4 sticker">
        <p className="text-center text-sm font-semibold">Draw this, no letters or numbers!</p>
        <p className="-mt-2 text-center font-display text-3xl font-extrabold uppercase">{String(v.card.word)}</p>
        <DrawPad initial={initial} onChange={(s) => send({ op: 'move', stage: 'strokes', value: s })} />
      </section>
    )
  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-card p-4 sticker">
      <p className="text-center text-sm font-semibold">{artist?.name} is drawing…</p>
      <Doodle strokes={strokes} className="border-2 border-foreground" />
      <p className="text-center font-mono text-2xl font-bold tracking-[0.3em]" aria-label="Letters in the word">
        {String(v.card.hint)}
      </p>
      {mine?.correct ? (
        <p className="rounded-2xl bg-[#2fb380] px-4 py-3 text-center text-lg font-extrabold text-white">
          You got it: {String(v.card.word)}! 🎉
        </p>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!guess.trim()) return
            if (await go({ op: 'move', stage: 'guess', value: guess })) setGuess('')
          }}
        >
          <label htmlFor="guess" className="sr-only">
            Your guess
          </label>
          <input
            id="guess"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            maxLength={MAX_CLUE}
            autoComplete="off"
            autoCapitalize="none"
            placeholder="Type a guess"
            className="h-12 min-w-0 flex-1 rounded-full border-2 border-foreground bg-background px-4 text-lg font-bold outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            aria-label="Send guess"
            className="press flex size-12 items-center justify-center rounded-full border-2 border-foreground bg-primary text-primary-foreground"
          >
            <Send className="size-5" aria-hidden="true" />
          </button>
        </form>
      )}
      {mine && !mine.correct && mine.tries.length > 0 && (
        <p className="text-center text-sm text-muted-foreground">Not quite: {mine.tries.join(', ')}</p>
      )}
      <ErrorLine err={err} />
    </section>
  )
}

function myResult(r: Reveal, meId: string, v: View) {
  const pts = r.deltas[meId] ?? 0
  switch (r.kind) {
    case 'quiz': {
      const pick = v.me?.mine as number | null
      return { pts, line: pick === r.correct ? 'Correct!' : pick === null ? 'Too slow!' : 'Not this time' }
    }
    case 'zingers': {
      const e = r.entries.find((x) => x.playerId === meId)
      return { pts, line: e ? `${e.voters.length} vote${e.voters.length === 1 ? '' : 's'} for your answer` : 'No answer this round' }
    }
    case 'likely':
      return { pts, line: r.top.includes(meId) ? 'The room picked YOU 😅' : pts ? 'You read the room!' : 'The room disagreed' }
    case 'dial':
      return { pts, line: pts ? 'Nice and close!' : v.turn === meId ? 'Tough crowd' : 'Way off this time' }
    case 'doodle':
      return { pts, line: v.turn === meId ? `${r.solved.length} got your drawing` : pts ? 'You got it!' : `It was “${r.word}”` }
    case 'whosaid': {
      const fooled = pts / 100
      if (r.authors.includes(meId)) return { pts, line: fooled ? `You fooled ${fooled}!` : 'They know you too well' }
      if (!r.guesses.some((g) => g.playerId === meId)) return { pts, line: 'No guess this time' }
      return { pts, line: pts ? 'You know your people!' : `It was ${r.authors.map((id) => v.players.find((p) => p.id === id)?.name).filter(Boolean).join(' and ') || 'someone else'}` }
    }
    case 'bingo': {
      const mine = r.results.find((x) => x.playerId === meId)
      if (r.first === meId) return { pts, line: 'First to bingo! 🎉' }
      return { pts, line: mine?.lines ? `Bingo! ${mine.found} of 9 found` : `${mine?.found ?? 0} of 9 found` }
    }
  }
}

/** What the Next button does after a reveal. Who Said It has a few answers per round. */
export function nextLabel(v: View) {
  if (v.kind === 'whosaid' && Number(v.card.spot ?? 0) + 1 < Number(v.card.spots ?? 0)) return 'Next answer'
  return v.round + 1 < v.rounds ? 'Next round' : 'See the winner'
}

function RoundResult({ v, send }: { v: View; send: Send }) {
  const me = v.me!
  const r = v.reveal
  const { err, busy, go } = useSend(send)
  const res = r ? myResult(r, me.id, v) : { pts: 0, line: '' }
  useEffect(() => {
    if (res.pts > 0) navigator.vibrate?.(60)
  }, [res.pts])
  const rank = placeOf(v.players, me.score)
  return (
    <>
      <Panel className={res.pts > 0 ? 'bg-[#2fb380] text-white' : ''}>
        <p className="font-display text-5xl font-extrabold tabular-nums">{res.pts > 0 ? `+${res.pts}` : '0'}</p>
        <p className="text-lg font-bold">{res.line}</p>
        <p className="text-sm font-semibold opacity-80">
          You&apos;re #{rank} of {v.players.length} with {me.score.toLocaleString()} points
        </p>
      </Panel>
      {me.lead && (
        <>
          <ErrorLine err={err} />
          <BigButton disabled={busy} onClick={() => go({ op: 'cmd', cmd: 'next' })}>
            {nextLabel(v)} <ChevronRight className="size-5" aria-hidden="true" />
          </BigButton>
        </>
      )}
    </>
  )
}

function Final({ v, send }: { v: View; send: Send }) {
  const me = v.me!
  const { err, busy, go } = useSend(send)
  const rank = placeOf(v.players, me.score)
  const tied = v.players.filter((p) => p.score === me.score).length > 1
  const won = rank === 1 && me.score > 0
  useEffect(() => {
    if (won) celebrate()
  }, [won])
  return (
    <>
      <Panel className={won ? 'sprinkles bg-pop text-primary-foreground' : ''}>
        <p className="text-6xl" aria-hidden="true">
          {won ? '🏆' : me.score === 0 ? '🎉' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '🎉'}
        </p>
        <h2 className="font-display text-3xl font-extrabold">{won ? (tied ? 'You tied for first!' : 'You won!') : me.score === 0 ? 'Good game!' : `You came #${rank}`}</h2>
        <p className="font-bold">{me.score.toLocaleString()} points</p>
      </Panel>
      {me.lead && (
        <>
          <ErrorLine err={err} />
          <BigButton disabled={busy} onClick={() => go({ op: 'cmd', cmd: 'again' })}>
            <RotateCcw className="size-5" aria-hidden="true" /> Pick the next game
          </BigButton>
        </>
      )}
    </>
  )
}
