import { describe, expect, it } from 'vitest'
import type { RsvpRow } from '@/lib/db/schema'
import {
  partyEnd,
  daysBetween,
  formatShortDate,
  isMapsLink,
  mapsUrl,
  money,
  partsInZone,
  shiftDay,
  smsHref,
  summarize,
  whatsappHref,
  zonedToUtc,
} from '@/lib/event-utils'

const rsvp = (over: Partial<RsvpRow>): RsvpRow =>
  ({
    id: crypto.randomUUID(),
    status: 'going',
    adults: 2,
    kids: 0,
    waitlisted: false,
    hiddenAt: null,
    allergies: null,
    diet: null,
    kidsDetails: [],
    kidsAges: null,
    name: 'Guest',
    ...over,
  }) as RsvpRow

describe('time zones', () => {
  it('turns a wall-clock time in a zone into the right instant', () => {
    expect(zonedToUtc('2026-12-31', '20:00', 'America/New_York').toISOString()).toBe('2027-01-01T01:00:00.000Z')
    expect(zonedToUtc('2026-07-04', '18:30', 'America/Los_Angeles').toISOString()).toBe('2026-07-05T01:30:00.000Z')
    expect(zonedToUtc('2026-12-31', '20:00', 'Asia/Kolkata').toISOString()).toBe('2026-12-31T14:30:00.000Z')
  })

  it('handles the daylight saving switch', () => {
    // 2026-03-08 is the US spring-forward day: 10:00 is already EDT (UTC-4).
    expect(zonedToUtc('2026-03-08', '10:00', 'America/New_York').toISOString()).toBe('2026-03-08T14:00:00.000Z')
  })

  it('round-trips through partsInZone', () => {
    const at = zonedToUtc('2026-11-29', '14:00', 'Europe/London')
    expect(partsInZone(at, 'Europe/London')).toEqual({ day: '2026-11-29', time: '14:00' })
  })

  it('does day arithmetic without time zone drift', () => {
    expect(daysBetween('2026-12-25', '2027-01-01')).toBe(7)
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28')
    expect(formatShortDate('2026-12-31', null)).toBe('Dec 31')
  })
})

describe('headcounts', () => {
  it('counts only confirmed, visible replies', () => {
    const s = summarize([
      rsvp({ adults: 2, kids: 1 }),
      rsvp({ adults: 1, kids: 2 }),
      rsvp({ status: 'maybe', adults: 2, kids: 1 }),
      rsvp({ status: 'no' }),
      rsvp({ waitlisted: true, adults: 4 }),
      rsvp({ hiddenAt: new Date(), adults: 10 }),
    ])
    expect(s.goingParties).toBe(2)
    expect(s.goingAdults).toBe(3)
    expect(s.goingKids).toBe(3)
    expect(s.maybeParties).toBe(1)
    expect(s.maybeHeads).toBe(3)
    expect(s.declined).toBe(1)
    expect(s.waitlisted).toBe(1)
  })

  it('lists allergies for anyone who might come, and sorts diets by headcount', () => {
    const s = summarize([
      rsvp({ name: 'A', allergies: ' Nuts ', diet: 'Veg', adults: 2 }),
      rsvp({ name: 'B', status: 'maybe', allergies: 'Dairy' }),
      rsvp({ name: 'C', status: 'no', allergies: 'Egg' }),
      rsvp({ name: 'D', diet: 'Vegan', adults: 1 }),
      rsvp({ name: 'E', diet: 'Veg', adults: 1, kids: 1 }),
    ])
    expect(s.allergies).toEqual([
      { name: 'A', allergies: 'Nuts' },
      { name: 'B', allergies: 'Dairy' },
    ])
    expect(s.diets).toEqual([
      ['Veg', 4],
      ['Vegan', 1],
    ])
  })
})

describe('links and money', () => {
  it('formats cents as dollars', () => {
    expect(money(25000, 'USD', null)).toBe('$250')
    expect(money(1999, 'USD', null)).toBe('$19.99')
  })

  it('uses a maps link as is, and searches for a plain address', () => {
    expect(isMapsLink('https://maps.app.goo.gl/abc')).toBe(true)
    expect(isMapsLink('12 Elm St')).toBe(false)
    expect(mapsUrl('12 Elm St, Springfield')).toContain(encodeURIComponent('12 Elm St, Springfield'))
  })

  it('builds WhatsApp and text links with the message encoded', () => {
    const body = 'Hi! Party at 7 & bring snacks?'
    expect(decodeURIComponent(whatsappHref('+1 (555) 123-4567', body, null))).toContain(body)
    expect(decodeURIComponent(smsHref('5551234567', body, null))).toContain(body)
  })
})

describe('party end time', () => {
  const end = (start: string, finish: string) => partyEnd('2026-12-31', start, finish, 'America/New_York')?.toISOString()

  it('keeps an end at midnight or later on the next day', () => {
    expect(end('20:00', '00:00')).toBe('2027-01-01T05:00:00.000Z')
    expect(end('20:00', '01:30')).toBe('2027-01-01T06:30:00.000Z')
  })

  it('keeps an end before midnight on the same day', () => {
    expect(end('14:00', '17:00')).toBe('2026-12-31T22:00:00.000Z')
    expect(end('14:00', '14:00')).toBeUndefined()
  })
})
