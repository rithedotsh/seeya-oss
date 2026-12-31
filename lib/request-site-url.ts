import { connection } from 'next/server'
import { getOrigin } from '@/lib/session'
import { siteUrl } from '@/lib/site-url'

/**
 * This install's own address, for the sitemap and robots.txt. Self-hosted copies read SITE_URL
 * when the page is asked for, and without one use the address the visitor came in on.
 */
export async function requestSiteUrl() {
  if (!process.env.VERCEL) await connection()
  return siteUrl() ?? (await getOrigin())
}
