import { eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  albumItems,
  albums,
  albumSlideshows,
  babyGames,
  babyGuesses,
  babyPhotos,
  gifts,
  type EventRow,
} from '@/lib/db/schema'
import { ensureAlbumTables, itemPaths } from '@/lib/album'
import { ensureBabyTables } from '@/lib/baby'
import { removeStoredFiles } from '@/lib/storage'

const BATCH = 500

async function removeAll(paths: (string | null | undefined)[]) {
  for (let i = 0; i < paths.length; i += BATCH) await removeStoredFiles(paths.slice(i, i + BATCH))
}

/**
 * Removes everything stored for a party besides its own row: album files and rows,
 * the baby photo game, gift list and invite cover photos. Called when a host deletes
 * a party, so no upload link or file keeps working afterwards.
 */
export async function deleteEventMedia(event: Pick<EventRow, 'id' | 'photos'>) {
  await Promise.all([ensureAlbumTables(), ensureBabyTables()])

  const [album] = await db.select({ id: albums.id }).from(albums).where(eq(albums.eventId, event.id)).limit(1)
  if (album) {
    const items = await db
      .select({ origPath: albumItems.origPath, viewPath: albumItems.viewPath, thumbPath: albumItems.thumbPath })
      .from(albumItems)
      .where(eq(albumItems.albumId, album.id))
    await removeAll(items.flatMap(itemPaths))
    await db.delete(albumItems).where(eq(albumItems.albumId, album.id))
    await db.delete(albumSlideshows).where(eq(albumSlideshows.albumId, album.id))
    await db.delete(albums).where(eq(albums.id, album.id))
  }

  const [game] = await db.select({ id: babyGames.id }).from(babyGames).where(eq(babyGames.eventId, event.id)).limit(1)
  if (game) {
    const photos = await db.select({ pathname: babyPhotos.pathname }).from(babyPhotos).where(eq(babyPhotos.gameId, game.id))
    await removeAll(photos.map((p) => p.pathname))
    await db.delete(babyPhotos).where(eq(babyPhotos.gameId, game.id))
    await db.delete(babyGuesses).where(eq(babyGuesses.gameId, game.id))
    await db.delete(babyGames).where(inArray(babyGames.id, [game.id]))
  }

  await db.delete(gifts).where(eq(gifts.eventId, event.id))
  await removeAll((event.photos ?? []).map((p) => p.pathname))
}
