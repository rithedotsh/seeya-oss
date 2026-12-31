import { and, count, eq, lt } from 'drizzle-orm'
import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import {
  cleanText,
  deviceCookie,
  hashKey,
  json,
  localStorageMode,
  MAX_ALBUM_ITEMS,
  MAX_PHOTO_BYTES,
  MAX_VIDEO_BYTES,
  itemPaths,
  mediaType,
  openAlbum,
  removeFiles,
  safeFileName,
} from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { makeToken, rsvpCookieOptions } from '@/lib/form'
import { getOrigin } from '@/lib/session'

// Step 1 of an upload: reserve a spot and get the file names to upload to.
export async function POST(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  const open = await openAlbum(token)
  if ('error' in open) return open.error
  const { album, viewer } = open
  if (!album.uploadsOpen && !viewer.isHost) return json({ error: 'The host has closed uploads.' }, 403)

  const body = await request.json().catch(() => ({}))
  const fileName = safeFileName(cleanText(body.fileName, 200), 'file')
  const type = mediaType(cleanText(body.contentType, 100), fileName)
  if (!type) return json({ error: `${fileName} isn't a photo or video we can take.` }, 400)
  const bytes = Number(body.bytes) || 0
  if (bytes > (type.kind === 'video' ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES))
    return json({ error: `${fileName} is too big.` }, 400)

  const [{ n }] = await db.select({ n: count() }).from(albumItems).where(eq(albumItems.albumId, album.id))
  if (n >= MAX_ALBUM_ITEMS) return json({ error: 'The album is full.' }, 400)

  let ownerKey = viewer.ownerKey
  if (!ownerKey) {
    // Unlocked on an older visit without a device cookie: give them one now.
    const jar = await cookies()
    const device = makeToken(18)
    jar.set(deviceCookie, device, rsvpCookieOptions(await getOrigin()))
    ownerKey = hashKey(device)
  }

  // Tidy up this phone's uploads that never finished (closed tab, lost signal).
  const stale = await db
    .delete(albumItems)
    .where(
      and(
        eq(albumItems.albumId, album.id),
        eq(albumItems.ownerKey, ownerKey),
        eq(albumItems.status, 'uploading'),
        lt(albumItems.createdAt, new Date(Date.now() - 6 * 60 * 60 * 1000)),
      ),
    )
    .returning()
  if (stale.length) await removeFiles(stale.flatMap(itemPaths))

  const dir = `album/${album.id}/${makeToken(12)}`
  const [item] = await db
    .insert(albumItems)
    .values({
      albumId: album.id,
      kind: type.kind,
      ownerKey,
      byHost: viewer.isHost,
      uploaderName: cleanText(body.name, 60),
      fileName,
      contentType: type.contentType,
      bytes,
      origPath: `${dir}/original.${type.ext}`,
      viewPath: type.kind === 'photo' && body.view ? `${dir}/view.jpg` : null,
      thumbPath: body.thumb ? `${dir}/thumb.jpg` : null,
    })
    .returning()

  return json({
    id: item.id,
    mode: localStorageMode() ? 'local' : 'blob',
    orig: item.origPath,
    view: item.viewPath,
    thumb: item.thumbPath,
    contentType: item.contentType,
  })
}
