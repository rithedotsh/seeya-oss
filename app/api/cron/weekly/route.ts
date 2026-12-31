import type { NextRequest } from 'next/server'
import { sendWeeklyReport } from '@/lib/admin-reports'
import { cronAuthorized } from '@/lib/cron-auth'
import { insightsEnabled } from '@/lib/insights'

// Once a week: visits and usage for the last 7 days, compared with the
// 7 days before. Vercel Cron sends "Authorization: Bearer $CRON_SECRET". Without it, 404.
export async function GET(request: NextRequest) {
  if (!cronAuthorized(request)) return new Response('Not found', { status: 404 })
  if (!insightsEnabled()) return Response.json({ ok: true, skipped: 'insights off' })
  return Response.json({ ok: true, ...(await sendWeeklyReport()) })
}
