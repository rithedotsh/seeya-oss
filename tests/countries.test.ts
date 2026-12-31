import { describe, expect, it } from 'vitest'
import { COUNTRIES, internationalPhone, phoneDigits, splitPhone } from '@/lib/countries'
import { CURRENCIES } from '@/lib/currencies'
import { formatDay, formatShortDate, formatTimeRange, money, smsHref, whatsappHref } from '@/lib/event-utils'
import { TIMEZONES, countryOfZone, zonesOf } from '@/lib/timezones'

const to = (phone: string, country: string | null) => /wa\.me\/(\d*)/.exec(whatsappHref(phone, 'hi', country))![1]

describe('parties made before countries', () => {
  it('keep US WhatsApp and text links', () => {
    for (const country of [null, 'US']) {
      expect(to('(555) 123-4567', country)).toBe('15551234567')
      expect(to('+1 555 123 4567', country)).toBe('15551234567')
      expect(to('1-555-123-4567', country)).toBe('15551234567')
      expect(to('+44 20 7946 0123', country)).toBe('442079460123')
    }
    expect(to('12345', null)).toBe('12345')
    expect(smsHref('(555) 123-4567', 'hi', null)).toBe('sms:5551234567?&body=hi')
  })

  it('keep US dates and dollars', () => {
    const startsAt = new Date('2027-01-03T01:00:00Z')
    expect(formatDay(startsAt, 'America/New_York', null)).toBe('Saturday, January 2')
    expect(formatShortDate('2026-12-31', null)).toBe('Dec 31')
    expect(formatTimeRange({ startsAt, endsAt: null, timezone: 'America/New_York', country: null })).toMatch(
      /^8:00\sPM EST onwards$/,
    )
    expect(money(125050, 'USD', null)).toBe('$1,250.50')
  })
})

describe('phone numbers around the world', () => {
  it('adds the calling code of the country they belong to', () => {
    expect(to('98765 43210', 'IN')).toBe('919876543210')
    expect(to('098765 43210', 'IN')).toBe('919876543210')
    expect(to('919876543210', 'IN')).toBe('919876543210')
    expect(to('07911 123456', 'GB')).toBe('447911123456')
    expect(to('+44 (0)7911 123456', 'GB')).toBe('447911123456')
    expect(to('8123 4567', 'SG')).toBe('6581234567')
    expect(to('0151 23456789', 'DE')).toBe('4915123456789')
    expect(to('312 345 6789', 'IT')).toBe('393123456789')
    expect(to('11 2345-6789', 'AR')).toBe('5491123456789')
  })

  it('never puts a 1 in front of a number that has its own calling code', () => {
    expect(to('+65 8123 4567', null)).toBe('6581234567')
    expect(to('011 91 98765 43210', 'US')).toBe('919876543210')
    expect(to('0044 7911 123456', 'IN')).toBe('447911123456')
  })

  it('spots incomplete numbers', () => {
    expect(phoneDigits('12345', 'US')).toBe('')
    expect(phoneDigits('98765', 'IN')).toBe('')
    expect(phoneDigits('+91 98', 'IN')).toBe('')
    expect(phoneDigits('', 'IN')).toBe('')
  })

  it('saves the calling code and splits it off again for the form', () => {
    expect(internationalPhone('98765 43210', 'IN')).toBe('+91 98765 43210')
    expect(internationalPhone('07911 123456', 'GB')).toBe('+44 7911123456')
    expect(internationalPhone('(555) 123-4567', 'US')).toBe('+1 555 123-4567')
    expect(splitPhone('+91 98765 43210', 'US')).toEqual({ country: 'IN', number: '98765 43210' })
    expect(splitPhone('+1 555 123-4567', 'CA')).toEqual({ country: 'CA', number: '555 123-4567' })
    expect(splitPhone('+1 555 123-4567', 'IN')).toEqual({ country: 'US', number: '555 123-4567' })
    expect(splitPhone('98765 43210', 'IN')).toEqual({ country: 'IN', number: '98765 43210' })
  })
})

describe('dates and money around the world', () => {
  it('writes dates the way the country does', () => {
    const day = new Date('2027-01-02T12:00:00Z')
    expect(formatDay(day, 'Asia/Kolkata', 'IN')).toMatch(/^Saturday,? 2 January$/)
    expect(formatShortDate('2027-01-05', 'GB')).toBe('5 Jan')
    expect(formatTimeRange({ startsAt: day, endsAt: null, timezone: 'Asia/Kolkata', country: 'IN' })).toMatch(/5:30\spm IST/i)
    expect(formatTimeRange({ startsAt: day, endsAt: null, timezone: 'Europe/London', country: 'GB' })).toBe('12:00 GMT onwards')
  })

  it('writes money in the party currency', () => {
    expect(money(15_000_000, 'INR', 'IN')).toBe('₹1,50,000')
    expect(money(25000, 'JPY', 'JP')).toBe('¥25,000')
    expect(money(25000, 'AUD', 'AU')).toBe('$250')
    expect(money(25000, 'AUD', 'US')).toBe('A$250')
    expect(money(1250, 'GBP', 'GB')).toBe('£12.50')
  })

  it('has a usable currency, date style and time zone for every country', () => {
    for (const c of COUNTRIES) {
      expect(CURRENCIES[c.currency], c.code).toBeTruthy()
      expect(zonesOf(c.code).length, c.code).toBeGreaterThan(0)
      expect(() => new Intl.NumberFormat(c.locale, { style: 'currency', currency: c.currency })).not.toThrow()
    }
    for (const zone of TIMEZONES) expect(() => new Intl.DateTimeFormat('en', { timeZone: zone })).not.toThrow()
    expect(countryOfZone('Asia/Kolkata')).toBe('IN')
    expect(countryOfZone('America/New_York')).toBe('US')
  })
})
