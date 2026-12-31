// The party games' rules, as pure functions over plain data. No database and no clock of its own,
// so every rule is easy to test (tests/party-games.test.ts). lib/games/rooms.ts loads a room,
// calls these inside a row lock, and saves the result.

import { BINGO_PACKS, DIAL_SPECTRA, DOODLE_WORDS, LIKELY_PACKS, QUIZ_PACKS, WHO_PACKS, ZINGER_PACKS, type PromptPack } from './content'

export type GameKind = 'quiz' | 'zingers' | 'likely' | 'dial' | 'doodle' | 'whosaid' | 'bingo'
export type Phase = 'lobby' | 'clue' | 'play' | 'vote' | 'reveal' | 'final'
export type Stage = 'answer' | 'vote' | 'clue' | 'guess' | 'strokes' | 'snap'

export type GameInfo = {
  kind: GameKind
  title: string
  emoji: string
  tagline: string
  howTo: string[]
  minPlayers: number
  lengths: number[]
  /** What `lengths` counts, when it isn't rounds. */
  unit?: 'Minutes'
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
  whosaid: {
    kind: 'whosaid',
    title: 'Who Said It',
    emoji: '💬',
    tagline: 'Everyone answers the same question in secret. Then the room works out who wrote what.',
    howTo: ['Answer the question on your phone. Keep it honest, keep it sneaky.', 'Answers appear on the TV one at a time, with no name.', 'Pick who said it. You score for right guesses, and for everyone you fool.'],
    minPlayers: 3,
    lengths: [2, 3, 5],
    color: '#ff6b2c',
  },
  bingo: {
    kind: 'bingo',
    title: 'Photo Bingo',
    emoji: '📸',
    tagline: 'Nine things to find around the party. Snap a photo of each, and race to get three in a row.',
    howTo: ['Your phone shows a card with nine things to find. Everyone’s card is in a different order.', 'Tap a square and take a photo of it.', 'Three in a row is bingo. First one there gets a bonus, and a full card ends the game.'],
    minPlayers: 2,
    lengths: [5, 10, 20],
    unit: 'Minutes',
    color: '#17a2a2',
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
  whosaid: { play: 60, vote: 30 },
  bingo: { play: 600 },
} as const

export const MAX_PLAYERS = 24
export const MAX_TEXT = 80
export const MAX_CLUE = 40
export const MAX_STROKE_POINTS = 6000
/** Who Said It: how many answers the room guesses each round. */
export const WHO_SPOTS = 3
export const BINGO_CELLS = 9
const BINGO_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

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
  | { kind: 'whosaid'; text: string; authors: string[]; guesses: { playerId: string; pick: string }[]; deltas: Deltas }
  | { kind: 'bingo'; first: string | null; results: { playerId: string; found: number; lines: number }[]; deltas: Deltas }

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
  /**
   * Zingers: player ids in the order their answers are shown for voting. Votes are indexes.
   * Who Said It: whose answers the room guesses this round, one after another.
   */
  ballot: string[]
  /** Who Said It: which of the ballot's answers is up now. */
  spot: number
  /** Who Said It: whose answers have been up already this game, so everyone gets a turn. */
  seen: string[]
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
    spot: 0,
    seen: [],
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

/** The packs a game has, if any. The first one is the default. */
export function packsFor(kind: GameKind): { id: string; title: string; emoji: string }[] {
  if (kind === 'quiz') return QUIZ_PACKS
  return PROMPT_PACKS[kind] ?? []
}

const PROMPT_PACKS: Partial<Record<GameKind, PromptPack[]>> = {
  zingers: ZINGER_PACKS,
  likely: LIKELY_PACKS,
  whosaid: WHO_PACKS,
  bingo: BINGO_PACKS,
}

function promptPack(s: Pick<RoomState, 'kind' | 'pack'>): PromptPack {
  const packs = PROMPT_PACKS[s.kind] ?? ZINGER_PACKS
  return packs.find((p) => p.id === s.pack) ?? packs[0]
}

/** The prompt at a place in the deck. */
const promptAt = (s: RoomState, i: number) => promptPack(s).prompts[s.deck[i]] ?? ''

function contentSize(s: RoomState) {
  switch (s.kind) {
    case 'quiz':
      return quizPack(s.pack).questions.length
    case 'zingers':
    case 'likely':
    case 'whosaid':
    case 'bingo':
      return promptPack(s).prompts.length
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
  if (kind === 'whosaid') return 3
  if (kind === 'bingo') return 1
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
  const packs = packsFor(next.kind)
  if (typeof opts.pack === 'string' && packs.some((p) => p.id === opts.pack)) next.pack = opts.pack
  if (packs.length && !packs.some((p) => p.id === next.pack)) next.pack = packs[0].id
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
  // Photo Bingo is one long round, and its length is in minutes.
  let rounds = (s.kind !== 'bingo' && s.length) || defaultRounds(s.kind, here.length)
  rounds = Math.min(rounds, s.kind === 'quiz' ? contentSize(s) : rounds)
  const base: RoomState = {
    ...s,
    game: s.game + 1,
    round: 0,
    rounds,
    deck: deckOf(contentSize(s), s.kind === 'bingo' ? BINGO_CELLS : rounds, rng),
    perms: s.kind === 'quiz' ? Array.from({ length: rounds }, () => shuffle([0, 1, 2, 3], rng)) : [],
    order: [],
    targets: s.kind === 'dial' ? Array.from({ length: rounds }, () => 5 + Math.floor(rng() * 91)) : [],
    ballot: [],
    spot: 0,
    seen: [],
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
  return { ...s, round, phase, startedAt: now, deadline: now + seconds(s, phase) * 1000, reveal: null, ballot: [], spot: 0 }
}

function seconds(s: Pick<RoomState, 'kind' | 'length'>, phase: Phase) {
  if (s.kind === 'bingo' && s.length) return s.length * 60
  const table = SECONDS[s.kind] as Partial<Record<Phase, number>>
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
    case 'whosaid:play':
      return 'answer'
    case 'bingo:play':
    // A photo can still be uploading when the game ends, so it may join the reveal late.
    case 'bingo:reveal':
      return 'snap'
    case 'zingers:vote':
    case 'whosaid:vote':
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

// --- Who Said It -----------------------------------------------------------

const normText = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') || t.trim()
const answerOf = (moves: Moves, id: string) => String(moves.answer?.[id]?.value ?? '')

/** Everyone who wrote the answer that's up now. Two people can write the same thing, and both count. */
function authorsOf(s: RoomState, moves: Moves): string[] {
  const id = s.ballot[s.spot]
  if (!id) return []
  const text = normText(answerOf(moves, id))
  return Object.keys(moves.answer ?? {}).filter((x) => x === id || normText(answerOf(moves, x)) === text)
}

const picksOf = (m: Move | undefined) => (Array.isArray(m?.value) ? (m.value as (string | null)[]) : [])

/** Picks this round's answers: no repeats, and people who haven't been up yet go first. */
function whoBallot(s: RoomState, players: Player[], moves: Moves, rng: Rng) {
  const here = new Set(activePlayers(players).map((p) => p.id))
  const wrote = shuffle(Object.keys(moves.answer ?? {}).filter((id) => here.has(id)), rng)
  wrote.sort((a, b) => Number(s.seen.includes(a)) - Number(s.seen.includes(b)))
  const used = new Set<string>()
  const out: string[] = []
  for (const id of wrote) {
    const text = normText(answerOf(moves, id))
    if (used.has(text)) continue
    used.add(text)
    out.push(id)
    if (out.length === WHO_SPOTS) break
  }
  return shuffle(out, rng)
}

// --- Photo Bingo -------------------------------------------------------------

/** What a player has found: square (its place in the deck) → the album photo's id, or null when it only lives on their phone. */
export type BingoCard = { cells: Record<string, string | null>; lineAt: number | null }

const bingoCard = (m: Move | undefined) => (m?.value ?? { cells: {}, lineAt: null }) as BingoCard

/** The order one player's nine squares are laid out in. The same every time for the same player and game. */
export function cardOrder(game: number, playerId: string): number[] {
  let h = 2166136261 ^ game
  for (const ch of playerId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const rng = () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return shuffle([...Array(BINGO_CELLS).keys()], rng)
}

function bingoLines(order: number[], cells: BingoCard['cells']) {
  return BINGO_LINES.filter((line) => line.every((i) => String(order[i]) in cells)).length
}

const bingoFull = (card: BingoCard) => Object.keys(card.cells).length >= BINGO_CELLS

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
  // Who Said It has one vote per answer, checked below.
  const once = !(stage === 'strokes' || stage === 'snap' || (s.kind === 'whosaid' && stage === 'vote') || (s.kind === 'doodle' && stage === 'guess'))
  if (once && mine) return { error: 'Already locked in.' }

  switch (`${s.kind}:${stage}`) {
    case 'quiz:answer': {
      if (!Number.isInteger(raw) || (raw as number) < 0 || (raw as number) > 3) return { error: 'Pick an answer.' }
      return { value: raw }
    }
    case 'whosaid:answer':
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
    case 'whosaid:vote': {
      const picks = picksOf(mine)
      if (picks[s.spot]) return { error: 'Already locked in.' }
      if (typeof raw !== 'string' || raw === me.id || !activePlayers(players).some((p) => p.id === raw))
        return { error: 'Pick a player.' }
      return { value: s.ballot.map((_, i) => (i === s.spot ? raw : (picks[i] ?? null))) }
    }
    case 'bingo:snap': {
      const { cell, item } = (raw && typeof raw === 'object' ? raw : {}) as { cell?: unknown; item?: unknown }
      if (!Number.isInteger(cell) || (cell as number) < 0 || (cell as number) >= BINGO_CELLS) return { error: 'Pick a square.' }
      const card = bingoCard(mine)
      const key = String(cell)
      const photo = typeof item === 'string' ? item : null
      if (s.phase === 'reveal' && (!(key in card.cells) || !photo)) return { error: 'That round has moved on.' }
      // A retake keeps the old album photo until the new one is up.
      const cells = { ...card.cells, [key]: photo ?? card.cells[key] ?? null }
      const lineAt = card.lineAt ?? (bingoLines(cardOrder(s.game, me.id), cells) ? now : null)
      return { value: { cells, lineAt } }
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
    case 'whosaid:play':
      return here.length > 0 && here.every((p) => has('answer', p.id))
    case 'whosaid:vote':
      return here.length > 0 && here.every((p) => picksOf(moves.vote?.[p.id])[s.spot])
    case 'bingo:play':
      return here.some((p) => bingoFull(bingoCard(moves.snap?.[p.id])))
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
  const total = seconds(s, s.phase) * 1000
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
    case 'whosaid': {
      const authors = authorsOf(s, moves)
      const guesses: { playerId: string; pick: string }[] = []
      for (const [playerId, m] of Object.entries(moves.vote ?? {})) {
        const pick = picksOf(m)[s.spot]
        // The author picks someone too, so nobody can tell from who's still thinking. It never counts.
        if (!pick || authors.includes(playerId)) continue
        guesses.push({ playerId, pick })
        if (authors.includes(pick)) add(playerId, 300)
        else for (const a of authors) add(a, 100)
      }
      return { kind: 'whosaid', text: authors.length ? answerOf(moves, s.ballot[s.spot]) : '', authors, guesses, deltas }
    }
    case 'bingo': {
      const results = activePlayers(players).map((p) => {
        const card = bingoCard(moves.snap?.[p.id])
        return { playerId: p.id, found: Object.keys(card.cells).length, lines: bingoLines(cardOrder(s.game, p.id), card.cells), lineAt: card.lineAt }
      })
      const first = results.filter((x) => x.lineAt !== null).sort((a, b) => a.lineAt! - b.lineAt!)[0]?.playerId ?? null
      for (const x of results) add(x.playerId, x.found * 100 + x.lines * 200 + (x.playerId === first ? 500 : 0))
      results.sort((a, b) => (deltas[b.playerId] ?? 0) - (deltas[a.playerId] ?? 0))
      return { kind: 'bingo', first, results: results.map(({ playerId, found, lines }) => ({ playerId, found, lines })), deltas }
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
      return { state: { ...s, phase: 'play', startedAt: now, deadline: now + seconds(s, 'play') * 1000 }, deltas: {} }
    const r = reveal(s, players, moves)
    return { state: { ...s, phase: 'reveal', deadline: null, reveal: r }, deltas: r.deltas }
  }
  if (s.phase === 'play' && s.kind === 'zingers') {
    const ballot = shuffle(Object.keys(moves.answer ?? {}), rng)
    if (ballot.length >= 2)
      return {
        state: { ...s, phase: 'vote', ballot, startedAt: now, deadline: now + seconds(s, 'vote') * 1000 },
        deltas: {},
      }
    const r = reveal({ ...s, ballot }, players, moves)
    return { state: { ...s, ballot, phase: 'reveal', deadline: null, reveal: r }, deltas: r.deltas }
  }
  if (s.phase === 'play' && s.kind === 'whosaid') {
    const ballot = whoBallot(s, players, moves, rng)
    if (ballot.length)
      return {
        state: {
          ...s,
          phase: 'vote',
          ballot,
          spot: 0,
          seen: [...new Set([...s.seen, ...ballot])],
          startedAt: now,
          deadline: now + seconds(s, 'vote') * 1000,
        },
        deltas: {},
      }
  }
  if (s.phase === 'reveal' && s.kind === 'whosaid' && s.spot + 1 < s.ballot.length)
    return {
      state: { ...s, phase: 'vote', spot: s.spot + 1, reveal: null, startedAt: now, deadline: now + seconds(s, 'vote') * 1000 },
      deltas: {},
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

type Scored = Pick<PublicPlayer, 'name' | 'score'>

/** Where a score stands in the room. Players with the same score share a place. */
export const placeOf = (players: Scored[], score: number) => players.filter((p) => p.score > score).length + 1

/** "Ana wins Quiz Rush!", or everyone who tied for first. */
export function winnerLine(players: Scored[], title: string) {
  const top = players.filter((p) => placeOf(players, p.score) === 1).map((p) => p.name)
  if (!top.length || players.every((p) => p.score === 0)) return 'Game over'
  if (top.length === 1) return `${top[0]} wins ${title}!`
  return top.length > 3 ? `A ${top.length}-way tie!` : `${top.slice(0, -1).join(', ')} and ${top.at(-1)} tie!`
}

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
    s.phase === 'clue' ? 'clue' : s.phase === 'vote' ? 'vote' : s.phase !== 'play' ? null : s.kind === 'likely' ? 'vote' : s.kind === 'dial' ? 'guess' : s.kind === 'doodle' ? 'guess' : s.kind === 'bingo' ? 'snap' : 'answer'
  if (!stage) return new Set()
  const ids = Object.entries(moves[stage] ?? {})
    .filter(([, m]) => {
      if (s.kind === 'doodle') return (m.value as DoodleGuess).correct
      if (s.kind === 'whosaid' && stage === 'vote') return Boolean(picksOf(m)[s.spot])
      if (s.kind === 'bingo') return bingoCard(m).lineAt !== null
      return true
    })
    .map(([id]) => id)
  return new Set(ids)
}

export type BingoPhoto = { playerId: string; cell: number; item: string }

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
      const prompt = promptAt(s, r)
      if (s.phase === 'vote')
        return {
          prompt,
          entries: s.ballot.map((id, i) => ({ i, text: String(moves.answer?.[id]?.value ?? ''), mine: id === meId })),
        }
      return { prompt }
    }
    case 'likely':
      return s.phase === 'lobby' || s.phase === 'final' ? {} : { prompt: `Who's most likely to ${promptAt(s, r)}?` }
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
    case 'whosaid': {
      if (s.phase === 'lobby' || s.phase === 'final') return {}
      const prompt = promptAt(s, r)
      if (s.phase === 'play' || !s.ballot.length) return { prompt }
      return {
        prompt,
        text: answerOf(moves, s.ballot[s.spot]),
        spot: s.spot,
        spots: s.ballot.length,
        // Only the author's own phone is told.
        ...(meId && authorsOf(s, moves).includes(meId) ? { yours: true } : {}),
      }
    }
    case 'bingo': {
      if (s.phase === 'lobby' || s.phase === 'final') return {}
      const squares = s.deck.map((_, i) => promptAt(s, i))
      if (audience === 'player') return { squares, order: cardOrder(s.game, meId ?? '') }
      // Only the host's TV gets the photo ids. lib/games/album.ts drops any the host hasn't let in yet.
      const photos: BingoPhoto[] = []
      const cards: Record<string, { order: number[]; found: number[] }> = {}
      for (const [playerId, m] of Object.entries(moves.snap ?? {})) {
        const { cells } = bingoCard(m)
        cards[playerId] = { order: cardOrder(s.game, playerId), found: Object.keys(cells).map(Number) }
        for (const [cell, item] of Object.entries(cells)) if (item) photos.push({ playerId, cell: Number(cell), item })
      }
      return { squares, cards, photos }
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
    pack: packsFor(s.kind).find((p) => p.id === s.pack)?.id ?? packsFor(s.kind)[0]?.id ?? s.pack,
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
          (s.kind === 'quiz' ? 'answer' : s.kind === 'zingers' || s.kind === 'whosaid' ? (s.phase === 'play' ? 'answer' : 'vote') : s.kind === 'likely' ? 'vote' : 'guess'))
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
