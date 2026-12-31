import type { MetadataRoute } from 'next'
import { PRIVATE_PATHS } from '@/lib/private-paths.mjs'
import { requestSiteUrl } from '@/lib/request-site-url'

// Crawlers for AI answers and AI training. They're welcome on the public pages, so assistants can
// read about Seeya, and asked never to open anything that belongs to a party.
const AI_CRAWLERS = [
  'OAI-SearchBot', 'GPTBot', 'Claude-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended',
  'Meta-ExternalAgent', 'Amazonbot', 'CCBot', 'Bytespider',
]

// Nothing is blocked for search engines on purpose. Invites, albums and game rooms stay out of search
// through the noindex header in next.config.mjs, which crawlers can only obey if they may open the page.
export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: [
      { userAgent: '*', allow: '/' },
      // The slash on the end matters: "/i" alone would also cover /invitations.
      { userAgent: AI_CRAWLERS, allow: '/', disallow: PRIVATE_PATHS.map((p) => `${p.replace(/:.*$/, '').replace(/\/$/, '')}/`) },
    ],
    sitemap: `${await requestSiteUrl()}/sitemap.xml`,
  }
}
