import { eq } from 'drizzle-orm'
import { TvReveal } from '@/components/baby/tv-reveal'
import { gamePhotos, getOrCreateGame, scoreGuesses } from '@/lib/baby'
import { db } from '@/lib/db'
import { babyGuesses } from '@/lib/db/schema'
import { getOwnedEvent, requireUser } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: "TV reveal · Guess Who's the Baby", robots: { index: false, follow: false } }

// Host-only: it shows every answer, so it sits behind the host's sign-in like the rest of the dashboard.
export default async function TvPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const game = await getOrCreateGame(event.id, user.id, null)
  const [photos, guesses] = await Promise.all([
    gamePhotos(game.id),
    db.select().from(babyGuesses).where(eq(babyGuesses.gameId, game.id)),
  ])
  const { players, correctByPhoto } = scoreGuesses(photos, guesses)
  return (
    <TvReveal
      title={event.title}
      photos={photos.map((p) => ({
        id: p.id,
        name: p.name,
        src: `/api/events/${event.id}/baby/${p.id}`,
        correct: correctByPhoto.get(p.id) ?? 0,
      }))}
      players={players.map((p) => ({ name: p.name, score: p.score }))}
    />
  )
}
