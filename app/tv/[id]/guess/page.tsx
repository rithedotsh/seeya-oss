import QRCode from 'qrcode'
import { TvGuess } from '@/components/baby/tv-guess'
import { gamePhotos, getOrCreateGame } from '@/lib/baby'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: "TV guessing · Guess who's the baby", robots: { index: false, follow: false } }

// Host-only slideshow shown while guests answer. Names never reach this page.
export default async function TvGuessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const game = await getOrCreateGame(event.id, user.id, null)
  const [photos, origin] = await Promise.all([gamePhotos(game.id), getOrigin()])
  const link = `${origin}/g/${game.playToken}`
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 360 })
  return (
    <TvGuess
      title={event.title}
      qr={qr}
      playLink={link.replace(/^https?:\/\//, '')}
      photos={photos.map((p) => ({ id: p.id, src: `/api/events/${event.id}/baby/${p.id}` }))}
    />
  )
}
