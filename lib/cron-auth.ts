import { timingSafeEqual } from 'node:crypto'

/** True when the request carries "Authorization: Bearer $CRON_SECRET" (what Vercel Cron sends). */
export function cronAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const given = request.headers.get('authorization') ?? ''
  const expected = `Bearer ${secret}`
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected))
}
