import { featurePaths, features } from '@/lib/features'
import { GAME_PAGES } from '@/lib/game-pages'
import { OCCASIONS } from '@/lib/occasions'
import { ART_THEMES } from '@/lib/themes'
import { TOOLS } from '@/lib/tools'

/**
 * Every page strangers should be able to find in a search engine. This is the sitemap, and nothing
 * that belongs to a party, guest or host may be added to it. Those live in
 * lib/private-paths.mjs. Pages of a feature that is switched off are left out.
 */
export function publicPaths(): string[] {
  return [
    '/',
    '/invitations',
    ...OCCASIONS.map((o) => `/invitations/${o.slug}`),
    '/themes',
    ...ART_THEMES.map((t) => `/themes/${t.id}`),
    '/games',
    ...GAME_PAGES.map((g) => `/games/${g.slug}`),
    '/tools',
    ...TOOLS.map((t) => `/tools/${t.slug}`),
    '/assistants',
    '/play',
    '/sign-up',
    '/support',
    '/privacy',
    '/terms',
  ].filter((path) => !featurePaths.some((f) => !features[f.feature] && f.pattern.test(path)))
}
