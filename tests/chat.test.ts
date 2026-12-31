import { describe, expect, it } from 'vitest'
import { chatOn, guestCanChat, toChatItem } from '@/lib/chat'

const party = { slug: 'abc', guestChat: true, status: 'open' }

describe('private messages', () => {
  it('needs the switch, a live party and not the demo', () => {
    expect(chatOn(party)).toBe(true)
    expect(chatOn({ ...party, status: 'closed' })).toBe(true)
    expect(chatOn({ ...party, guestChat: false })).toBe(false)
    expect(chatOn({ ...party, status: 'archived' })).toBe(false)
    expect(chatOn({ ...party, slug: 'demo' })).toBe(false)
  })
  it('only opens for a guest whose reply is there and not hidden', () => {
    expect(guestCanChat(party, { hiddenAt: null })).toBe(true)
    expect(guestCanChat(party, { hiddenAt: new Date() })).toBe(false)
    expect(guestCanChat(party, null)).toBe(false)
    expect(guestCanChat({ ...party, guestChat: false }, { hiddenAt: null })).toBe(false)
  })
  it('sends the browser only what the chat shows', () => {
    const item = toChatItem({
      id: 'm1', eventId: 'e1', rsvpId: 'r1', fromHost: true, body: 'Hi', seenAt: null, createdAt: new Date(0),
    })
    expect(item).toEqual({ id: 'm1', fromHost: true, body: 'Hi', seen: false, createdAt: '1970-01-01T00:00:00.000Z' })
  })
})
