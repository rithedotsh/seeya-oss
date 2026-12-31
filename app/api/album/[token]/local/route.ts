import { and, eq } from 'drizzle-orm'
import type { NextRequest } from 'next/server'
import { itemPaths, json, maxBytesFor, openAlbum, uploadMode } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { UUID } from '@/lib/form'
import { writeLocalStream } from '@/lib/storage'

// Uploads for installs that keep files on this server's disk. The body is streamed to disk,
// never held in memory, so big videos work on a small server.
export async function PUT(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  if (uploadMode() !== 'local') return json({ error: 'Not found' }, 404)
  const { token } = await ctx.params
  const open = await openAlbum(token)
  if ('error' in open) return open.error
  const { album, viewer } = open
  const id = request.nextUrl.searchParams.get('id') ?? ''
  const pathname = request.nextUrl.searchParams.get('path') ?? ''
  if (!UUID.test(id)) return json({ error: 'Bad upload' }, 400)
  const [item] = await db
    .select()
    .from(albumItems)
    .where(and(eq(albumItems.id, id), eq(albumItems.albumId, album.id), eq(albumItems.status, 'uploading')))
    .limit(1)
  if (!item || item.ownerKey !== viewer.ownerKey || !itemPaths(item).includes(pathname))
    return json({ error: 'Bad upload' }, 400)
  const max = maxBytesFor(item, pathname)
  if (Number(request.headers.get('content-length') ?? 0) > max) return json({ error: 'Too big' }, 413)
  if (!request.body) return json({ error: 'Bad upload' }, 400)
  const saved = await writeLocalStream(pathname, request.body, pathname === item.origPath ? item.contentType : 'image/jpeg', max)
  if (!saved.ok) return json({ error: 'Too big' }, 413)
  return json({ ok: true })
}
