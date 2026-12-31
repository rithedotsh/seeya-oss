import { describe, expect, it } from 'vitest'
import { buildIcs, googleCalendarUrl } from '@/lib/calendar'

const event = {
  id: '6f9c1d2e-0000-4000-8000-000000000001',
  title: 'New Year, New Us; party',
  startsAt: new Date('2026-12-31T20:00:00Z'),
  endsAt: null,
  locationName: 'Our place',
  address: '12 Elm St, Springfield',
  updatedAt: new Date('2026-12-01T00:00:00Z'),
}

describe('calendar files', () => {
  it('builds a valid event with escaped text and CRLF line endings', () => {
    const ics = buildIcs(event, 'https://seeya.events/i/nye', true)
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(ics).toContain('SUMMARY:New Year\\, New Us\\; party')
    expect(ics).toContain('DTSTART:20261231T200000Z')
    // No end time: three hours long.
    expect(ics).toContain('DTEND:20261231T230000Z')
    expect(ics).toContain('LOCATION:Our place\\, 12 Elm St\\, Springfield')
    for (const line of ics.split('\r\n')) expect(line.length).toBeLessThanOrEqual(75)
  })

  it('leaves the address out when the host hides it', () => {
    const ics = buildIcs(event, 'https://seeya.events/i/nye', false)
    expect(ics).toContain('LOCATION:Our place')
    expect(ics).not.toContain('Elm St')
  })

  it('makes a Google Calendar link', () => {
    const url = googleCalendarUrl(event, 'https://seeya.events/i/nye', true)
    expect(url).toContain('calendar.google.com')
    expect(url).toContain('20261231T200000Z')
  })
})
