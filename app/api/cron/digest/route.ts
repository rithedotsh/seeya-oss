import type { NextRequest } from 'next/server'
import { sendDailyReport } from '@/lib/admin-reports'
import { cronAuthorized } from '@/lib/cron-auth'
import { insightsEnabled } from '@/lib/insights'

// Once a day: the security and failures email for the last 24 hours, plus a
// one-line push. Vercel Cron sends "Authorization: Bearer $CRON_SECRET". Without it, 404.
// ?sample=instant also sends a sample "new host" and "new party" email, to test delivery.
export async function GET(request: NextRequest) {
  if (!cronAuthorized(request)) return new Response('Not found', { status: 404 })
  if (!insightsEnabled()) return Response.json({ ok: true, skipped: 'insights off' })
  const result = await sendDailyReport(request.nextUrl.searchParams.get('sample') === 'instant')
  return Response.json({ ok: true, ...result })
}
