import { describe, expect, it } from 'vitest'
import type { BabyGameRow, BabyGuessRow, BabyPhotoRow } from '@/lib/db/schema'
import { nameChoices, nameKey, scoreGuesses } from '@/lib/baby'

const photo = (id: string, name: string) => ({ id, name }) as BabyPhotoRow
const guess = (id: string, answers: Record<string, string>, at: string) =>
  ({ id, name: id, answers, createdAt: new Date(at) }) as BabyGuessRow

describe('Guess Who’s the Baby scoring', () => {
  const photos = [photo('p1', 'Aunt May'), photo('p2', 'Uncle Raj'), photo('p3', 'Grandpa Joe')]

  it('scores each guess, ignoring case and spacing', () => {
    const { total, players, correctByPhoto } = scoreGuesses(photos, [
      guess('ana', { p1: 'aunt  may', p2: 'Uncle Raj', p3: 'Aunt May' }, '2026-12-31T20:00:00Z'),
      guess('ben', { p1: 'Uncle Raj' }, '2026-12-31T20:01:00Z'),
    ])
    expect(total).toBe(3)
    expect(players.map((p) => [p.id, p.score])).toEqual([
      ['ana', 2],
      ['ben', 0],
    ])
    expect(correctByPhoto.get('p1')).toBe(1)
    expect(correctByPhoto.get('p3')).toBe(0)
  })

  it('breaks ties by who answered first', () => {
    const { players } = scoreGuesses(photos, [
      guess('late', { p1: 'Aunt May' }, '2026-12-31T20:05:00Z'),
      guess('early', { p2: 'Uncle Raj' }, '2026-12-31T20:00:00Z'),
    ])
    expect(players.map((p) => p.id)).toEqual(['early', 'late'])
  })

  it('offers each name once, sorted, including extra names', () => {
    const game = { extraNames: ['aunt may', 'Cousin Lee'] } as unknown as BabyGameRow
    expect(nameChoices(game, photos)).toEqual(['Aunt May', 'Cousin Lee', 'Grandpa Joe', 'Uncle Raj'])
    expect(nameKey(' Aunt  MAY ')).toBe(nameKey('aunt may'))
  })
})
