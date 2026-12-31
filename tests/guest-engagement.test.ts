import { describe, expect, it } from 'vitest'
import { shortName } from '@/components/invite/guest-list'
import { unsubscribeSig, validUnsubscribe } from '@/lib/guest-email'

describe('shortName', () => {
  it('keeps first name and last initial', () => {
    expect(shortName('Priya Raman')).toBe('Priya R.')
    expect(shortName('  ana   maria lopez ')).toBe('ana L.')
  })
  it('leaves single names and family names alone', () => {
    expect(shortName('Marcus')).toBe('Marcus')
    expect(shortName('The Okafor Family')).toBe('The Okafor Family')
  })
})

describe('unsubscribe links', () => {
  const id = '6f1f7c2e-1d5b-4a0a-9a52-1c2b3d4e5f60'
  it('accepts its own signature and rejects others', () => {
    const sig = unsubscribeSig(id)
    expect(validUnsubscribe(id, sig)).toBe(true)
    expect(validUnsubscribe(id, sig.replace(/.$/, sig.endsWith('A') ? 'B' : 'A'))).toBe(false)
    expect(validUnsubscribe('00000000-0000-0000-0000-000000000000', sig)).toBe(false)
    expect(validUnsubscribe(id, '')).toBe(false)
  })
})
