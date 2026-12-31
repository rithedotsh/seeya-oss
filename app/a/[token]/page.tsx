import type { Metadata } from 'next'
import { eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { Camera } from 'lucide-react'
import { AlbumApp } from '@/components/album/album-app'
import { AlbumLock } from '@/components/album/album-lock'
import { findAlbum, toMedia, viewerOf, visibleItems } from '@/lib/album'
import { db } from '@/lib/db'
import { events } from '@/lib/db/schema'
import { accentOf } from '@/lib/event-utils'
import { guestOffer } from '@/lib/guest-offer'
import { getSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

// Private: kept out of search engines, and the link isn't leaked to other sites via Referer.
export const metadata: Metadata = {
  title: 'Party album 📸',
  description: 'Photos and videos from the party.',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
  openGraph: null,
}

export default async function AlbumPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const album = await findAlbum(token)
  if (!album) notFound()
  const [event] = await db
    .select({ title: events.title, accent: events.accent, status: events.status, hostName: events.hostName })
    .from(events)
    .where(eq(events.id, album.eventId))
    .limit(1)
  if (!event || event.status === 'archived') notFound()

  const viewer = await viewerOf(album)
  const style = { '--event': accentOf(event.accent).color } as React.CSSProperties

  if (!album.enabled && !viewer.isHost)
    return (
      <div style={style} className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
        <div className="flex flex-col items-center gap-3 rounded-3xl bg-card p-8 text-center sticker">
          <Camera className="size-10" aria-hidden="true" />
          <h1 className="font-display text-2xl font-extrabold">This album isn&apos;t open right now</h1>
          <p className="text-sm text-muted-foreground">Check with the host for the latest link.</p>
        </div>
      </div>
    )

  if (!viewer.canView)
    return (
      <div style={style}>
        <AlbumLock token={token} title={event.title} />
      </div>
    )

  const items = await visibleItems(album, viewer)
  const offer = viewer.isHost ? null : await guestOffer(album.eventId, 'album')
  const session = viewer.isHost ? await getSession() : null
  return (
    <div style={style}>
      <AlbumApp
        token={token}
        title={event.title}
        initial={items.map((i) => toMedia(album, i, viewer))}
        uploadsOpen={album.uploadsOpen}
        approval={album.approval}
        isHost={viewer.isHost}
        hostName={event.hostName || session?.user.name || 'Host'}
        offer={offer}
        manageHref={viewer.isHost ? `/events/${album.eventId}/album` : null}
      />
    </div>
  )
}
