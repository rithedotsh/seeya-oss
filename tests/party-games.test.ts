import { describe, expect, it } from 'vitest'
import { QUIZ_PACKS } from '@/lib/games/content'
import {
  advance,
  allIn,
  checkMove,
  due,
  leadOf,
  newState,
  sameWord,
  select,
  startGame,
  viewFor,
  type Moves,
  type Player,
  type RoomState,
  type Stage,
} from '@/lib/games/engine'

// A fixed sequence instead of Math.random, so tests are repeatable.
function seq() {
  let x = 0.1234
  return () => (x = (x * 9301 + 0.49297) % 1)
}

const T0 = 1_000_000
const players: Player[] = ['ana', 'ben', 'cy', 'dee'].map((id, i) => ({
  id,
  name: id.toUpperCase(),
  avatar: i,
  score: 0,
  active: true,
  joinedAt: i,
}))

function start(kind: RoomState['kind'], ps = players) {
  const out = startGame(select(newState(), { kind }), ps, T0, seq())
  if ('error' in out) throw new Error(out.error)
  return out.state
}

function put(s: RoomState, moves: Moves, id: string, stage: Stage, value: unknown, at = T0 + 1000) {
  const me = players.find((p) => p.id === id)!
  const out = checkMove(s, players, moves, me, stage, value, at)
  if ('error' in out) return out.error
  ;(moves[stage] ??= {})[id] = { value: out.value, at }
  return null
}

describe('party game rooms', () => {
  it('needs enough players and picks the first joiner as lead', () => {
    const out = startGame(select(newState(), { kind: 'zingers' }), players.slice(0, 2), T0, seq())
    expect('error' in out && out.error).toMatch(/at least 3/)
    expect(leadOf(players)).toBe('ana')
    expect(leadOf([{ ...players[0], active: false }, ...players.slice(1)])).toBe('ben')
  })

  it('ignores bad lobby settings', () => {
    const s = select(newState(), { kind: 'nope', pack: 'nope', length: 99 })
    expect([s.kind, s.pack, s.length]).toEqual(['quiz', 'mixed', 0])
    expect(select(newState(), { kind: 'quiz', pack: 'food', length: 5 }).length).toBe(5)
  })
})

describe('Quiz Rush', () => {
  it('scores right answers by speed and moves on when everyone is in', () => {
    const s = start('quiz')
    expect(s.phase).toBe('play')
    expect(s.rounds).toBe(10)
    const q = QUIZ_PACKS[0].questions[s.deck[0]]
    const right = s.perms[0].indexOf(q.a)
    const wrong = (right + 1) % 4
    const moves: Moves = {}
    expect(put(s, moves, 'ana', 'answer', right, T0 + 1000)).toBeNull()
    expect(put(s, moves, 'ana', 'answer', wrong)).toMatch(/locked/)
    put(s, moves, 'ben', 'answer', right, T0 + 15000)
    put(s, moves, 'cy', 'answer', wrong)
    expect(allIn(s, players, moves)).toBe(false)
    put(s, moves, 'dee', 'answer', 7)
    expect(allIn(s, players, moves)).toBe(false)
    expect(due(s, players, moves, T0 + 20_000)).toBe(true)

    const { state, deltas } = advance(s, players, moves, T0 + 20_000, seq())
    expect(state.phase).toBe('reveal')
    expect(deltas.ana).toBeGreaterThan(deltas.ben)
    expect(deltas.ana).toBeLessThanOrEqual(1000)
    expect(deltas.ben).toBeGreaterThanOrEqual(500)
    expect(deltas.cy).toBeUndefined()
    const next = advance(state, players, {}, T0 + 30_000, seq()).state
    expect([next.phase, next.round]).toEqual(['play', 1])
  })

  it('never shows the answer before the reveal', () => {
    const s = start('quiz')
    const v = viewFor(s, players, {}, T0, null)
    expect(v.reveal).toBeNull()
    expect(JSON.stringify(v)).not.toContain('"correct"')
  })

  it('ends with a final phase after the last round', () => {
    let s = start('quiz')
    s = { ...s, round: s.rounds - 1, phase: 'reveal' }
    expect(advance(s, players, {}, T0, seq()).state.phase).toBe('final')
  })
})

describe('Zingers', () => {
  it('hides authors while voting, blocks self votes and gives points per vote', () => {
    const s = start('zingers')
    const moves: Moves = {}
    for (const id of ['ana', 'ben', 'cy']) put(s, moves, id, 'answer', `${id} joke`)
    const voting = advance(s, players, moves, T0 + 75_000, seq()).state
    expect(voting.phase).toBe('vote')
    expect(voting.ballot.sort()).toEqual(['ana', 'ben', 'cy'])

    const tv = viewFor(voting, players, moves, T0, null)
    expect(JSON.stringify(tv.card)).not.toMatch(/"ana"|"ben"|"cy"/)
    const anaIdx = voting.ballot.indexOf('ana')
    const benIdx = voting.ballot.indexOf('ben')
    expect(put(voting, moves, 'ana', 'vote', anaIdx)).toMatch(/own/)
    put(voting, moves, 'ana', 'vote', benIdx)
    put(voting, moves, 'cy', 'vote', benIdx)
    put(voting, moves, 'dee', 'vote', benIdx)
    // ben has someone to vote for too, so the round waits for him.
    expect(allIn(voting, players, moves)).toBe(false)
    put(voting, moves, 'ben', 'vote', anaIdx)
    expect(allIn(voting, players, moves)).toBe(true)

    const { state, deltas } = advance(voting, players, moves, T0 + 80_000, seq())
    expect(state.reveal?.kind).toBe('zingers')
    expect(deltas.ben).toBe(3 * 100 + 250)
    expect(deltas.ana).toBe(100)
  })

  it('skips voting when fewer than two people answered', () => {
    const s = start('zingers')
    const moves: Moves = {}
    put(s, moves, 'ana', 'answer', 'lonely joke')
    expect(advance(s, players, moves, T0 + 75_000, seq()).state.phase).toBe('reveal')
  })
})

describe('Most Likely To', () => {
  it('rewards voting with the room', () => {
    const s = start('likely')
    const moves: Moves = {}
    put(s, moves, 'ana', 'vote', 'dee')
    put(s, moves, 'ben', 'vote', 'dee')
    put(s, moves, 'cy', 'vote', 'ana')
    put(s, moves, 'dee', 'vote', 'dee')
    expect(put(s, moves, 'dee', 'vote', 'ghost')).toMatch(/locked/)
    const { state, deltas } = advance(s, players, moves, T0, seq())
    expect(state.reveal?.kind === 'likely' && state.reveal.top).toEqual(['dee'])
    expect(deltas).toEqual({ ana: 200, ben: 200, dee: 200 })
  })
})

describe('Dial It In', () => {
  it('only shows the target to the clue giver and scores by distance', () => {
    const s = start('dial')
    const giver = s.order[0]
    const others = players.filter((p) => p.id !== giver)
    expect(s.phase).toBe('clue')
    expect(viewFor(s, players, {}, T0, null).card.target).toBeUndefined()
    expect(viewFor(s, players, {}, T0, others[0]).card.target).toBeUndefined()
    expect(viewFor(s, players, {}, T0, players.find((p) => p.id === giver)!).card.target).toBe(s.targets[0])

    const moves: Moves = {}
    expect(put(s, moves, others[0].id, 'clue', 'soup')).toMatch(/moved on/)
    put(s, moves, giver, 'clue', 'soup')
    expect(allIn(s, players, moves)).toBe(true)
    const guessing = advance(s, players, moves, T0, seq()).state
    expect(guessing.phase).toBe('play')
    const t = s.targets[0]
    put(guessing, moves, others[0].id, 'guess', t)
    put(guessing, moves, others[1].id, 'guess', t > 50 ? t - 8 : t + 8)
    put(guessing, moves, others[2].id, 'guess', t > 50 ? 0 : 100)
    const { deltas } = advance(guessing, players, moves, T0, seq())
    expect(deltas[others[0].id]).toBe(400)
    expect(deltas[others[1].id]).toBe(250)
    expect(deltas[others[2].id]).toBeUndefined()
    expect(deltas[giver]).toBe(220)
  })

  it('skips the round when the clue giver runs out of time', () => {
    const s = start('dial')
    const out = advance(s, players, {}, T0 + 60_000, seq())
    expect(out.state.phase).toBe('reveal')
    expect(out.deltas).toEqual({})
  })
})

describe('Doodle Dash', () => {
  it('matches guesses loosely', () => {
    expect(sameWord('Hot-Air Balloons!', 'hot air balloon')).toBe(true)
    expect(sameWord('yoyo', 'yo-yo')).toBe(true)
    expect(sameWord('cats', 'cat')).toBe(true)
    expect(sameWord('dog', 'cat')).toBe(false)
    expect(sameWord('', 'cat')).toBe(false)
  })

  it('keeps the word secret from guessers until they get it', () => {
    const s = start('doodle')
    const drawer = players.find((p) => p.id === s.order[0])!
    const guesser = players.find((p) => p.id !== drawer.id)!
    const word = s.deck.length ? (viewFor(s, players, {}, T0, drawer).card.word as string) : ''
    expect(word).toBeTruthy()
    expect(viewFor(s, players, {}, T0, guesser).card.word).toBeUndefined()
    expect(viewFor(s, players, {}, T0, null).card.word).toBeUndefined()

    const moves: Moves = {}
    expect(put(s, moves, drawer.id, 'strokes', [{ c: 0, w: 1, p: [0, 0, 500, 500] }])).toBeNull()
    expect(put(s, moves, drawer.id, 'strokes', [{ c: 99, w: 1, p: [0, 0] }])).toMatch(/too big/)
    expect(put(s, moves, drawer.id, 'guess', word)).toMatch(/moved on/)
    put(s, moves, guesser.id, 'guess', 'definitely wrong')
    expect(viewFor(s, players, moves, T0, null).card.feed).toEqual([{ playerId: guesser.id, text: 'definitely wrong' }])
    put(s, moves, guesser.id, 'guess', word.toUpperCase(), T0 + 5000)
    expect(viewFor(s, players, moves, T0, guesser).card.word).toBe(word)
    expect(put(s, moves, guesser.id, 'guess', word)).toMatch(/already/)
    for (const p of players) if (p.id !== drawer.id && p.id !== guesser.id) put(s, moves, p.id, 'guess', word, T0 + 40_000)
    expect(allIn(s, players, moves)).toBe(true)
    const { deltas } = advance(s, players, moves, T0 + 40_000, seq())
    expect(deltas[drawer.id]).toBe(300)
    expect(deltas[guesser.id]).toBeGreaterThan(300)
  })
})
