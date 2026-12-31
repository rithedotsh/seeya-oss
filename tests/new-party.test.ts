import { describe, expect, it } from 'vitest'
import { newPartyHref, offerHref, offersOn, readNewParty, sourceFor, sourceOfNext } from '@/lib/new-party'
import { safeNext } from '@/lib/utils'

const party = {
  slug: 'abc123',
  kind: 'holiday',
  theme: 'fireworks',
  accent: 'berry',
  startsAt: new Date('2027-02-14T20:00:00Z'),
}
const nextOf = (href: string) => new URL(href, 'http://x').searchParams.get('next')!

describe('new party links', () => {
  it('carry the kind, look and source through sign-up', () => {
    const next = safeNext(nextOf(offerHref(party, 'reply')!))
    expect(next).toBe('/events?kind=holiday&theme=fireworks&accent=berry&from=reply')
    expect(sourceOfNext(next)).toBe('reply')
  })
  it('work with nothing set', () => {
    expect(nextOf(newPartyHref({}))).toBe('/events')
    expect(sourceOfNext('/events')).toBeNull()
    expect(sourceOfNext(undefined)).toBeNull()
  })
  it('drop values that are not on the lists', () => {
    expect(readNewParty({ kind: 'toString', theme: '<script>', accent: ['berry'], from: 'someone' })).toEqual({})
    expect(sourceOfNext('/events?from=constructor')).toBeNull()
  })
})

describe('offers', () => {
  it('leave parties that were already out unchanged', () => {
    const newYear = { ...party, startsAt: new Date('2027-01-03T00:00:00Z') } // Jan 2, 4 PM Pacific
    expect(offersOn(newYear)).toBe(false)
    expect(offerHref(newYear, 'reply')).toBeNull()
  })
  it('count the demo party apart from real guests', () => {
    expect(sourceFor({ slug: 'demo' }, 'reply')).toBe('demo')
    expect(sourceFor(party, 'reply')).toBe('reply')
  })
})
