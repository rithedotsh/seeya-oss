import { describe, expect, it } from 'vitest'
import { friendlyError, normalizePlan } from '@/lib/ai-planner'

const good = {
  name: 'Citrus rooftop',
  blurb: 'Bright and breezy.',
  palette: ['#FFF8E1', '#ff9800', '#4caf50', '#22311b'],
  pattern: 'waves',
  words: ['Zesty', 'Sunny', 'Loud', 'Late'],
  decor: ['Lemons in bowls'],
  food: [{ name: 'Tacos', unit: 'tacos', perAdult: 3, perKid: 1 }],
  activities: ['Lawn games'],
  shopping: ['Lemons'],
  timeline: ['1 week before: buy lemons'],
  tip: 'Buy lemons in bulk.',
}

describe('normalizePlan', () => {
  it('keeps a good plan', () => {
    const plan = normalizePlan(good)
    expect(plan).toMatchObject({ name: 'Citrus rooftop', pattern: 'waves', food: good.food })
    expect(plan?.palette[0]).toBe('#fff8e1')
  })
  it('rejects answers with no name', () => {
    expect(normalizePlan(null)).toBeNull()
    expect(normalizePlan({ ...good, name: ' ' })).toBeNull()
  })
  it('swaps bad colors, patterns and amounts for safe ones', () => {
    const plan = normalizePlan({
      ...good,
      palette: ['red', 'url(https://x.test)', '#fff', '#000000'],
      pattern: 'plaid',
      words: ['One'],
      food: [{ name: 'Cake', unit: '', perAdult: -4, perKid: 9999 }, null, 'pie'],
    })
    expect(plan?.palette.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true)
    expect(plan?.pattern).toBe('dots')
    expect(plan?.words).toHaveLength(4)
    expect(plan?.food).toEqual([{ name: 'Cake', unit: 'servings', perAdult: 1, perKid: 50 }])
  })
  it('only keeps https sources and inline images', () => {
    const plan = normalizePlan({
      ...good,
      sources: [{ title: 'Bad', url: 'javascript:alert(1)' }, { title: 'Good', url: 'https://example.com/' }],
      image: 'https://example.com/track.png',
    })
    expect(plan?.sources).toEqual([{ title: 'Good', url: 'https://example.com/' }])
    expect(plan?.image).toBeUndefined()
  })
})

describe('friendlyError', () => {
  it('explains a bad key', () => {
    expect(friendlyError({ status: 401 })).toMatch(/key/)
  })
})
