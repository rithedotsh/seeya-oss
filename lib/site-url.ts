/**
 * The public address of this Seeya install, with no trailing slash.
 *
 * Read at request time, so one prebuilt Docker image works for any domain: set SITE_URL
 * when you start the container, not when you build it. On Vercel it falls back to the
 * deployment's own address.
 */
export function siteUrl(): string | undefined {
  const raw =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : undefined)
  return raw ? raw.replace(/\/+$/, '') : undefined
}
