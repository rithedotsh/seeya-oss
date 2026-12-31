import { and, eq } from 'drizzle-orm'
import { after, type NextRequest } from 'next/server'
import { json, openAlbum } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { UUID } from '@/lib/form'
import { sendPushToUser } from '@/lib/push'
import { allow, currentIpKey } from '@/lib/rate-limit'
import { fileReport, HIDE_AFTER_REPORTS, notifyAdmins, REPORT_REASONS, type ReportReason } from '@/lib/reports'

// A guest flags a photo or video. After a few reports from different networks it is hidden
// from guests until the host OKs it again; the host and site admins are told either way.
export async function POST(request: NextRequest, ctx: { params: Promise<{ token: string; itemId: string }> }) {
  const { token, itemId } = await ctx.params
  const open = await openAlbum(token)
  if ('error' in open) return open.error
  const { album, viewer } = open
  if (!UUID.test(itemId)) return json({ error: 'Not found' }, 404)
  const [item] = await db
    .select()
    .from(albumItems)
    .where(and(eq(albumItems.id, itemId), eq(albumItems.albumId, album.id)))
    .limit(1)
  if (!item || item.status !== 'live') return json({ error: 'Not found' }, 404)

  const ipKey = await currentIpKey(request.headers)
  if (!(await allow([`report:${ipKey}`, 20, 3600])))
    return json({ error: 'Too many reports. Try again later.' }, 429)

  const body = await request.json().catch(() => ({}))
  const reason: ReportReason = body.reason in REPORT_REASONS ? body.reason : 'other'
  const n = await fileReport({ kind: 'album_item', eventId: album.eventId, targetId: item.id, reason, ipKey })

  const hide = !item.byHost && (n >= HIDE_AFTER_REPORTS || reason === 'child')
  if (hide && !viewer.isHost) await db.update(albumItems).set({ status: 'pending' }).where(eq(albumItems.id, item.id))

  after(async () => {
    await sendPushToUser(album.userId, {
      title: hide ? 'A photo was hidden after reports' : 'A guest reported a photo',
      body: hide ? 'It is waiting in your album for you to OK or remove.' : 'Take a look in your party album.',
      url: `/events/${album.eventId}/album`,
      tag: `report-${album.id}`,
    })
    await notifyAdmins('Album item reported', `${REPORT_REASONS[reason]} (${n} report${n === 1 ? '' : 's'})`)
  })
  return json({ ok: true, hidden: hide })
}
