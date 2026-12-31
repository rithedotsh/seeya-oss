'use server'

import { and, eq, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { cleanPin, ensureAlbumTables, itemPaths, newAlbumToken, removeFiles } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems, albums, albumSlideshows } from '@/lib/db/schema'
import { makeToken, str, UUID } from '@/lib/form'
import { getOwnedEvent, getUserId } from '@/lib/session'

async function ownedAlbum(eventId: string) {
  const userId = await getUserId()
  await getOwnedEvent(eventId, userId)
  await ensureAlbumTables()
  const [album] = await db
    .select()
    .from(albums)
    .where(and(eq(albums.eventId, eventId), eq(albums.userId, userId)))
    .limit(1)
  if (!album) throw new Error('No album for this party yet')
  return album
}

function refresh(eventId: string) {
  revalidatePath(`/events/${eventId}/album`)
}

export async function setAlbumFlag(eventId: string, flag: 'enabled' | 'uploadsOpen' | 'approval', value: boolean) {
  const album = await ownedAlbum(eventId)
  await db.update(albums).set({ [flag]: value }).where(eq(albums.id, album.id))
  refresh(eventId)
}

export type PinState = { ok: boolean; message: string } | null

export async function savePin(eventId: string, _prev: PinState, formData: FormData): Promise<PinState> {
  const album = await ownedAlbum(eventId)
  const pin = cleanPin(str(formData, 'pin', 60))
  if (pin.length < 4) return { ok: false, message: 'Use at least 4 characters.' }
  if (pin.toLowerCase() === album.pin.toLowerCase()) return { ok: true, message: 'That is already the password.' }
  // A new password signs everyone out, so people who only had the old one lose access.
  await db.update(albums).set({ pin, accessKey: makeToken(18) }).where(eq(albums.id, album.id))
  refresh(eventId)
  return { ok: true, message: 'Saved. Guests need the new password to get back in.' }
}

/** A brand-new link. The old link stops working and everyone has to sign back in. */
export async function resetAlbumLink(eventId: string) {
  const album = await ownedAlbum(eventId)
  await db.update(albums).set({ token: newAlbumToken(), accessKey: makeToken(18) }).where(eq(albums.id, album.id))
  refresh(eventId)
}

export async function approveItems(eventId: string, ids: string[] | 'all') {
  const album = await ownedAlbum(eventId)
  const where =
    ids === 'all'
      ? and(eq(albumItems.albumId, album.id), eq(albumItems.status, 'pending'))
      : and(eq(albumItems.albumId, album.id), eq(albumItems.status, 'pending'), inArray(albumItems.id, ids.filter((i) => UUID.test(i))))
  if (ids !== 'all' && !ids.some((i) => UUID.test(i))) return
  await db.update(albumItems).set({ status: 'live' }).where(where)
  refresh(eventId)
}

export async function deleteAlbumItem(eventId: string, itemId: string) {
  if (!UUID.test(itemId)) return
  const album = await ownedAlbum(eventId)
  const [item] = await db
    .delete(albumItems)
    .where(and(eq(albumItems.id, itemId), eq(albumItems.albumId, album.id)))
    .returning()
  if (item) await removeFiles(itemPaths(item))
  refresh(eventId)
}

/** Saves which photos play in the TV slideshow, in order. Only photos already in this album are kept. */
export async function saveSlideshow(eventId: string, ids: string[]) {
  const album = await ownedAlbum(eventId)
  const wanted = [...new Set((Array.isArray(ids) ? ids : []).filter((i) => typeof i === 'string' && UUID.test(i)))].slice(0, 1000)
  const found = wanted.length
    ? await db
        .select({ id: albumItems.id })
        .from(albumItems)
        .where(and(eq(albumItems.albumId, album.id), eq(albumItems.kind, 'photo'), inArray(albumItems.id, wanted)))
    : []
  const ok = new Set(found.map((r) => r.id))
  const itemIds = wanted.filter((i) => ok.has(i))
  await db
    .insert(albumSlideshows)
    .values({ albumId: album.id, itemIds })
    .onConflictDoUpdate({ target: albumSlideshows.albumId, set: { itemIds, updatedAt: new Date() } })
}
