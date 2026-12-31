import type { NextRequest } from 'next/server'
import { json, openAlbum, toMedia, visibleItems } from '@/lib/album'

// The album page polls this so new photos show up without a refresh.
export async function GET(_request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  const open = await openAlbum(token)
  if ('error' in open) return open.error
  const { album, viewer } = open
  const items = await visibleItems(album, viewer)
  return json({
    items: items.map((i) => toMedia(album, i, viewer)),
    uploadsOpen: album.uploadsOpen,
    approval: album.approval,
  })
}
