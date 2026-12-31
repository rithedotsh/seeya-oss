import { describe, expect, it } from 'vitest'
import { simpleEmail } from '@/lib/email'
import { rsvpCookieName } from '@/lib/form'
import { replySummary, replyToSelf, savedReplies } from '@/lib/replies'

const going = { status: 'going', adults: 2, kids: 1, waitlisted: false }

describe('replySummary', () => {
  it('describes each kind of reply', () => {
    expect(replySummary(going)).toBe('Going, party of 3')
    expect(replySummary({ ...going, waitlisted: true })).toBe('On the waitlist, party of 3')
    expect(replySummary({ ...going, status: 'maybe', kids: 0, adults: 1 })).toBe('Maybe, party of 1')
    expect(replySummary({ ...going, status: 'no', adults: 0, kids: 0 })).toBe("Can't make it")
  })
  it('puts the private link at the end of the message a guest sends themselves', () => {
    expect(replyToSelf('Game Night', 'Sat, Jan 2', going, 'https://x.test/r/abc')).toBe(
      'My reply to Game Night (Sat, Jan 2): Going, party of 3. See or change it here: https://x.test/r/abc',
    )
  })
})

describe('savedReplies', () => {
  const eventId = '6f1f7c2e-1d5b-4a0a-9a52-1c2b3d4e5f60'
  it('reads back the cookies the reply form sets, and ignores everything else', () => {
    expect(
      savedReplies([
        { name: rsvpCookieName(eventId), value: 'tok' },
        { name: 'rsvp_nothex', value: 'x' },
        { name: 'session', value: 'y' },
        { name: rsvpCookieName(eventId), value: '' },
      ]),
    ).toEqual([{ eventId, token: 'tok' }])
  })
})

describe('simpleEmail links', () => {
  it('lists extra links in both versions and escapes them', () => {
    const { text, html } = simpleEmail({
      greeting: 'Hi',
      lines: [],
      button: { label: 'One', url: 'https://x.test/1' },
      links: [{ label: '<b>Two</b>', url: 'https://x.test/2' }],
      footer: 'f',
    })
    expect(text).toContain('<b>Two</b>: https://x.test/2')
    expect(html).toContain('&lt;b&gt;Two&lt;/b&gt;')
    expect(html).not.toContain('<b>Two')
  })
})
