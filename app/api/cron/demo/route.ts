import { cronAuthorized } from '@/lib/cron-auth'
import { resetDemo } from '@/lib/demo-seed'

// Once a day (see vercel.json): wipe visitors' replies and comments on the demo party and put
// the sample data back. Vercel Cron sends "Authorization: Bearer $CRON_SECRET". Without it, 404.
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return new Response('Not found', { status: 404 })
  await resetDemo()
  return Response.json({ ok: true })
}
