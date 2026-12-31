// The party games' rules, as pure functions over plain data. No database and no clock of its own,
// so every rule is easy to test (tests/party-games.test.ts). lib/games/rooms.ts loads a room,
// calls these inside a row lock, and saves the result.

import { DIAL_SPECTRA, DOODLE_WORDS, LIKELY_PROMPTS, QUIZ_PACKS, ZINGER_PROMPTS } from './content'

export type GameKind = 'quiz' | 'zingers' | 'likely' | 'dial' | 'doodle'
export type Phase = 'lobby' | 'clue' | 'play' | 'vote' | 'reveal' | 'final'
export type Stage = 'answer' | 'vote' | 'clue' | 'guess' | 'strokes'

export type GameInfo = {
  kind: GameKind
  title: string
  emoji: string
  tagline: string
  howTo: string[]
  minPlayers: number
  lengths: number[]
  color: string
}

export const GAMES: Record<GameKind, GameInfo> = {
  quiz: {
    kind: 'quiz',
    title: 'Quiz Rush',
    emoji: '⚡',
    tagline: 'Trivia for the whole room. Right answers score, fast right answers score more.',
    howTo: ['A question pops up on the TV.', 'Tap your answer on your phone before time runs out.', 'The quicker you are, the more points you get.'],
    minPlayers: 1,
    lengths: [5, 10, 15],
    color: '#4f8bff',
  },
  zingers: {
    kind: 'zingers',
    title: 'Zingers',
    emoji: '🎤',
    tagline: 'Everyone writes the funniest answer to the same prompt. Then the room votes.',
    howTo: ['Read the prompt and type your funniest answer.', 'Answers show up on the TV with no names.', 'Vote for your favourite. Every vote is worth 100 points.'],
    minPlayers: 3,
    lengths: [3, 4, 6],
    color: '#ff4f8b',
  },
  likely: {
    kind: 'likely',
    title: 'Most Likely To',
    emoji: '👉',
    tagline: 'Who in this room is most likely to… Point at someone on your phone. No hiding.',
    howTo: ['A “most likely to” prompt shows up.', 'Pick the player who fits it best.', 'Score by agreeing with the rest of the room.'],
    minPlayers: 3,
    lengths: [6, 8, 12],
    color: '#f5b82e',
  },
  dial: {
    kind: 'dial',
    title: 'Dial It In',
    emoji: '🎯',
    tagline: 'One player sees a secret spot on a scale and gives a one-word clue. Can the room find it?',
    howTo: ['Each round one player secretly sees a target on a scale, like Cold to Hot.', 'They type a clue, like “soup”.', 'Everyone else slides to where they think the target is. Closer scores more.'],
    minPlayers: 2,
    lengths: [4, 6, 8],
    color: '#2fb380',
  },
  doodle: {
    kind: 'doodle',
    title: 'Doodle Dash',
    emoji: '✏️',
    tagline: 'One phone draws, the TV shows it live, and everyone races to guess what it is.',
    howTo: ['Each round one player gets a secret word and draws it on their phone.', 'The drawing appears on the TV as they draw.', 'Type your guesses. Faster right guesses score more, and so does the artist.'],
    minPlayers: 2,
    lengths: [4, 6, 8],
    color: '#c38cf0',
  },
}

export const GAME_KINDS = Object.keys(GAMES) as GameKind[]

/** Seconds per phase. */
export const SECONDS = {
  quiz: { play: 20 },
  zingers: { play: 75, vote: 40 },
  likely: { play: 25 },
  dial: { clue: 60, play: 35 },
  doodle: { play: 80 },
} as const

export const MAX_PLAYERS = 24
export const MAX_TEXT = 80
export const MAX_CLUE = 40
export const MAX_STROKE_POINTS = 6000

export type Player = { id: string; name: string; avatar: number; score: number; active: boolean; joinedAt: number }
export type Move = { value: unknown; at: number }
/** The current round's moves: stage → player id → move. */
export type Moves = Partial<Record<Stage, Record<string, Move>>>
export type Deltas = Record<string, number>

export type Stroke = { c: number; w: number; p: number[] }
export const INK = ['#24143d', '#ff4f8b', '#4f8bff', '#2fb380', '#f5b82e', '#ff6b2c', '#ffffff']
export const PEN = [6, 14, 40]

export type Reveal =
  | { kind: 'quiz'; correct: number; counts: number[]; deltas: Deltas }
  | { kind: 'zingers'; entries: { playerId: string; text: string; voters: string[] }[]; deltas: Deltas }
  | { kind: 'likely'; tally: { playerId: string; voters: string[] }[]; top: string[]; deltas: Deltas }
  | { kind: 'dial'; target: number; clue: string | null; guesses: { playerId: string; value: number }[]; deltas: Deltas }
  | { kind: 'doodle'; word: string; solved: string[]; deltas: Deltas }

export type RoomState = {
  /** Counts games played in this room, so moves from an earlier game never mix in. */
  game: number
  kind: GameKind
  pack: string
  /** Rounds the host picked, or 0 for the game's default. */
  length: number
  phase: Phase
  round: number
  rounds: number
  /** Content index for each round. */
  deck: number[]
  /** Quiz: the order the four options are shown in, per round (shown position → original index). */
  perms: number[][]
  /** Dial It In and Doodle Dash: whose turn each round is. */
  order: string[]
  /** Dial It In: the secret target (0–100) per round. */
  targets: number[]
  startedAt: number
  deadline: number | null
  reveal: Reveal | null
  /** Zingers: player ids in the order their answers are shown for voting. Votes are indexes. */
  ballot: string[]
}

export type Rng = () => number

export function newState(): RoomState {
  return {
    game: 0,
    kind: 'quiz',
    pack: 'mixed',
    length: 0,
    phase: 'lobby',
    round: 0,
    rounds: 0,
    deck: [],
    perms: [],
    order: [],
    targets: [],
    startedAt: 0,
    deadline: null,
    reveal: null,
    ballot: [],
  }
}

/** Fills in anything missing from a stored state, so older rooms keep working as fields are added. */
export function readState(raw: unknown): RoomState {
  const s = { ...newState(), ...(raw && typeof raw === 'object' ? raw : {}) } as RoomState
  if (!GAMES[s.kind]) s.kind = 'quiz'
  return s
}

export function shuffle<T>(list: T[], rng: Rng): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function deckOf(size: number, rounds: number, rng: Rng) {
  const out: number[] = []
  while (out.length < rounds) out.push(...shuffle([...Array(size).keys()], rng))
  return out.slice(0, rounds)
}

export const activePlayers = (players: Player[]) => players.filter((p) => p.active)

/** The player whose phone gets the host buttons (start, next): whoever joined first and is still here. */
export function leadOf(players: Player[]) {
  return [...activePlayers(players)].sort((a, b) => a.joinedAt - b.joinedAt)[0]?.id ?? null
}

export function quizPack(id: string) {
  return QUIZ_PACKS.find((p) => p.id === id) ?? QUIZ_PACKS[0]
}

function contentSize(s: RoomState) {
  switch (s.kind) {
    case 'quiz':
      return quizPack(s.pack).questions.length
    case 'zingers':
      return ZINGER_PROMPTS.length
    case 'likely':
      return LIKELY_PROMPTS.length
    case 'dial':
      return DIAL_SPECTRA.length
    case 'doodle':
      return DOODLE_WORDS.length
  }
}

function defaultRounds(kind: GameKind, players: number) {
  if (kind === 'quiz') return 10
  if (kind === 'zingers') return 4
  if (kind === 'likely') return 8
  return Math.min(8, Math.max(4, players))
}

/** Lobby settings. Any value that isn't valid is ignored. */
export function select(s: RoomState, opts: { kind?: unknown; pack?: unknown; length?: unknown }): RoomState {
  if (s.phase !== 'lobby' && s.phase !== 'final') return s
  const next = { ...s, phase: 'lobby' as Phase, reveal: null }
  if (typeof opts.kind === 'string' && GAMES[opts.kind as GameKind]) {
    if (opts.kind !== s.kind) next.length = 0
    next.kind = opts.kind as GameKind
  }
  if (typeof opts.pack === 'string' && QUIZ_PACKS.some((p) => p.id === opts.pack)) next.pack = opts.pack
  if (typeof opts.length === 'number' && (opts.length === 0 || GAMES[next.kind].lengths.includes(opts.length)))
    next.length = opts.length
  return next
}

export function startGame(s: RoomState, players: Player[], now: number, rng: Rng): { state: RoomState } | { error: string } {
  if (s.phase !== 'lobby' && s.phase !== 'final') return { error: 'A game is already running.' }
  const here = activePlayers(players)
  const info = GAMES[s.kind]
  if (here.length < info.minPlayers)
    return { error: `${info.title} needs at least ${info.minPlayers} players. ${here.length} joined so far.` }
  let rounds = s.length || defaultRounds(s.kind, here.length)
  rounds = Math.min(rounds, s.kind === 'quiz' ? contentSize(s) : rounds)
  const base: RoomState = {
    ...s,
    game: s.game + 1,
    round: 0,
    rounds,
    deck: deckOf(contentSize(s), rounds, rng),
    perms: s.kind === 'quiz' ? Array.from({ length: rounds }, () => shuffle([0, 1, 2, 3], rng)) : [],
    order: [],
    targets: s.kind === 'dial' ? Array.from({ length: rounds }, () => 5 + Math.floor(rng() * 91)) : [],
    ballot: [],
    reveal: null,
  }
  if (s.kind === 'dial' || s.kind === 'doodle') {
    const order: string[] = []
    while (order.length < rounds) order.push(...shuffle(here.map((p) => p.id), rng))
    base.order = order.slice(0, rounds)
  }
  return { state: enterRound(base, 0, now) }
}

function enterRound(s: RoomState, round: number, now: number): RoomState {
  const phase: Phase = s.kind === 'dial' ? 'clue' : 'play'
  return { ...s, round, phase, startedAt: now, deadline: now + seconds(s.kind, phase) * 1000, reveal: null, ballot: [] }
}

function seconds(kind: GameKind, phase: Phase) {
  const table = SECONDS[kind] as Partial<Record<Phase, number>>
  return table[phase] ?? 30
}

/** Whose turn it is in Dial It In and Doodle Dash. */
export function turnOf(s: RoomState) {
  return s.order[s.round] ?? null
}

/** What this player can send right now, if anything. */
export function stageFor(s: RoomState, playerId: string): Stage | null {
  const turn = turnOf(s)
  switch (`${s.kind}:${s.phase}`) {
    case 'quiz:play':
    case 'zingers:play':
      return 'answer'
    case 'zingers:vote':
    case 'likely:play':
      return 'vote'
    case 'dial:clue':
      return playerId === turn ? 'clue' : null
    case 'dial:play':
      return playerId === turn ? null : 'guess'
    case 'doodle:play':
      return playerId === turn ? 'strokes' : 'guess'
    default:
      return null
  }
}

/** Loose match for Doodle Dash guesses: case, spaces, punctuation and a plural "s" don't matter. */
export function sameWord(guess: string, word: string) {
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '')
  const g = norm(guess)
  const w = norm(word)
  return Boolean(g) && (g === w || g === `${w}s` || `${g}s` === w || g === `${w}es`)
}

export function doodleWord(s: RoomState) {
  return DOODLE_WORDS[s.deck[s.round]] ?? ''
}

function cleanText(raw: unknown, max: number) {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

function cleanStrokes(raw: unknown): Stroke[] | null {
  if (!Array.isArray(raw)) return null
  const out: Stroke[] = []
  let total = 0
  for (const st of raw.slice(0, 400)) {
    if (!st || typeof st !== 'object') return null
    const { c, w, p } = st as Stroke
    if (!Number.isInteger(c) || c < 0 || c >= INK.length) return null
    if (!Number.isInteger(w) || w < 0 || w >= PEN.length) return null
    if (!Array.isArray(p) || p.length < 2 || p.length % 2) return null
    if (!p.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000)) return null
    total += p.length / 2
    if (total > MAX_STROKE_POINTS) return null
    out.push({ c, w, p })
  }
  return out
}

/**
 * Checks a player's move and returns the value to store. Every move locks in once sent, except
 * the Doodle Dash drawing (resent as it grows) and Doodle Dash guesses (keep trying until right).
 */
export function checkMove(
  s: RoomState,
  players: Player[],
  moves: Moves,
  me: Player,
  stage: Stage,
  raw: unknown,
  now: number,
): { value: unknown } | { error: string } {
  if (!me.active) return { error: 'The host took you out of this room.' }
  if (stageFor(s, me.id) !== stage) return { error: 'That round has moved on.' }
  const mine = moves[stage]?.[me.id]
  const once = !(stage === 'strokes' || (s.kind === 'doodle' && stage === 'guess'))
  if (once && mine) return { error: 'Already locked in.' }

  switch (`${s.kind}:${stage}`) {
    case 'quiz:answer': {
      if (!Number.isInteger(raw) || (raw as number) < 0 || (raw as number) > 3) return { error: 'Pick an answer.' }
      return { value: raw }
    }
    case 'zingers:answer': {
      const text = cleanText(raw, MAX_TEXT)
      return text ? { value: text } : { error: 'Write something first.' }
    }
    case 'zingers:vote': {
      const i = raw as number
      if (!Number.isInteger(i) || i < 0 || i >= s.ballot.length) return { error: 'Pick an answer.' }
      if (s.ballot[i] === me.id) return { error: 'No voting for your own answer!' }
      return { value: i }
    }
    case 'likely:vote': {
      if (typeof raw !== 'string' || !activePlayers(players).some((p) => p.id === raw)) return { error: 'Pick a player.' }
      return { value: raw }
    }
    case 'dial:clue': {
      const text = cleanText(raw, MAX_CLUE)
      return text ? { value: text } : { error: 'Type a clue first.' }
    }
    case 'dial:guess': {
      const n = Number(raw)
      if (!Number.isFinite(n)) return { error: 'Slide to your guess.' }
      return { value: Math.max(0, Math.min(100, Math.round(n))) }
    }
    case 'doodle:strokes': {
      const strokes = cleanStrokes(raw)
      return strokes ? { value: strokes } : { error: 'That drawing is too big.' }
    }
    case 'doodle:guess': {
      const prev = (mine?.value ?? { tries: [], correct: false }) as DoodleGuess
      if (prev.correct) return { error: 'You already got it!' }
      const text = cleanText(raw, MAX_CLUE)
      if (!text) return { error: 'Type a guess.' }
      if (sameWord(text, doodleWord(s))) return { value: { tries: prev.tries, correct: true, at: now } }
      return { value: { tries: [...prev.tries, text].slice(-3), correct: false, at: now } }
    }
  }
  return { error: 'That round has moved on.' }
}

export type DoodleGuess = { tries: string[]; correct: boolean; at: number }

/** True once everyone who has something to do this phase has done it. */
export function allIn(s: RoomState, players: Player[], moves: Moves) {
  const here = activePlayers(players)
  const has = (stage: Stage, id: string) => Boolean(moves[stage]?.[id])
  const turn = turnOf(s)
  switch (`${s.kind}:${s.phase}`) {
    case 'quiz:play':
    case 'zingers:play':
      return here.length > 0 && here.every((p) => has('answer', p.id))
    case 'zingers:vote': {
      const voters = here.filter((p) => s.ballot.some((id) => id !== p.id))
      return voters.every((p) => has('vote', p.id))
    }
    case 'likely:play':
      return here.length > 0 && here.every((p) => has('vote', p.id))
    case 'dial:clue':
      return !here.some((p) => p.id === turn) || has('clue', turn!)
    case 'dial:play': {
      const guessers = here.filter((p) => p.id !== turn)
      return guessers.every((p) => has('guess', p.id))
    }
    case 'doodle:play': {
      if (!here.some((p) => p.id === turn)) return true
      const guessers = here.filter((p) => p.id !== turn)
      return guessers.length > 0 && guessers.every((p) => (moves.guess?.[p.id]?.value as DoodleGuess)?.correct)
    }
    default:
      return false
  }
}

/** Points for a right answer that came in `at`, out of `max`, falling to `min` as the clock runs down. */
function speedPoints(s: RoomState, at: number, min: number, max: number) {
  const total = seconds(s.kind, s.phase) * 1000
  const left = Math.max(0, Math.min(1, 1 - (at - s.startedAt) / total))
  return Math.round((min + (max - min) * left) / 10) * 10
}

function reveal(s: RoomState, players: Player[], moves: Moves): Reveal {
  const deltas: Deltas = {}
  const add = (id: string, n: number) => {
    if (n) deltas[id] = (deltas[id] ?? 0) + n
  }
  switch (s.kind) {
    case 'quiz': {
      const q = quizPack(s.pack).questions[s.deck[s.round]]
      const correct = s.perms[s.round].indexOf(q.a)
      const counts = [0, 0, 0, 0]
      for (const [id, m] of Object.entries(moves.answer ?? {})) {
        const pick = m.value as number
        counts[pick]++
        if (pick === correct) add(id, speedPoints(s, m.at, 500, 1000))
      }
      return { kind: 'quiz', correct, counts, deltas }
    }
    case 'zingers': {
      const entries = s.ballot.map((playerId) => ({
        playerId,
        text: String(moves.answer?.[playerId]?.value ?? ''),
        voters: [] as string[],
      }))
      if (!entries.length)
        for (const [playerId, m] of Object.entries(moves.answer ?? {}))
          entries.push({ playerId, text: String(m.value), voters: [] })
      for (const [voter, m] of Object.entries(moves.vote ?? {})) entries[m.value as number]?.voters.push(voter)
      const best = Math.max(0, ...entries.map((e) => e.voters.length))
      for (const e of entries) {
        add(e.playerId, e.voters.length * 100)
        if (best > 0 && e.voters.length === best) add(e.playerId, 250)
      }
      entries.sort((a, b) => b.voters.length - a.voters.length)
      return { kind: 'zingers', entries, deltas }
    }
    case 'likely': {
      const byTarget = new Map<string, string[]>()
      for (const [voter, m] of Object.entries(moves.vote ?? {})) {
        const t = m.value as string
        byTarget.set(t, [...(byTarget.get(t) ?? []), voter])
      }
      const tally = [...byTarget.entries()]
        .map(([playerId, voters]) => ({ playerId, voters }))
        .sort((a, b) => b.voters.length - a.voters.length)
      const best = tally[0]?.voters.length ?? 0
      const top = tally.filter((t) => t.voters.length === best && best > 0).map((t) => t.playerId)
      for (const t of tally) if (top.includes(t.playerId)) for (const v of t.voters) add(v, 200)
      return { kind: 'likely', tally, top, deltas }
    }
    case 'dial': {
      const target = s.targets[s.round]
      const clue = (moves.clue?.[turnOf(s)!]?.value as string) ?? null
      const guesses = Object.entries(moves.guess ?? {}).map(([playerId, m]) => ({ playerId, value: m.value as number }))
      let total = 0
      for (const g of guesses) {
        const d = Math.abs(g.value - target)
        const pts = d <= 4 ? 400 : d <= 10 ? 250 : d <= 18 ? 100 : 0
        total += pts
        add(g.playerId, pts)
      }
      if (clue && guesses.length) add(turnOf(s)!, Math.round(total / guesses.length / 10) * 10)
      return { kind: 'dial', target, clue, guesses, deltas }
    }
    case 'doodle': {
      const solved = Object.entries(moves.guess ?? {})
        .filter(([, m]) => (m.value as DoodleGuess).correct)
        .sort((a, b) => (a[1].value as DoodleGuess).at - (b[1].value as DoodleGuess).at)
      for (const [id, m] of solved) add(id, speedPoints(s, (m.value as DoodleGuess).at, 100, 400))
      const turn = turnOf(s)
      if (turn && solved.length) add(turn, Math.min(500, solved.length * 100))
      return { kind: 'doodle', word: doodleWord(s), solved: solved.map(([id]) => id), deltas }
    }
  }
}

/**
 * Moves the game one step on: when time is up, everyone is in, or the host taps Next.
 * Returns the points to add to players' scores, if this step scored a round.
 */
export function advance(s: RoomState, players: Player[], moves: Moves, now: number, rng: Rng): { state: RoomState; deltas: Deltas } {
  if (s.phase === 'clue') {
    if (moves.clue?.[turnOf(s) ?? ''])
      return { state: { ...s, phase: 'play', startedAt: now, deadline: now + seconds(s.kind, 'play') * 1000 }, deltas: {} }
    const r = reveal(s, players, moves)
    return { state: { ...s, phase: 'reveal', deadline: null, reveal: r }, deltas: r.deltas }
  }
  if (s.phase === 'play' && s.kind === 'zingers') {
    const ballot = shuffle(Object.keys(moves.answer ?? {}), rng)
    if (ballot.length >= 2)
      return {
        state: { ...s, phase: 'vote', ballot, startedAt: now, deadline: now + seconds(s.kind, 'vote') * 1000 },
        deltas: {},
      }
    const r = reveal({ ...s, ballot }, players, moves)
    return { state: { ...s, ballot, phase: 'reveal', deadline: null, reveal: r }, deltas: r.deltas }
  }
  if (s.phase === 'play' || s.phase === 'vote') {
    const r = reveal(s, players, moves)
    return { state: { ...s, phase: 'reveal', deadline: null, reveal: r }, deltas: r.deltas }
  }
  if (s.phase === 'reveal') {
    if (s.round + 1 < s.rounds) return { state: enterRound(s, s.round + 1, now), deltas: {} }
    return { state: { ...s, phase: 'final', deadline: null, reveal: null }, deltas: {} }
  }
  return { state: s, deltas: {} }
}

/** Whether the room should step on by itself right now. */
export function due(s: RoomState, players: Player[], moves: Moves, now: number) {
  if (s.deadline !== null && now >= s.deadline) return true
  return allIn(s, players, moves)
}

// --- What each screen gets -------------------------------------------------
// The TV and each phone get only what they should see: no answers before the reveal, no
// secret words or targets for guessers, and no names on Zingers answers until the votes are in.

export type PublicPlayer = { id: string; name: string; avatar: number; score: number; done: boolean; lead: boolean }

export type View = {
  phase: Phase
  kind: GameKind
  game: number
  round: number
  rounds: number
  deadline: number | null
  now: number
  pack: string
  length: number
  players: PublicPlayer[]
  turn: string | null
  card: Record<string, unknown>
  reveal: Reveal | null
  me?: { id: string; name: string; avatar: number; score: number; lead: boolean; stage: Stage | null; mine: unknown }
}

function doneIds(s: RoomState, moves: Moves): Set<string> {
  const stage: Stage | null =
    s.phase === 'clue' ? 'clue' : s.phase === 'vote' ? 'vote' : s.phase !== 'play' ? null : s.kind === 'likely' ? 'vote' : s.kind === 'dial' ? 'guess' : s.kind === 'doodle' ? 'guess' : 'answer'
  if (!stage) return new Set()
  const ids = Object.entries(moves[stage] ?? {})
    .filter(([, m]) => s.kind !== 'doodle' || (m.value as DoodleGuess).correct)
    .map(([id]) => id)
  return new Set(ids)
}

function card(s: RoomState, moves: Moves, audience: 'tv' | 'player', meId: string | null): Record<string, unknown> {
  const r = s.round
  switch (s.kind) {
    case 'quiz': {
      if (s.phase === 'lobby' || s.phase === 'final') return { pack: quizPack(s.pack).title }
      const q = quizPack(s.pack).questions[s.deck[r]]
      return { pack: quizPack(s.pack).title, question: q.q, options: s.perms[r].map((i) => q.options[i]) }
    }
    case 'zingers': {
      if (s.phase === 'lobby' || s.phase === 'final') return {}
      const prompt = ZINGER_PROMPTS[s.deck[r]]
      if (s.phase === 'vote')
        return {
          prompt,
          entries: s.ballot.map((id, i) => ({ i, text: String(moves.answer?.[id]?.value ?? ''), mine: id === meId })),
        }
      return { prompt }
    }
    case 'likely':
      return s.phase === 'lobby' || s.phase === 'final' ? {} : { prompt: `Who's most likely to ${LIKELY_PROMPTS[s.deck[r]]}?` }
    case 'dial': {
      if (s.phase === 'lobby' || s.phase === 'final') return {}
      const [left, right] = DIAL_SPECTRA[s.deck[r]]
      const turn = turnOf(s)
      const clue = (moves.clue?.[turn ?? '']?.value as string) ?? null
      const seesTarget = audience === 'player' && meId === turn
      return { left, right, clue, ...(seesTarget ? { target: s.targets[r] } : {}) }
    }
    case 'doodle': {
      if (s.phase === 'lobby' || s.phase === 'final') return {}
      const word = doodleWord(s)
      const turn = turnOf(s)
      const strokes = (moves.strokes?.[turn ?? '']?.value as Stroke[]) ?? []
      const feed = Object.entries(moves.guess ?? {})
        .flatMap(([playerId, m]) => {
          const g = m.value as DoodleGuess
          return g.tries.length && !g.correct ? [{ playerId, text: g.tries[g.tries.length - 1], at: g.at }] : []
        })
        .sort((a, b) => b.at - a.at)
        .slice(0, 6)
        .map(({ playerId, text }) => ({ playerId, text }))
      const seesWord = audience === 'player' && (meId === turn || (moves.guess?.[meId ?? '']?.value as DoodleGuess)?.correct)
      return {
        strokes,
        hint: word.replace(/[a-z0-9]/gi, '_'),
        feed,
        ...(seesWord ? { word } : {}),
      }
    }
  }
}

export function viewFor(
  s: RoomState,
  players: Player[],
  moves: Moves,
  now: number,
  me: Player | null,
): View {
  const done = doneIds(s, moves)
  const lead = leadOf(players)
  const here = activePlayers(players).sort((a, b) => a.joinedAt - b.joinedAt)
  const view: View = {
    phase: s.phase,
    kind: s.kind,
    game: s.game,
    round: s.round,
    rounds: s.rounds,
    deadline: s.deadline,
    now,
    pack: s.pack,
    length: s.length,
    players: here.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, done: done.has(p.id), lead: p.id === lead })),
    turn: s.kind === 'dial' || s.kind === 'doodle' ? turnOf(s) : null,
    card: card(s, moves, me ? 'player' : 'tv', me?.id ?? null),
    reveal: s.phase === 'reveal' ? s.reveal : null,
  }
  if (me) {
    const stage = stageFor(s, me.id)
    // What this player sent this round, so a phone that reloads (or reaches the reveal) can show it.
    const mineStage: Stage | null =
      s.phase === 'lobby' || s.phase === 'final'
        ? null
        : (stage ??
          (s.kind === 'quiz' ? 'answer' : s.kind === 'zingers' ? (s.phase === 'play' ? 'answer' : 'vote') : s.kind === 'likely' ? 'vote' : 'guess'))
    view.me = {
      id: me.id,
      name: me.name,
      avatar: me.avatar,
      score: me.score,
      lead: me.id === lead,
      stage: me.active ? stage : null,
      // The drawer's own strokes are already in the card; don't send them twice.
      mine: mineStage && mineStage !== 'strokes' ? (moves[mineStage]?.[me.id]?.value ?? null) : null,
    }
  }
  return view
}
