import { describe, expect, it } from 'vitest'
import { BINGO_PACKS, LIKELY_PACKS, QUIZ_PACKS, WHO_PACKS, ZINGER_PACKS } from '@/lib/games/content'
import {
  advance,
  allIn,
  cardOrder,
  checkMove,
  due,
  leadOf,
  newState,
  packsFor,
  sameWord,
  select,
  startGame,
  viewFor,
  type Moves,
  type Player,
  type RoomState,
  type Stage,
  placeOf,
  winnerLine,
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

describe('packs', () => {
  it('have unique, short content and four different options per quiz question', () => {
    for (const packs of [ZINGER_PACKS, LIKELY_PACKS, WHO_PACKS, BINGO_PACKS]) {
      expect(new Set(packs.map((p) => p.id)).size).toBe(packs.length)
      for (const p of packs) {
        expect(new Set(p.prompts).size).toBe(p.prompts.length)
        expect(p.prompts.every((t) => t.trim() === t && t.length > 0 && t.length <= 110)).toBe(true)
      }
    }
    expect(new Set(QUIZ_PACKS.map((p) => p.id)).size).toBe(QUIZ_PACKS.length)
    const questions = QUIZ_PACKS.flatMap((p) => p.questions)
    expect(new Set(questions.map((q) => q.q)).size).toBe(questions.length)
    for (const q of questions) expect(new Set(q.options).size).toBe(4)
    for (const p of BINGO_PACKS) expect(p.prompts.length).toBeGreaterThanOrEqual(9)
  })

  it('falls back to the first pack when the new game does not have the old one', () => {
    const food = select(newState(), { kind: 'quiz', pack: 'food' })
    expect(select(food, { kind: 'whosaid' }).pack).toBe('mixed')
    expect(select(food, { kind: 'whosaid', pack: 'childhood' }).pack).toBe('childhood')
    expect(packsFor('doodle')).toEqual([])
    // A room saved before packs existed for this game still plays.
    const old = { ...start('zingers'), pack: 'food' }
    expect(viewFor(old, players, {}, T0, null).card.prompt).toBeTruthy()
  })
})

describe('Who Said It', () => {
  const by = (id: string) => players.find((p) => p.id === id)!

  it('hides the author, takes a bluff from them, and scores guesses and fooling', () => {
    const s = start('whosaid')
    const moves: Moves = {}
    put(s, moves, 'ana', 'answer', 'Mangoes')
    const vote = advance(s, players, moves, T0 + 60_000, seq()).state
    expect([vote.phase, vote.ballot]).toEqual(['vote', ['ana']])

    expect(JSON.stringify(viewFor(vote, players, moves, T0, null).card)).not.toMatch(/ana|yours/)
    expect(viewFor(vote, players, moves, T0, by('ben')).card.yours).toBeUndefined()
    expect(viewFor(vote, players, moves, T0, by('ana')).card.yours).toBe(true)

    expect(put(vote, moves, 'ben', 'vote', 'ben')).toMatch(/Pick/)
    put(vote, moves, 'ben', 'vote', 'ana')
    expect(put(vote, moves, 'ben', 'vote', 'cy')).toMatch(/locked/)
    put(vote, moves, 'cy', 'vote', 'dee')
    put(vote, moves, 'dee', 'vote', 'ben')
    // Waiting on the author too, so the TV never gives them away.
    expect(allIn(vote, players, moves)).toBe(false)
    put(vote, moves, 'ana', 'vote', 'ben')
    expect(allIn(vote, players, moves)).toBe(true)
    const { state, deltas } = advance(vote, players, moves, T0, seq())
    expect(state.reveal?.kind === 'whosaid' && state.reveal.authors).toEqual(['ana'])
    expect(deltas).toEqual({ ben: 300, ana: 200 })
  })

  it('goes through several answers a round, merges repeats, and gives everyone a turn', () => {
    let s = start('whosaid')
    const moves: Moves = {}
    put(s, moves, 'ana', 'answer', 'Pizza!')
    put(s, moves, 'ben', 'answer', 'pizza')
    put(s, moves, 'cy', 'answer', 'Sushi')
    s = advance(s, players, moves, T0, seq()).state
    expect(s.ballot.length).toBe(2)
    const pizza = s.ballot.findIndex((id) => id !== 'cy')
    for (let spot = 0; spot < 2; spot++) {
      expect([s.phase, s.spot, s.reveal]).toEqual(['vote', spot, null])
      put(s, moves, 'dee', 'vote', spot === pizza ? 'ana' : 'cy')
      const out = advance(s, players, moves, T0, seq())
      expect(out.deltas.dee).toBe(300)
      if (spot === pizza) expect(out.state.reveal?.kind === 'whosaid' && out.state.reveal.authors.sort()).toEqual(['ana', 'ben'])
      s = advance(out.state, players, moves, T0, seq()).state
    }
    expect([s.phase, s.round]).toEqual(['play', 1])

    // Someone who hasn't been up yet goes ahead of people who have.
    const next: Moves = {}
    for (const p of players) put(s, next, p.id, 'answer', `${p.id} says`)
    expect(advance(s, players, next, T0, seq()).state.ballot).toContain('dee')
  })

  it('moves on when nobody answered', () => {
    const out = advance(start('whosaid'), players, {}, T0, seq())
    expect([out.state.phase, out.deltas]).toEqual(['reveal', {}])
  })
})

describe('Photo Bingo', () => {
  const ITEM = '3f0c1c1e-0000-4000-8000-000000000001'

  it('gives everyone the same nine squares in a steady order of their own', () => {
    const s = start('bingo')
    expect([s.rounds, s.deck.length]).toEqual([1, 9])
    expect(cardOrder(1, 'ana')).toEqual(cardOrder(1, 'ana'))
    expect(cardOrder(1, 'ana')).not.toEqual(cardOrder(1, 'ben'))
    expect([...cardOrder(1, 'ana')].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('uses the picked length as minutes', () => {
    const out = startGame(select(newState(), { kind: 'bingo', length: 5 }), players, T0, seq())
    expect('state' in out && [out.state.rounds, out.state.deadline]).toEqual([1, T0 + 5 * 60_000])
  })

  it('scores squares, lines and the first bingo, and ends on a full card', () => {
    const s = start('bingo')
    const moves: Moves = {}
    const ana = cardOrder(s.game, 'ana')
    const ben = cardOrder(s.game, 'ben')
    for (const i of [0, 1, 2]) put(s, moves, 'ben', 'snap', { cell: ben[i] }, T0 + 5000)
    expect(put(s, moves, 'ben', 'snap', { cell: 9 })).toMatch(/square/)
    expect(viewFor(s, players, moves, T0, null).players.filter((p) => p.done).map((p) => p.id)).toEqual(['ben'])
    for (const i of ana.slice(0, 8)) put(s, moves, 'ana', 'snap', { cell: i }, T0 + 9000)
    expect(allIn(s, players, moves)).toBe(false)
    put(s, moves, 'ana', 'snap', { cell: ana[8] }, T0 + 10_000)
    expect(allIn(s, players, moves)).toBe(true)
    const { state, deltas } = advance(s, players, moves, T0 + 10_000, seq())
    expect(state.reveal?.kind === 'bingo' && state.reveal.first).toBe('ben')
    expect(deltas).toEqual({ ana: 9 * 100 + 8 * 200, ben: 3 * 100 + 200 + 500 })
  })

  it('keeps photos to the TV, and lets one that was still uploading join the reveal', () => {
    const s = start('bingo')
    const moves: Moves = {}
    put(s, moves, 'ana', 'snap', { cell: 4 })
    const done = advance(s, players, moves, T0, seq()).state
    expect(put(done, moves, 'ana', 'snap', { cell: 5, item: ITEM })).toMatch(/moved on/)
    expect(put(done, moves, 'ana', 'snap', { cell: 4 })).toMatch(/moved on/)
    expect(put(done, moves, 'ana', 'snap', { cell: 4, item: ITEM })).toBeNull()
    expect(viewFor(done, players, moves, T0, null).card.photos).toEqual([{ playerId: 'ana', cell: 4, item: ITEM }])
    expect(JSON.stringify(viewFor(done, players, moves, T0, players[1]))).not.toContain(ITEM)
  })
})

describe('final places', () => {
  const at = (...scores: number[]) => scores.map((score, i) => ({ name: ['Ana', 'Ben', 'Cy', 'Di'][i], score }))

  it('gives tied players the same place', () => {
    const room = at(500, 800, 800, 100)
    expect(room.map((p) => placeOf(room, p.score))).toEqual([3, 1, 1, 4])
  })

  it('names one winner, a tie, or nobody', () => {
    expect(winnerLine(at(1, 2), 'Quiz Rush')).toBe('Ben wins Quiz Rush!')
    expect(winnerLine(at(5, 5, 1), 'Quiz Rush')).toBe('Ana and Ben tie!')
    expect(winnerLine(at(5, 5, 5, 5), 'Quiz Rush')).toBe('A 4-way tie!')
    expect(winnerLine(at(0, 0), 'Quiz Rush')).toBe('Game over')
  })
})
