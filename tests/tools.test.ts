import { describe, expect, it, vi } from 'vitest'
import { GET as challenge } from '@/app/.well-known/openai-apps-challenge/route'
import { POST } from '@/app/mcp/route'
import { ASSISTANT_TOOLS } from '@/lib/assistant-tools'
import { channelOf } from '@/lib/channels'
import { CHECKLIST_KEYS, checklistFor } from '@/lib/checklist'
import { newPartyHref, readNewParty } from '@/lib/new-party'
import { partyFood, readPartySize } from '@/lib/party-food'
import { safeNext } from '@/lib/utils'
import { TONES, WORDING_KEYS, wordingFor, type Tone } from '@/lib/wording'

vi.mock('@/lib/request-site-url', () => ({ requestSiteUrl: async () => 'https://party.example' }))

/** What the new party form gets after someone opens a link and signs up. */
const opened = (href: string) => {
  const next = safeNext(new URL(href, 'https://party.example').searchParams.get('next'))
  return readNewParty(Object.fromEntries(new URLSearchParams(next?.split('?')[1])))
}

describe('party food', () => {
  it('works out pizzas, drinks and ice', () => {
    const [pizza, ...rest] = partyFood({ adults: 12, kids: 8, hours: 3, main: 'pizza' })
    expect(pizza).toMatchObject({ amount: 48, buy: '6 large pizzas (8 slices each)' })
    expect(rest.find((l) => l.name === 'Drinks')!.amount).toBe(80)
    expect(rest.find((l) => l.name === 'Ice')!.amount).toBe(20)
  })
  it('survives odd numbers from a link', () => {
    expect(readPartySize({ adults: '-5', kids: '1e9', hours: 'x', main: 'constructor' })).toEqual({ adults: 0, kids: 500, hours: 3, main: 'pizza' })
  })
})

describe('invitation wording', () => {
  it('fills every blank for every party and tone', () => {
    for (const k of WORDING_KEYS)
      for (const t of Object.keys(TONES) as Tone[]) {
        const text = wordingFor(k, t, { who: 'Ana $& Tom', when: 'June 5', where: 'the park', replyBy: 'June 1', extras: ['gifts'] })
        expect(text).toContain('Ana $& Tom')
        expect(text).toMatch(/No gifts, please.*reply by June 1\.$/)
        expect(text).not.toMatch(/[{}[\]]/)
        expect(wordingFor(k, t)).toContain('[name]')
      }
  })
  it('starts sentences with a capital', () => {
    expect(wordingFor('kids-birthday', 'short', { who: 'maya' })).toMatch(/^Maya/)
  })
})

describe('party checklist', () => {
  it('dates each step in order and flags the late ones', () => {
    for (const k of CHECKLIST_KEYS) {
      const days = checklistFor(k, '2027-06-12', '2027-06-01').map((i) => i.day!)
      expect(days).toEqual([...days].sort())
    }
    const items = checklistFor('potluck', '2027-06-12', '2027-06-01')
    expect(items.find((i) => i.title === 'Send invites')).toMatchObject({ day: '2027-05-29', late: true })
    expect(items.at(-1)!.late).toBe(false)
  })
})

describe('links that open a filled-in party', () => {
  it('keeps the name, date, time and words', () => {
    const party = { kind: 'dinner', title: 'Lee & Jo’s dinner?', date: '2027-06-12', time: '18:30', description: 'Come hungry & early #1', from: 'assistant' } as const
    expect(opened(newPartyHref(party))).toEqual(party)
  })
  it('still never leaves the site after signing in', () => {
    for (const bad of ['//evil.example', '/\\evil.example', '/%2f%2fevil.example', '/%5cevil.example', 'https://evil.example', '/a\n/b', '/events?x=<b>', 'javascript:alert(1)'])
      expect(safeNext(bad), bad).toBeUndefined()
    expect(safeNext('/events?title=A%20%26%20B')).toBe('/events?title=A%20%26%20B')
  })
  it('drops dates and times that are not real', () => {
    expect(readNewParty({ date: '2027-02-31', time: '25:00', title: '  ', description: 5 })).toEqual({})
    expect(readNewParty({ title: 'x'.repeat(500) }).title).toHaveLength(120)
  })
})

describe('search and AI channels', () => {
  it('knows who sent a visitor', () => {
    expect(channelOf('www.google.co.uk')).toBe('google')
    expect(channelOf('gemini.google.com')).toBe('gemini')
    expect(channelOf('chatgpt.com')).toBe('chatgpt')
    expect(channelOf('copilot.microsoft.com')).toBe('copilot')
    expect(channelOf('notgoogle.com')).toBe(null)
    expect(channelOf('google.com.evil.example')).toBe(null)
  })
})

describe('OpenAI domain check', () => {
  it('answers with only the code, and 404 without one', async () => {
    vi.stubEnv('OPENAI_APPS_CHALLENGE', '')
    expect(challenge().status).toBe(404)
    vi.stubEnv('OPENAI_APPS_CHALLENGE', ' abc123\n')
    expect(await challenge().text()).toBe('abc123')
    vi.unstubAllEnvs()
  })
})

describe('AI assistant tools', () => {
  let id = 0
  const rpc = async (method: string, params: object = {}) => {
    const res = await POST(
      new Request('https://party.example/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18' },
        body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
      }),
    )
    const body = await res.text()
    return JSON.parse(body.match(/^data: (.*)$/m)?.[1] ?? body)
  }
  const call = async (name: string, args: object) => (await rpc('tools/call', { name, arguments: args })).result

  it('lists read-only tools that match the page about them', async () => {
    const { result } = await rpc('tools/list')
    expect(result.tools.map((t: { name: string }) => t.name)).toEqual(ASSISTANT_TOOLS.map((t) => t.name))
    for (const t of result.tools) expect(t).toMatchObject({ title: expect.any(String), annotations: { readOnlyHint: true, destructiveHint: false } })
  })
  it('hands over a link to a filled-in invite', async () => {
    const { structuredContent } = await call('party_invite_link', { title: 'Maya turns 6', ready_made: 'kids-birthday', date: '2027-06-12', time: '14:00', words: 'Cake!' })
    expect(structuredContent.url).toMatch(/^https:\/\/party\.example\/sign-up\?/)
    expect(opened(structuredContent.url)).toEqual({ start: 'kids-birthday', title: 'Maya turns 6', date: '2027-06-12', time: '14:00', description: 'Cake!', from: 'assistant' })
  })
  it('answers the other three and refuses bad dates', async () => {
    expect((await call('party_food', { adults: 20 })).structuredContent.items[0].buy).toMatch(/^8 large pizzas/)
    expect((await call('invitation_wording', { occasion: 'potluck' })).structuredContent.versions).toHaveLength(3)
    expect((await call('party_checklist', { party: 'potluck', date: '2027-06-12' })).structuredContent.items[0].day).toBe('2027-05-29')
    expect((await call('party_checklist', { party: 'potluck', date: '2027-02-31' })).isError).toBe(true)
    expect((await call('party_food', { adults: 0 })).isError).toBe(true)
    expect((await call('party_checklist', { party: 'potluck', date: '2020-06-12' })).content[0].text).toContain('(this date has passed)')
  })
})
