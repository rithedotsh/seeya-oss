import { and, asc, eq, ne } from 'drizzle-orm'
import { TvSlideshow } from '@/components/album/tv-slideshow'
import { getOrCreateAlbum, slideshowIds } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { getOwnedEvent, requireUser } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'TV slideshow', robots: { index: false, follow: false } }

// Host-only photo slideshow for the TV. Plays the photos the host picked in the Album tab, in that order,
// or every photo in the album when nothing is picked yet.
export default async function TvSlideshowPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const album = await getOrCreateAlbum(event.id, user.id)
  const [items, picked] = await Promise.all([
    db
      .select()
      .from(albumItems)
      .where(and(eq(albumItems.albumId, album.id), eq(albumItems.kind, 'photo'), ne(albumItems.status, 'uploading')))
      .orderBy(asc(albumItems.createdAt)),
    slideshowIds(album.id),
  ])
  const byId = new Map(items.map((i) => [i.id, i]))
  const fromPicks = picked.flatMap((pid) => byId.get(pid) ?? [])
  const chosen = fromPicks.length ? fromPicks : items
  return (
    <TvSlideshow
      emptyHref={`/events/${event.id}/album`}
      photos={chosen.map((p) => ({
        id: p.id,
        src: `/api/album/${album.token}/m/${p.id}/${p.viewPath ? 'view' : 'orig'}`,
      }))}
    />
  )
}
