import type { Metadata } from 'next'
import { and, eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { PartyPopper } from 'lucide-react'
import { GameShell } from '@/components/baby/game-shell'
import { HostOffer } from '@/components/host-offer'
import { BabyPlayForm } from '@/components/baby/play-form'
import { babyCookieName, findGame, gamePhotos, nameChoices } from '@/lib/baby'
import { db } from '@/lib/db'
import { babyGuesses, events } from '@/lib/db/schema'
import { accentOf } from '@/lib/event-utils'
import { UUID } from '@/lib/form'
import { guestOffer } from '@/lib/guest-offer'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Guess Who's the Baby?",
  description: 'Match each baby photo to the guest. Most right answers wins!',
  robots: { index: false, follow: false },
}

export default async function BabyPlayPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const game = await findGame('play', token)
  if (!game) notFound()
  const [event] = await db
    .select({ title: events.title, accent: events.accent, status: events.status })
    .from(events)
    .where(eq(events.id, game.eventId))
    .limit(1)
  if (!event || event.status === 'archived') notFound()
  const accent = accentOf(event.accent).color

  const played = (await cookies()).get(babyCookieName(game.id))?.value
  const [mine] =
    played && UUID.test(played)
      ? await db
          .select({ name: babyGuesses.name })
          .from(babyGuesses)
          .where(and(eq(babyGuesses.id, played), eq(babyGuesses.gameId, game.id)))
          .limit(1)
      : []

  if (mine) {
    const offer = await guestOffer(game.eventId, 'game')
    return (
      <GameShell title={event.title} accent={accent} subtitle="Match each baby photo to the right guest.">
        <div className="flex flex-col items-center gap-3 text-center">
          <PartyPopper className="size-10" aria-hidden="true" />
          <h2 className="font-display text-2xl font-extrabold">You&apos;re in, {mine.name.split(' ')[0]}!</h2>
          <p className="text-sm text-muted-foreground">Your guesses are locked. Watch the big reveal to see how you did.</p>
          {offer && <HostOffer href={offer} at="game" className="mt-3" />}
        </div>
      </GameShell>
    )
  }

  if (!game.guessingOpen)
    return (
      <GameShell title={event.title} accent={accent} subtitle="Match each baby photo to the right guest.">
        <p className="text-center font-medium">Guessing isn&apos;t open right now. Check back when the host starts the game!</p>
      </GameShell>
    )

  // Only ids, sizes and a token-gated URL go to the browser. Names stay on the server.
  const photos = await gamePhotos(game.id)
  const names = nameChoices(game, photos)
  return (
    <GameShell
      title={event.title}
      accent={accent}
      subtitle={`${photos.length} baby photos. Pick who you think each one is. Most right answers wins!`}
    >
      <BabyPlayForm
        token={token}
        names={names}
        photos={photos.map((p) => ({ id: p.id, w: p.w, h: p.h, src: `/api/baby/${token}/photo/${p.id}` }))}
      />
    </GameShell>
  )
}
