import { and, eq } from 'drizzle-orm'
import type { NextRequest } from 'next/server'
import { itemPaths, json, localStorageMode, maxBytesFor, openAlbum, writeLocal } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { UUID } from '@/lib/form'

// Local development only: stands in for the Blob store when there is no Blob token.
export async function PUT(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  if (!localStorageMode()) return json({ error: 'Not found' }, 404)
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
  const body = await request.arrayBuffer()
  if (body.byteLength > maxBytesFor(item, pathname)) return json({ error: 'Too big' }, 400)
  await writeLocal(pathname, body, pathname === item.origPath ? item.contentType : 'image/jpeg')
  return json({ ok: true })
}
