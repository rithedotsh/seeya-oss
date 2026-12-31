import { and, eq } from 'drizzle-orm'
import { after, type NextRequest } from 'next/server'
import { onUpload } from '@/lib/watch'
import { fileStart, itemPaths, json, looksLikeMedia, maxBytesFor, openAlbum, removeFiles, storedInfo, toMedia } from '@/lib/album'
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
  if (!album.uploadsOpen && !viewer.isHost) return json({ error: 'The host has closed uploads.' }, 403)
  const body = await request.json().catch(() => ({}))
  const id = typeof body.id === 'string' ? body.id : ''
  if (!UUID.test(id)) return json({ error: 'Bad upload' }, 400)
  const [item] = await db
    .select()
    .from(albumItems)
    .where(and(eq(albumItems.id, id), eq(albumItems.albumId, album.id), eq(albumItems.status, 'uploading')))
    .limit(1)
  if (!item || item.ownerKey !== viewer.ownerKey) return json({ error: 'Bad upload' }, 400)

  const [origInfo, viewInfo0, thumbInfo0] = await Promise.all(
    [item.origPath, item.viewPath, item.thumbPath].map((p) => (p ? storedInfo(p) : Promise.resolve(null))),
  )
  if (origInfo === null) return json({ error: 'The upload did not finish. Try again.' }, 400)
  // Signed S3 uploads can't cap the size up front, so a file that is too big is caught here.
  if (origInfo.size > maxBytesFor(item, item.origPath)) {
    await removeFiles(itemPaths(item))
    await db.delete(albumItems).where(eq(albumItems.id, item.id))
    return json({ error: 'That file is too big.' }, 400)
  }

  // Check the bytes really are a photo or video, so the album can't be used to host other files.
  const [origHead, viewHead, thumbHead] = await Promise.all(
    [item.origPath, viewInfo0 && item.viewPath, thumbInfo0 && item.thumbPath].map((p) => (p ? fileStart(p) : Promise.resolve(null))),
  )
  if (!origHead || !looksLikeMedia(origHead, item.kind === 'video' ? 'video' : 'photo')) {
    await removeFiles(itemPaths(item))
    await db.delete(albumItems).where(eq(albumItems.id, item.id))
    return json({ error: `${item.fileName || 'That file'} isn't a photo or video we can take.` }, 400)
  }
  const viewInfo = viewInfo0 && viewHead && looksLikeMedia(viewHead, 'jpeg') ? viewInfo0 : null
  const thumbInfo = thumbInfo0 && thumbHead && looksLikeMedia(thumbHead, 'jpeg') ? thumbInfo0 : null
  const orig = origInfo.size
  const view = viewInfo?.size ?? null
  const thumb = thumbInfo?.size ?? null
  const etags: Record<string, string> = {}
  if (origInfo.etag) etags[item.origPath] = origInfo.etag
  if (viewInfo?.etag && item.viewPath) etags[item.viewPath] = viewInfo.etag
  if (thumbInfo?.etag && item.thumbPath) etags[item.thumbPath] = thumbInfo.etag

  const duration = Number(body.duration)
  const [saved] = await db
    .update(albumItems)
    .set({
      status: album.approval && !viewer.isHost ? 'pending' : 'live',
      bytes: orig,
      etags: Object.keys(etags).length ? etags : null,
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
  await removeFiles([view === null ? item.viewPath : null, thumb === null ? item.thumbPath : null])
  after(() => onUpload('album_upload', album.eventId, { headers: request.headers, bytes: orig, props: { kind: item.kind, host: viewer.isHost } }))
  return json({ item: toMedia(album, saved, viewer) })
}
