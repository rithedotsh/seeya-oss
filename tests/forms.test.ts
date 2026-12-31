import { describe, expect, it } from 'vitest'
import { MAX_AMOUNT, amount, int, str } from '@/lib/form'
import { describeKids, formatKids, parseKids, splitAllergies } from '@/lib/guest-details'
import { fillMessage, firstNameOf, safeUrl, timeAgo } from '@/lib/messages'

const form = (data: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries(data)) f.set(k, v)
  return f
}

describe('form parsing', () => {
  it('trims and caps text', () => {
    expect(str(form({ a: '  hello  ' }), 'a')).toBe('hello')
    expect(str(form({ a: 'abcdef' }), 'a', 3)).toBe('abc')
    expect(str(form({}), 'a')).toBe('')
  })

  it('clamps numbers and falls back on junk', () => {
    expect(int(form({ n: '7' }), 'n', 0, 5)).toBe(5)
    expect(int(form({ n: '-3' }), 'n', 0, 5)).toBe(0)
    expect(int(form({ n: 'two' }), 'n', 0, 5, 2)).toBe(2)
  })

  it('reads money typed the way people type it', () => {
    expect(amount(form({ m: '$1,250.50' }), 'm', 'USD')).toBe(125050)
    expect(amount(form({ m: '₹1,50,000' }), 'm', 'INR')).toBe(15_000_000)
    expect(amount(form({ m: '1.234,50 €' }), 'm', 'EUR')).toBe(123450)
    expect(amount(form({ m: '-5' }), 'm', 'USD')).toBe(0)
    expect(amount(form({ m: 'lots' }), 'm', 'USD')).toBe(0)
  })

  it('saves yen and rupiah in whole units, inside what the column can hold', () => {
    expect(amount(form({ m: '¥25,000' }), 'm', 'JPY')).toBe(25000)
    expect(amount(form({ m: '50.000.000' }), 'm', 'IDR')).toBe(50_000_000)
    expect(amount(form({ m: '999999999999' }), 'm', 'USD')).toBe(MAX_AMOUNT)
  })
})

describe('kids and allergies', () => {
  it('parses kid details safely from the form', () => {
    expect(parseKids('[{"age":3,"gender":"girl"},{"age":"x"}]', 3)).toEqual([
      { age: 3, gender: 'girl' },
      { age: null, gender: '' },
      { age: null, gender: '' },
    ])
    expect(parseKids('not json', 1)).toEqual([{ age: null, gender: '' }])
    expect(parseKids('[{"age":40}]', 1)).toEqual([{ age: null, gender: '' }])
  })

  it('describes kids so an age never reads as a count', () => {
    const kids = [
      { age: 2, gender: 'boy' as const },
      { age: 0, gender: 'girl' as const },
    ]
    expect(describeKids(kids)).toBe('Boy, 2 yrs · Girl, under 1')
    expect(formatKids(kids)).toBe('2 (boy), under 1 (girl)')
  })

  it('splits allergies into the chips and anything else typed', () => {
    expect(splitAllergies('Nuts, Dairy')).toEqual({ known: ['Nuts', 'Dairy'], other: '' })
    expect(splitAllergies('Nuts, kiwi, ')).toEqual({ known: ['Nuts'], other: 'kiwi' })
  })
})

describe('messages', () => {
  it('fills thank-you templates', () => {
    expect(fillMessage('{hi} Thanks for coming.{gift}', 'Sam', 'puzzle')).toBe(
      'Hi Sam! Thanks for coming. And thank you for the puzzle, it was perfect.',
    )
    expect(fillMessage('{hi} Thanks for coming.{gift}', null, null)).toBe('Hi everyone! Thanks for coming.')
  })

  it('picks a first name', () => {
    expect(firstNameOf('The Patel family')).toBe('Patel')
    expect(firstNameOf('Ana María Lopez')).toBe('Ana')
  })

  it('says how long ago', () => {
    const now = new Date('2026-12-31T12:00:00Z')
    expect(timeAgo(new Date('2026-12-31T11:59:40Z'), now)).toBe('just now')
    expect(timeAgo(new Date('2026-12-31T11:15:00Z'), now)).toBe('45 min ago')
    expect(timeAgo(new Date('2026-12-30T12:00:00Z'), now)).toBe('1 day ago')
  })

  it('only allows web links', () => {
    expect(safeUrl('venmo.com/u/sam')).toBe('https://venmo.com/u/sam')
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl('')).toBeNull()
  })
})
