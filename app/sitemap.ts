import type { MetadataRoute } from 'next'
import { publicPaths } from '@/lib/public-pages'
import { requestSiteUrl } from '@/lib/request-site-url'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await requestSiteUrl()
  return publicPaths().map((path) => ({ url: `${base}${path === '/' ? '' : path}` }))
}
