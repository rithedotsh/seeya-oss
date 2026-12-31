import type { Metadata } from 'next'
import { JoinCode } from '@/components/games/join-code'

export const metadata: Metadata = {
  title: 'Join a game',
  alternates: { canonical: '/play' },
  description: 'Type the four-letter code on the TV to play Seeya party games on your phone.',
}

export default async function PlayPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams
  return (
    <main className="sprinkles mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-4 pt-safe-6 pb-safe-10">
      <div className="flex flex-col gap-2 text-center">
        <p className="text-5xl" aria-hidden="true">
          🎮
        </p>
        <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight">Join the game</h1>
        <p className="font-semibold text-muted-foreground">Type the four letters on the TV.</p>
      </div>
      <JoinCode initial={c ?? ''} />
      <p className="text-center text-xs text-muted-foreground">No app, no sign-up. Just your name for the scoreboard.</p>
    </main>
  )
}
