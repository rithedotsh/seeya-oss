import { and, eq } from 'drizzle-orm'
import { type NextRequest, NextResponse } from 'next/server'
import { downloadName, openAlbum, sendFile } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { UUID } from '@/lib/form'

// Every photo and video goes through here, so the password and the on/off switch guard each file.
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ token: string; itemId: string; variant: string }> },
) {
  const { token, itemId, variant } = await ctx.params
  if (!UUID.test(itemId) || !['orig', 'view', 'thumb'].includes(variant))
    return new NextResponse('Not found', { status: 404 })
  const open = await openAlbum(token)
  if ('error' in open) return new NextResponse('Not found', { status: 404 })
  const { album, viewer } = open
  const [item] = await db
    .select()
    .from(albumItems)
    .where(and(eq(albumItems.id, itemId), eq(albumItems.albumId, album.id)))
    .limit(1)
  const visible =
    item && (item.status === 'live' || (item.status === 'pending' && (viewer.isHost || item.ownerKey === viewer.ownerKey)))
  if (!visible) return new NextResponse('Not found', { status: 404 })
  const pathname = variant === 'thumb' ? item.thumbPath : variant === 'view' ? item.viewPath : item.origPath
  if (!pathname) return new NextResponse('Not found', { status: 404 })
  const download =
    variant === 'orig' && request.nextUrl.searchParams.has('dl') ? downloadName(item, 'party-photo') : undefined
  return sendFile(pathname, request, {
    download,
    type: variant === 'orig' ? item.contentType : 'image/jpeg',
    etag: item.etags?.[pathname] ?? null,
  })
}
