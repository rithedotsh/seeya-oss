import { asc, eq } from 'drizzle-orm'
import { Check, Download, Gamepad2, Monitor, Printer, Trash2, Undo2, X } from 'lucide-react'
import {
  addName,
  deletePhoto,
  removeGuess,
  removeName,
  renamePhoto,
  reviewPhoto,
  saveGuestNote,
  setGameFlag,
} from '@/app/actions/baby'
import { startRoom } from '@/app/games/actions'
import { ConfirmAction } from '@/components/confirm-action'
import { SubmitButton } from '@/components/submit-button'
import { CopyButton } from '@/components/share-panel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getOrCreateGame, guestMessage, nameChoices, scoreGuesses } from '@/lib/baby'
import { db } from '@/lib/db'
import { babyGuesses, babyPhotos, type BabyPhotoRow } from '@/lib/db/schema'
import { partsInZone, shiftDay } from '@/lib/event-utils'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'
import { cn } from '@/lib/utils'

export const metadata = { title: "Games" }

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl bg-card p-4 sticker">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {hint && <p className="text-sm leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function PhotoCard({ eventId, photo, correct }: { eventId: string; photo: BabyPhotoRow; correct?: number }) {
  const act = (a: Parameters<typeof reviewPhoto>[2]) => reviewPhoto.bind(null, eventId, photo.id, a)
  const inGame = photo.status === 'approved' && photo.selected
  return (
    <li className={cn('flex flex-col overflow-hidden rounded-xl bg-card sticker-sm', photo.status === 'rejected' && 'opacity-60')}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/events/${eventId}/baby/${photo.id}`}
        alt={`Baby photo from ${photo.name}`}
        loading="lazy"
        className="aspect-square w-full bg-muted object-cover"
      />
      <div className="flex flex-col gap-2 p-2">
        <form action={renamePhoto.bind(null, eventId, photo.id)} className="flex gap-1">
          <Input name="name" defaultValue={photo.name} aria-label="Name" className="h-9 text-sm" maxLength={60} />
          <Button type="submit" variant="outline" size="sm" title="Save a fixed name">
            Save
          </Button>
        </form>
        {typeof correct === 'number' && (
          <p className="text-xs text-muted-foreground">{correct} guessed right</p>
        )}
        <div className="flex flex-wrap gap-1">
          {photo.status === 'pending' && (
            <>
              <form action={act('approve')}>
                <Button type="submit" size="sm">
                  <Check aria-hidden="true" /> Approve
                </Button>
              </form>
              <form action={act('reject')}>
                <Button type="submit" size="sm" variant="outline">
                  <X aria-hidden="true" /> Reject
                </Button>
              </form>
            </>
          )}
          {photo.status === 'approved' && (
            <form action={act(inGame ? 'unselect' : 'select')}>
              <Button type="submit" size="sm" variant={inGame ? 'outline' : 'default'}>
                {inGame ? 'Take out of game' : 'Put in game'}
              </Button>
            </form>
          )}
          {photo.status !== 'pending' && (
            <form action={act('pending')}>
              <Button type="submit" size="sm" variant="ghost">
                <Undo2 aria-hidden="true" /> Undo
              </Button>
            </form>
          )}
          <ConfirmAction
            variant="ghost"
            size="sm"
            aria-label="Delete photo"
            action={deletePhoto.bind(null, eventId, photo.id)}
            title="Delete this photo?"
            body={`The photo from ${photo.name} is removed for good.`}
            confirmLabel="Delete"
          >
            <Trash2 aria-hidden="true" />
          </ConfirmAction>
        </div>
      </div>
    </li>
  )
}

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const partyDay = partsInZone(event.startsAt, event.timezone).day
  const game = await getOrCreateGame(event.id, user.id, shiftDay(partyDay, -3))
  const [photos, guesses, origin] = await Promise.all([
    db.select().from(babyPhotos).where(eq(babyPhotos.gameId, game.id)).orderBy(asc(babyPhotos.createdAt)),
    db.select().from(babyGuesses).where(eq(babyGuesses.gameId, game.id)).orderBy(asc(babyGuesses.createdAt)),
    getOrigin(),
  ])

  const pending = photos.filter((p) => p.status === 'pending')
  const inGame = photos.filter((p) => p.status === 'approved' && p.selected).sort((a, b) => a.sortKey - b.sortKey)
  const benched = photos.filter((p) => p.status === 'approved' && !p.selected)
  const rejected = photos.filter((p) => p.status === 'rejected')
  const { players, correctByPhoto } = scoreGuesses(inGame, guesses)
  const names = nameChoices(game, inGame)
  const uploadLink = `${origin}/b/${game.uploadToken}`
  const playLink = `${origin}/g/${game.playToken}`
  const note = guestMessage(game, event.title)
  const flag = (f: 'uploadsOpen' | 'guessingOpen', v: boolean) => setGameFlag.bind(null, event.id, f, v)

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-2xl bg-foreground p-5 text-primary-foreground sticker sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-col gap-1">
          <h2 className="font-display text-2xl font-extrabold">Party games on the TV 🎮</h2>
          <p className="text-sm leading-relaxed opacity-90">
            Quiz Rush, Zingers, Most Likely To, Dial It In and Doodle Dash. Open the TV screen, guests scan the code
            and play on their phones. No sign-up for them.
          </p>
        </div>
        <form action={startRoom}>
          <input type="hidden" name="eventId" value={event.id} />
          <SubmitButton pendingLabel="Opening…" className="bg-pop text-primary-foreground" data-track="event_games_start">
            <Gamepad2 data-icon="inline-start" aria-hidden="true" /> Open game room
          </SubmitButton>
        </form>
      </section>
      <h2 className="-mb-2 font-display text-xl font-extrabold">Guess Who&apos;s the Baby</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Section
          title="1. Photo upload link"
          hint="Send this to guests. They type their name and upload a baby photo. No sign-in."
        >
          <div className="truncate rounded-lg bg-muted px-3 py-2 font-mono text-xs">{uploadLink}</div>
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={uploadLink} label="Copy link" variant="default" />
            <CopyButton
              text={`${note}\n\n${uploadLink}`}
              label="Copy message"
            />
            <form action={flag('uploadsOpen', !game.uploadsOpen)}>
              <Button type="submit" size="sm" variant="ghost">
                {game.uploadsOpen ? 'Close uploads' : 'Reopen uploads'}
              </Button>
            </form>
          </div>
          <p className="text-sm font-medium">
            {game.uploadsOpen ? 'Taking photos now.' : 'Closed. Guests see a thank-you note.'}
          </p>
          <form action={saveGuestNote.bind(null, event.id, event.title)} className="flex flex-col gap-2">
            <label className="flex flex-col gap-1 text-sm font-medium">
              Ask for photos by
              <Input type="date" name="deadline" defaultValue={game.deadline ?? ''} className="h-9 w-48" />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Message guests see (on the page and in Copy message)
              <textarea
                key={note}
                name="message"
                defaultValue={note}
                rows={6}
                maxLength={1200}
                className="w-full rounded-xl border-2 border-input bg-card px-3 py-2 text-sm font-normal outline-none focus-visible:border-pop"
              />
            </label>
            <Button type="submit" size="sm" variant="outline" className="self-start">
              Save
            </Button>
          </form>
        </Section>

        <Section
          title="2. Game link"
          hint="Share at the party. Guests type their name and pick who each baby is from a list."
        >
          <div className="truncate rounded-lg bg-muted px-3 py-2 font-mono text-xs">{playLink}</div>
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={playLink} label="Copy link" variant="default" />
            <form action={flag('guessingOpen', !game.guessingOpen)}>
              <Button type="submit" size="sm" variant={game.guessingOpen ? 'outline' : 'default'}>
                {game.guessingOpen ? 'Close guessing' : 'Open guessing'}
              </Button>
            </form>
            <Button size="sm" variant="outline" render={<a href={`/tv/${event.id}/guess`} target="_blank" rel="noreferrer" />}>
              <Monitor aria-hidden="true" /> TV guessing
            </Button>
            <Button size="sm" variant="outline" render={<a href={`/tv/${event.id}`} target="_blank" rel="noreferrer" />}>
              <Monitor aria-hidden="true" /> TV reveal
            </Button>
            <Button size="sm" variant="outline" render={<a href={`/tv/${event.id}/slideshow`} target="_blank" rel="noreferrer" />}>
              <Monitor aria-hidden="true" /> Photo slideshow
            </Button>
            <Button size="sm" variant="outline" render={<a href={`/tv/${event.id}/print`} target="_blank" rel="noreferrer" />}>
              <Printer aria-hidden="true" /> Paper backup
            </Button>
            <Button size="sm" variant="outline" render={<a href={`/events/${event.id}/game/backup`} />}>
              <Download aria-hidden="true" /> Download backup
            </Button>
          </div>
          <p className="text-sm font-medium">
            {game.guessingOpen
              ? `Open. ${guesses.length} ${guesses.length === 1 ? 'person has' : 'people have'} played.`
              : 'Closed. Open it when the game starts.'}{' '}
            {inGame.length} photos in the game.
          </p>
        </Section>
      </div>

      <Section
        title={`Waiting for review (${pending.length})`}
        hint="Approve puts a photo in the game. Fix a name if someone typed a nickname."
      >
        {pending.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pending.map((p) => (
              <PhotoCard key={p.id} eventId={event.id} photo={p} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing new. Photos show up here as guests send them.</p>
        )}
      </Section>

      <Section
        title={`In the game (${inGame.length})`}
        hint="Shown to players in this order. Keep one photo per person so the answers stay clear."
      >
        {inGame.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {inGame.map((p) => (
              <PhotoCard key={p.id} eventId={event.id} photo={p} correct={guesses.length ? correctByPhoto.get(p.id) : undefined} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No photos in the game yet.</p>
        )}
      </Section>

      {(benched.length > 0 || rejected.length > 0) && (
        <Section title={`Set aside (${benched.length + rejected.length})`}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {[...benched, ...rejected].map((p) => (
              <PhotoCard key={p.id} eventId={event.id} photo={p} />
            ))}
          </ul>
        </Section>
      )}

      <Section
        title="Names in the dropdown"
        hint="Everyone with a photo in the game is listed. Add extra names to make it trickier, or for photos you added yourself."
      >
        <p className="text-sm">{names.length ? names.join(', ') : 'No names yet.'}</p>
        {game.extraNames.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {game.extraNames.map((n) => (
              <li key={n}>
                <form action={removeName.bind(null, event.id, n)}>
                  <Button type="submit" size="sm" variant="outline" aria-label={`Remove ${n}`}>
                    {n} <X aria-hidden="true" />
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <form action={addName.bind(null, event.id)} className="flex max-w-sm gap-2">
          <Input name="name" placeholder="Add a name" maxLength={60} className="h-9" />
          <Button type="submit" size="sm">
            Add
          </Button>
        </form>
      </Section>

      <Section title={`Scores (${players.length})`} hint={`Out of ${inGame.length}. Ties go to whoever answered first.`}>
        {players.length ? (
          <ol className="flex flex-col divide-y divide-foreground/10">
            {players.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <span className="w-6 text-right font-display font-extrabold">{i + 1}</span>
                <span className="flex-1 font-medium">{p.name}</span>
                <span className="font-display text-lg font-extrabold">{p.score}</span>
                <ConfirmAction
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${p.name}'s entry`}
                  action={removeGuess.bind(null, event.id, p.id)}
                  title="Remove this entry?"
                  body={`${p.name}'s guesses are deleted and they can play again.`}
                  confirmLabel="Remove"
                >
                  <Trash2 aria-hidden="true" />
                </ConfirmAction>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">No one has played yet.</p>
        )}
      </Section>
    </div>
  )
}
