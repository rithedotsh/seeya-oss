import { readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import nextConfig from '@/next.config.mjs'
import robots from '@/app/robots'
import { features } from '@/lib/features'
import { GAME_PAGES, gamePath } from '@/lib/game-pages'
import { GAME_KINDS } from '@/lib/games/engine'
import { replyByDay } from '@/lib/event-utils'
import { routeOf } from '@/lib/insights'
import { newPartyHref, readNewParty } from '@/lib/new-party'
import { OCCASIONS } from '@/lib/occasions'
import { PARTY_THEMES } from '@/lib/party-ideas'
import { STARTERS } from '@/lib/party-starters'
import { PRIVATE_PATHS } from '@/lib/private-paths.mjs'
import { publicPaths } from '@/lib/public-pages'
import { TOOLS } from '@/lib/tools'
import { safeNext } from '@/lib/utils'

vi.mock('@/lib/request-site-url', () => ({ requestSiteUrl: async () => 'https://party.example' }))

const app = path.join(__dirname, '../app')

/** Every page and route handler in app/, as a URL pattern like "/i/[slug]". */
const routes = readdirSync(app, { recursive: true, encoding: 'utf8' })
  .filter((f) => /(^|\/)(page|route)\.tsx?$/.test(f))
  .map((f) => '/' + path.dirname(f).replace(/^\.$/, ''))

const matches = (rule: string, route: string) => {
  const want = rule.split('/')
  const have = route.split('/')
  return want.every((part, i) => have[i] !== undefined && (part.startsWith(':') || part === have[i]))
}
const isPrivate = (route: string) => PRIVATE_PATHS.some((p) => matches(p, route))

describe('search engines', () => {
  it('knows every page as either public or private, never neither or both', () => {
    const shown = new Set(['/invitations/[slug]', '/themes/[id]', '/themes/[id]/picture', '/games/[slug]', '/sign-in', ...publicPaths()])
    const undecided = routes.filter((r) => shown.has(r) === isPrivate(r))
    expect(undecided).toEqual([])
  })

  it('never lists a private page in the sitemap', () => {
    expect(publicPaths().filter(isPrivate)).toEqual([])
    expect(new Set(publicPaths()).size).toBe(publicPaths().length)
  })

  it('sends noindex on every private path', async () => {
    const rules = await nextConfig.headers!()
    for (const p of PRIVATE_PATHS) {
      const headers = rules.filter((r) => r.source === `${p}/:path*`).flatMap((r) => r.headers)
      expect(headers).toContainEqual({ key: 'X-Robots-Tag', value: expect.stringContaining('noindex') })
    }
  })

  it('keeps AI crawlers off private pages but not public ones', async () => {
    const { rules, sitemap } = await robots()
    const [everyone, ai] = rules as { disallow?: string[] }[]
    expect(everyone.disallow).toBeUndefined()
    for (const p of ['/i/abc', '/a/abc', '/b/abc', '/g/abc', '/play/ABCD', '/games/tv/ABCD', '/events/1', '/api/play/ABCD'])
      expect(ai.disallow!.some((d) => p.startsWith(d)), p).toBe(true)
    expect(publicPaths().filter((p) => ai.disallow!.some((d) => p.startsWith(d)))).toEqual([])
    expect(sitemap).toBe('https://party.example/sitemap.xml')
  })

  it('has titles and descriptions that fit in a search result', () => {
    for (const p of [...OCCASIONS, ...GAME_PAGES, ...TOOLS]) {
      expect(p.title.length, p.title).toBeLessThanOrEqual(52)
      expect(p.description.length, p.description).toBeLessThanOrEqual(160)
    }
    const titles = [...OCCASIONS, ...GAME_PAGES, ...TOOLS].map((p) => p.title)
    expect(new Set(titles).size).toBe(titles.length)
  })

  it('points each occasion at a real starter, themes and game', () => {
    expect(OCCASIONS.map((o) => o.slug).sort()).toEqual(Object.keys(STARTERS).sort())
    for (const o of OCCASIONS) {
      for (const id of o.themes) expect(PARTY_THEMES.some((t) => t.id === id), id).toBe(true)
      expect(publicPaths()).toContain(o.game.href)
    }
  })

  it('opens the ready-made party after signing up', () => {
    for (const o of OCCASIONS) {
      const link = new URL(newPartyHref({ start: o.slug, from: 'search' }), 'http://x')
      const next = safeNext(link.searchParams.get('next'))
      expect(readNewParty(Object.fromEntries(new URLSearchParams(next?.split('?')[1])))).toEqual({ start: o.slug, from: 'search' })
    }
    expect(readNewParty({ start: 'constructor' })).toEqual({})
  })

  it('never starts a party with replies already closed', () => {
    expect(replyByDay('2027-03-20', '2027-01-05')).toBe('2027-03-11')
    expect(replyByDay('2027-01-08', '2027-01-05')).toBe('2027-01-07')
    expect(replyByDay('2027-01-05', '2027-01-05')).toBe('2027-01-05')
  })

  it('leaves pages of a switched-off feature out of the sitemap', () => {
    const was = { ...features }
    try {
      Object.assign(features, { games: false, signups: false })
      expect(publicPaths().filter((p) => /^\/(games|play|invitations|sign-up)/.test(p))).toEqual([])
      expect(publicPaths()).toContain('/themes')
    } finally {
      Object.assign(features, was)
    }
  })

  it('has a page for every game', () => {
    for (const kind of GAME_KINDS) expect(publicPaths()).toContain(gamePath(kind))
  })

  it('counts visits to these pages without storing room codes', () => {
    expect(routeOf('/invitations/potluck')).toBe('/invitations/potluck')
    expect(routeOf('/games/quiz-rush')).toBe('/games/quiz-rush')
    expect(routeOf('/games/tv/ABCD')).toBe('/games/tv/:code')
    expect(routeOf('/play/ABCD')).toBe('/play/:code')
    expect(routeOf('/invitations/made-up')).toBe('/other')
  })
})
