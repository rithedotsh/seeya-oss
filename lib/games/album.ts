import { and, eq, inArray, ne } from 'drizzle-orm'
import { canEdit, ensureAlbumTables, viewerOf } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems, albums, events } from '@/lib/db/schema'
import { features } from '@/lib/features'
import { UUID } from '@/lib/form'
import { readState, type BingoPhoto, type View } from './engine'
import type { RoomRow } from './rooms'

// Photo Bingo saves its photos to the party album when the room was opened from a party that has one.
// Nothing here opens the album: phones still type its password, and uploads go through the album's own
// routes with every check they already have. Without an album, photos never leave the guest's phone.

export type RoomAlbum = { token: string; unlocked: boolean }

async function albumOf(room: RoomRow) {
  if (!room.eventId || !features.album) return null
  await ensureAlbumTables()
  const [row] = await db
    .select({ album: albums })
    .from(albums)
    .innerJoin(events, eq(events.id, albums.eventId))
    .where(and(eq(albums.eventId, room.eventId), eq(albums.userId, room.hostId), ne(events.status, 'archived')))
    .limit(1)
  return row?.album ?? null
}

/** The album this screen can use for Photo Bingo, or null when there isn't one taking photos. */
export async function albumForGame(room: RoomRow): Promise<RoomAlbum | null> {
  if (readState(room.state).kind !== 'bingo') return null
  const album = await albumOf(room)
  if (!album || !album.enabled || !album.uploadsOpen) return null
  return { token: album.token, unlocked: (await viewerOf(album)).canView }
}

/** The photo's id if it's in this party's album and this phone put it there, otherwise null. */
export async function ownPhoto(room: RoomRow, id: unknown) {
  if (typeof id !== 'string' || !UUID.test(id)) return null
  const album = await albumOf(room)
  if (!album) return null
  const viewer = await viewerOf(album)
  if (!viewer.canView) return null
  const [item] = await db
    .select()
    .from(albumItems)
    .where(and(eq(albumItems.id, id), eq(albumItems.albumId, album.id), eq(albumItems.kind, 'photo'), ne(albumItems.status, 'uploading')))
    .limit(1)
  return item && canEdit(item, viewer) ? item.id : null
}

/** Leaves only photos everyone may see, so one waiting for the host's OK never lands on the TV. */
export async function onlyLivePhotos(room: RoomRow, view: View): Promise<View> {
  const photos = view.card.photos as BingoPhoto[] | undefined
  if (!photos?.length) return view
  const album = await albumOf(room)
  const live = album
    ? await db
        .select({ id: albumItems.id })
        .from(albumItems)
        .where(and(eq(albumItems.albumId, album.id), eq(albumItems.status, 'live'), inArray(albumItems.id, photos.map((p) => p.item))))
        .orderBy(albumItems.createdAt)
    : []
  const at = new Map(live.map((r, i) => [r.id, i]))
  // Newest first, so the TV can show the latest ones.
  const shown = photos.filter((p) => at.has(p.item)).sort((a, b) => at.get(b.item)! - at.get(a.item)!)
  return { ...view, card: { ...view.card, photos: shown } }
}
