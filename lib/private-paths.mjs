// Pages that belong to one party, one guest or one host. Every answer from them, pages, photos and
// downloads alike, tells search engines to stay out (next.config.mjs), and AI crawlers are asked not
// to open them at all (app/robots.ts). Search engines are deliberately not blocked in robots.txt: a
// crawler that can't open a page never sees the noindex rule, and link previews in chats would break.
// tests/search.test.ts fails if a new page is neither listed here nor in lib/public-pages.ts.
export const PRIVATE_PATHS = [
  '/.well-known', '/a', '/admin', '/api', '/b', '/demo', '/events', '/forgot-password', '/g', '/games/tv', '/i', '/mcp', '/play/:code', '/r', '/replies',
  '/reset-password', '/tv', '/u',
]
