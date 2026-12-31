import { cronAuthorized } from '@/lib/cron-auth'
import { sendAlbumEmails, sendReminders } from '@/lib/guest-email'

// Once a day (see vercel.json): day-before reminders and "the album is up" emails to guests who
// left their email. Vercel Cron sends "Authorization: Bearer $CRON_SECRET". Without it, 404.
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return new Response('Not found', { status: 404 })
  const reminders = await sendReminders()
  const albums = await sendAlbumEmails()
  return Response.json({ ok: true, reminders, albums })
}
