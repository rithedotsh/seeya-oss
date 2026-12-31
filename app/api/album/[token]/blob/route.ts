import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { and, eq } from 'drizzle-orm'
import type { NextRequest } from 'next/server'
import { itemPaths, json, maxBytesFor, openAlbum } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { UUID } from '@/lib/form'

// Step 2 (Vercel Blob installs): the browser uploads straight to the private Blob store (big videos don't fit through a
// server function), using a short-lived token we only hand out for the paths reserved in step 1.
export async function POST(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  const open = await openAlbum(token)
  if ('error' in open) return open.error
  const { album, viewer } = open
  if (!album.uploadsOpen && !viewer.isHost) return json({ error: 'The host has closed uploads.' }, 403)
  const body = (await request.json()) as HandleUploadBody
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const id = clientPayload ?? ''
        if (!UUID.test(id)) throw new Error('Bad upload')
        const [item] = await db
          .select()
          .from(albumItems)
          .where(and(eq(albumItems.id, id), eq(albumItems.albumId, album.id), eq(albumItems.status, 'uploading')))
          .limit(1)
        if (!item || item.ownerKey !== viewer.ownerKey || !itemPaths(item).includes(pathname))
          throw new Error('Bad upload')
        const isOrig = pathname === item.origPath
        return {
          allowedContentTypes: isOrig ? [item.contentType] : ['image/jpeg'],
          maximumSizeInBytes: maxBytesFor(item, pathname),
          addRandomSuffix: false,
          allowOverwrite: true,
          // Long enough for a big video on slow signal. A file swapped in later with this token
          // no longer matches the ETag saved at finish, so it is never served.
          validUntil: Date.now() + 2 * 60 * 60 * 1000,
        }
      },
    })
    return json(result)
  } catch (error) {
    console.error('Album upload token refused:', error)
    return json({ error: 'Upload not allowed.' }, 400)
  }
}
