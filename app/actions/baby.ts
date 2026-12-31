'use server'

import { and, eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import {
  babyCookieName,
  cleanName,
  ensureBabyTables,
  findGame,
  gamePhotos,
  guestMessage,
  nameChoices,
  nameKey,
} from '@/lib/baby'
import { db } from '@/lib/db'
import { babyGames, babyGuesses, babyPhotos } from '@/lib/db/schema'
import { rsvpCookieOptions, str, UUID } from '@/lib/form'
import { allow, currentIpKey } from '@/lib/rate-limit'
import { getOrigin, getOwnedEvent, getUserId } from '@/lib/session'
import { removeStoredFiles } from '@/lib/storage'

// --- Host --------------------------------------------------------------------

async function ownedGame(eventId: string) {
  const userId = await getUserId()
  await getOwnedEvent(eventId, userId)
  await ensureBabyTables()
  const [game] = await db
    .select()
    .from(babyGames)
    .where(and(eq(babyGames.eventId, eventId), eq(babyGames.userId, userId)))
    .limit(1)
  if (!game) throw new Error('No game for this party yet')
  return game
}

function refresh(eventId: string) {
  revalidatePath(`/events/${eventId}/game`)
}

export type ReviewAction = 'approve' | 'reject' | 'pending' | 'select' | 'unselect'

export async function reviewPhoto(eventId: string, photoId: string, action: ReviewAction) {
  if (!UUID.test(photoId)) return
  const game = await ownedGame(eventId)
  const set =
    action === 'approve'
      ? { status: 'approved', selected: true }
      : action === 'reject'
        ? { status: 'rejected', selected: false }
        : action === 'pending'
          ? { status: 'pending', selected: false }
          : action === 'select'
            ? { status: 'approved', selected: true }
            : { selected: false }
  await db
    .update(babyPhotos)
    .set(set)
    .where(and(eq(babyPhotos.id, photoId), eq(babyPhotos.gameId, game.id)))
  refresh(eventId)
}

export async function renamePhoto(eventId: string, photoId: string, formData: FormData) {
  if (!UUID.test(photoId)) return
  const name = cleanName(str(formData, 'name', 80))
  if (!name) return
  const game = await ownedGame(eventId)
  await db
    .update(babyPhotos)
    .set({ name })
    .where(and(eq(babyPhotos.id, photoId), eq(babyPhotos.gameId, game.id)))
  refresh(eventId)
}

export async function deletePhoto(eventId: string, photoId: string) {
  if (!UUID.test(photoId)) return
  const game = await ownedGame(eventId)
  const [photo] = await db
    .delete(babyPhotos)
    .where(and(eq(babyPhotos.id, photoId), eq(babyPhotos.gameId, game.id)))
    .returning({ pathname: babyPhotos.pathname })
  if (photo) await removeStoredFiles([photo.pathname])
  refresh(eventId)
}

export async function setGameFlag(eventId: string, flag: 'uploadsOpen' | 'guessingOpen', value: boolean) {
  const game = await ownedGame(eventId)
  await db
    .update(babyGames)
    .set(flag === 'uploadsOpen' ? { uploadsOpen: value } : { guessingOpen: value })
    .where(eq(babyGames.id, game.id))
  refresh(eventId)
}

export async function saveGuestNote(eventId: string, partyName: string, formData: FormData) {
  const game = await ownedGame(eventId)
  const raw = str(formData, 'deadline', 10)
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null
  const text = str(formData, 'message', 1200).replace(/\r\n/g, '\n')
  // An untouched default stays unset, so it keeps following the date.
  const defaults = [game.deadline, deadline].map((d) => guestMessage({ message: null, deadline: d }, partyName))
  const message = !text || defaults.includes(text) ? null : text
  await db.update(babyGames).set({ deadline, message }).where(eq(babyGames.id, game.id))
  refresh(eventId)
}

export async function addName(eventId: string, formData: FormData) {
  const game = await ownedGame(eventId)
  const name = cleanName(str(formData, 'name', 80))
  if (!name || game.extraNames.some((n) => nameKey(n) === nameKey(name))) return
  if (game.extraNames.length >= 200) return
  await db
    .update(babyGames)
    .set({ extraNames: [...game.extraNames, name] })
    .where(eq(babyGames.id, game.id))
  refresh(eventId)
}

export async function removeName(eventId: string, name: string) {
  const game = await ownedGame(eventId)
  await db
    .update(babyGames)
    .set({ extraNames: game.extraNames.filter((n) => nameKey(n) !== nameKey(name)) })
    .where(eq(babyGames.id, game.id))
  refresh(eventId)
}

export async function removeGuess(eventId: string, guessId: string) {
  if (!UUID.test(guessId)) return
  const game = await ownedGame(eventId)
  await db.delete(babyGuesses).where(and(eq(babyGuesses.id, guessId), eq(babyGuesses.gameId, game.id)))
  refresh(eventId)
}

// --- Players -----------------------------------------------------------------

export type GuessState = { ok: boolean; message: string } | null

export async function submitGuesses(token: string, _prev: GuessState, formData: FormData): Promise<GuessState> {
  const game = await findGame('play', token)
  if (!game) return { ok: false, message: 'This game link is not valid.' }
  if (!game.guessingOpen) return { ok: false, message: 'Guessing is closed right now.' }

  const name = cleanName(str(formData, 'player', 80))
  if (!name) return { ok: false, message: 'Add your name so we can score you.' }
  if (!(await allow([`baby:guess:${game.id}:${await currentIpKey()}`, 500, 3600], [`baby:guess:${game.id}`, 10000, 86400])))
    return { ok: false, message: 'Too many answers from your network. Try again in a few minutes.' }

  const photos = await gamePhotos(game.id)
  const allowed = new Map(nameChoices(game, photos).map((n) => [nameKey(n), n]))
  const answers: Record<string, string> = {}
  let missing = 0
  for (const p of photos) {
    const pick = allowed.get(nameKey(str(formData, `p_${p.id}`, 80)))
    if (pick) answers[p.id] = pick
    else missing++
  }
  if (missing) return { ok: false, message: `Pick a name for every photo (${missing} left).` }

  const [row] = await db
    .insert(babyGuesses)
    .values({ gameId: game.id, name, nameKey: nameKey(name), answers })
    .onConflictDoNothing()
    .returning({ id: babyGuesses.id })
  if (!row)
    return {
      ok: false,
      message: `Someone named ${name} already played. Add a last initial if that's not you.`,
    }

  const jar = await cookies()
  jar.set(babyCookieName(game.id), row.id, rsvpCookieOptions(await getOrigin()))
  revalidatePath(`/g/${token}`)
  return { ok: true, message: 'Your guesses are in!' }
}
