import { and, eq } from 'drizzle-orm'
import type { NextRequest } from 'next/server'
import { canEdit, cleanText, itemPaths, json, openAlbum, removeFiles, toMedia } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { UUID } from '@/lib/form'

async function load(token: string, itemId: string) {
  const open = await openAlbum(token)
  if ('error' in open) return { error: open.error } as const
  if (!UUID.test(itemId)) return { error: json({ error: 'Not found' }, 404) } as const
  const [item] = await db
    .select()
    .from(albumItems)
    .where(and(eq(albumItems.id, itemId), eq(albumItems.albumId, open.album.id)))
    .limit(1)
  if (!item || item.status === 'uploading') return { error: json({ error: 'Not found' }, 404) } as const
  if (!canEdit(item, open.viewer))
    return { error: json({ error: 'Only the person who added this, or the host, can change it.' }, 403) } as const
  return { ...open, item } as const
}

type Ctx = { params: Promise<{ token: string; itemId: string }> }

// Uploaders edit their own captions and names; the host can edit anything and approve waiting uploads.
export async function PATCH(request: NextRequest, ctx: Ctx) {
  const { token, itemId } = await ctx.params
  const found = await load(token, itemId)
  if ('error' in found) return found.error
  const { album, viewer, item } = found
  const body = await request.json().catch(() => ({}))
  const set: Partial<typeof albumItems.$inferInsert> = {}
  if (typeof body.caption === 'string') set.caption = cleanText(body.caption, 300)
  if (typeof body.name === 'string') set.uploaderName = cleanText(body.name, 60)
  if (viewer.isHost && (body.status === 'live' || body.status === 'pending')) set.status = body.status
  if (!Object.keys(set).length) return json({ item: toMedia(album, item, viewer) })
  const [saved] = await db.update(albumItems).set(set).where(eq(albumItems.id, item.id)).returning()
  return json({ item: toMedia(album, saved, viewer) })
}

export async function DELETE(_request: NextRequest, ctx: Ctx) {
  const { token, itemId } = await ctx.params
  const found = await load(token, itemId)
  if ('error' in found) return found.error
  await db.delete(albumItems).where(eq(albumItems.id, found.item.id))
  await removeFiles(itemPaths(found.item))
  return json({ ok: true })
}
