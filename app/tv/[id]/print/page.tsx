import { eq } from 'drizzle-orm'
import { PrintButton } from '@/components/baby/print-button'
import { gamePhotos, getOrCreateGame, nameChoices, scoreGuesses } from '@/lib/baby'
import { db } from '@/lib/db'
import { babyGuesses } from '@/lib/db/schema'
import { getOwnedEvent, requireUser } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Paper backup · Guess Who\'s the Baby', robots: { index: false, follow: false } }

// Host-only paper backup: numbered photo sheet, answer key, blank answer slips and scores.
// Print it (or save as PDF) before the party so the game can run even if the app can't.
export default async function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const game = await getOrCreateGame(event.id, user.id, null)
  const [photos, guesses] = await Promise.all([
    gamePhotos(game.id),
    db.select().from(babyGuesses).where(eq(babyGuesses.gameId, game.id)),
  ])
  const names = nameChoices(game, photos)
  const { players } = scoreGuesses(photos, guesses)
  const src = (pid: string) => `/api/events/${event.id}/baby/${pid}`

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-10 bg-white p-6 text-black print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm">
          {photos.length} photos in the game. Wait for the photos to load, then print. Each section starts on a new page.
        </p>
        <PrintButton />
      </div>

      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-extrabold">Guess Who&apos;s the Baby? · {event.title}</h1>
        <p className="text-sm">Photo sheet. Show or hand this around, guests write a name for each number.</p>
        <ol className="grid grid-cols-3 gap-4">
          {photos.map((p, i) => (
            <li key={p.id} className="flex break-inside-avoid flex-col gap-1">
              <span className="text-lg font-extrabold">Baby {i + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src(p.id)} alt={`Baby ${i + 1}`} className="aspect-square w-full rounded-lg border object-cover" />
            </li>
          ))}
        </ol>
      </section>

      <section className="flex break-before-page flex-col gap-4">
        <h2 className="text-2xl font-extrabold">Answer key (host only)</h2>
        <ol className="grid grid-cols-2 gap-x-6 gap-y-2">
          {photos.map((p, i) => (
            <li key={p.id} className="flex break-inside-avoid items-center gap-3 border-b py-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src(p.id)} alt="" className="size-14 rounded object-cover" />
              <span className="w-16 font-extrabold">Baby {i + 1}</span>
              <span className="text-lg">{p.name}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex break-before-page flex-col gap-4">
        <h2 className="text-2xl font-extrabold">Answer slip</h2>
        <p>Your name: ________________________________</p>
        <p className="text-sm">Choose from: {names.join(', ')}</p>
        <ol className="columns-2 gap-8">
          {photos.map((p, i) => (
            <li key={p.id} className="py-2">
              Baby {i + 1}: ______________________
            </li>
          ))}
        </ol>
      </section>

      {players.length > 0 && (
        <section className="flex break-before-page flex-col gap-4">
          <h2 className="text-2xl font-extrabold">Scores so far (out of {photos.length})</h2>
          <ol className="flex flex-col">
            {players.map((p, i) => (
              <li key={p.id} className="flex gap-3 border-b py-1">
                <span className="w-8 font-extrabold">{i + 1}</span>
                <span className="flex-1">{p.name}</span>
                <span className="font-extrabold">{p.score}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  )
}
