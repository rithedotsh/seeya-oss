import type { Metadata } from 'next'
import { eq } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { BabyUploadForm } from '@/components/baby/upload-form'
import { GameShell } from '@/components/baby/game-shell'
import { findGame, guestMessage } from '@/lib/baby'
import { db } from '@/lib/db'
import { events } from '@/lib/db/schema'
import { accentOf } from '@/lib/event-utils'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: "Guess who's the baby? 👶",
  description: 'Send the host a baby photo of yourself for the party game.',
  robots: { index: false, follow: false },
}

export default async function BabyUploadPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const game = await findGame('upload', token)
  if (!game) notFound()
  const [event] = await db
    .select({ title: events.title, accent: events.accent, status: events.status })
    .from(events)
    .where(eq(events.id, game.eventId))
    .limit(1)
  if (!event || event.status === 'archived') notFound()

  return (
    <GameShell
      title={event.title}
      accent={accentOf(event.accent).color}
      subtitle={guestMessage(game, event.title)}
    >
      {game.uploadsOpen ? (
        <BabyUploadForm token={token} />
      ) : (
        <p className="text-center font-medium">Photo collection is closed. Thank you! See you at the party.</p>
      )}
    </GameShell>
  )
}
