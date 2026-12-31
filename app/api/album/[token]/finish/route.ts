import { and, eq } from 'drizzle-orm'
import { after, type NextRequest } from 'next/server'
import { onUpload } from '@/lib/watch'
import { itemPaths, json, maxBytesFor, openAlbum, removeFiles, storedSize, toMedia } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { UUID } from '@/lib/form'

const clamp = (v: unknown, lo: number, hi: number, fallback: number) => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.min(Math.max(Math.round(n), lo), hi) : fallback
}

// Step 3: the files are up. Check they really arrived, then show the item in the album.
export async function POST(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  const open = await openAlbum(token)
  if ('error' in open) return open.error
  const { album, viewer } = open
  const body = await request.json().catch(() => ({}))
  const id = typeof body.id === 'string' ? body.id : ''
  if (!UUID.test(id)) return json({ error: 'Bad upload' }, 400)
  const [item] = await db
    .select()
    .from(albumItems)
    .where(and(eq(albumItems.id, id), eq(albumItems.albumId, album.id), eq(albumItems.status, 'uploading')))
    .limit(1)
  if (!item || item.ownerKey !== viewer.ownerKey) return json({ error: 'Bad upload' }, 400)

  const [orig, view, thumb] = await Promise.all(
    [item.origPath, item.viewPath, item.thumbPath].map((p) => (p ? storedSize(p) : Promise.resolve(null))),
  )
  if (orig === null) return json({ error: 'The upload did not finish. Try again.' }, 400)
  // Signed S3 uploads can't cap the size up front, so a file that is too big is caught here.
  if (orig > maxBytesFor(item, item.origPath)) {
    await removeFiles(itemPaths(item))
    await db.delete(albumItems).where(eq(albumItems.id, item.id))
    return json({ error: 'That file is too big.' }, 400)
  }

  const duration = Number(body.duration)
  const [saved] = await db
    .update(albumItems)
    .set({
      status: album.approval && !viewer.isHost ? 'pending' : 'live',
      bytes: orig,
      // A preview that didn't make it is dropped; the album falls back to the original.
      viewPath: view === null ? null : item.viewPath,
      thumbPath: thumb === null ? null : item.thumbPath,
      w: clamp(body.w, 1, 20000, 1200),
      h: clamp(body.h, 1, 20000, 1200),
      duration: Number.isFinite(duration) && duration > 0 ? Math.min(duration, 24 * 3600) : null,
      createdAt: new Date(),
    })
    .where(eq(albumItems.id, item.id))
    .returning()
  if (view === null && item.viewPath) await removeFiles([item.viewPath])
  after(() => onUpload('album_upload', album.eventId, { headers: request.headers, bytes: orig, props: { kind: item.kind, host: viewer.isHost } }))
  return json({ item: toMedia(album, saved, viewer) })
}
