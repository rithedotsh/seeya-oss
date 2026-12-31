import { describe, expect, it } from 'vitest'
import { PARTY_THEMES, decorDueDate, themesFor } from '@/lib/party-ideas'

describe('party ideas', () => {
  it('shows the themes for the party kind', () => {
    expect(themesFor('dinner').every((t) => t.kind === 'dinner')).toBe(true)
    expect(themesFor('dinner').length).toBeGreaterThan(0)
  })
  it('shows every theme for "Something else"', () => {
    expect(themesFor('other')).toHaveLength(PARTY_THEMES.length)
  })
  it('has unique ids and valid colors', () => {
    expect(new Set(PARTY_THEMES.map((t) => t.id)).size).toBe(PARTY_THEMES.length)
    for (const t of PARTY_THEMES) for (const c of t.palette) expect(c).toMatch(/^#[0-9a-f]{6}$/)
  })
  it('dates decor three days before the party, never in the past', () => {
    expect(decorDueDate('2027-03-10', '2027-01-01')).toBe('2027-03-07')
    expect(decorDueDate('2027-03-10', '2027-03-09')).toBe('2027-03-09')
  })
})
