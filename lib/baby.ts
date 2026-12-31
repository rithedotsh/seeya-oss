import { get } from '@vercel/blob'
import { and, asc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db, pool } from '@/lib/db'
import {
  babyGames,
  babyGuesses,
  babyPhotos,
  type BabyGameRow,
  type BabyGuessRow,
  type BabyPhotoRow,
} from '@/lib/db/schema'
import { features } from '@/lib/features'
import { makeToken } from '@/lib/form'

export const MAX_BABY_PHOTOS = 200
export const MAX_BABY_PHOTO_BYTES = 4 * 1024 * 1024

// This repo has no migration step, so the game's tables create themselves the
// first time any game code runs. Every statement is idempotent.
const DDL = `
create table if not exists baby_games (
  "id" uuid primary key default gen_random_uuid(),
  "userId" text not null,
  "eventId" uuid not null unique,
  "uploadToken" text not null unique,
  "playToken" text not null unique,
  "uploadsOpen" boolean not null default true,
  "guessingOpen" boolean not null default false,
  "deadline" date,
  "extraNames" jsonb not null default '[]'::jsonb,
  "createdAt" timestamptz not null default now()
);
create table if not exists baby_photos (
  "id" uuid primary key default gen_random_uuid(),
  "gameId" uuid not null,
  "name" text not null,
  "pathname" text not null,
  "w" integer not null default 1200,
  "h" integer not null default 1200,
  "status" text not null default 'pending',
  "selected" boolean not null default false,
  "sortKey" real not null,
  "createdAt" timestamptz not null default now()
);
create index if not exists baby_photos_game on baby_photos ("gameId");
create table if not exists baby_guesses (
  "id" uuid primary key default gen_random_uuid(),
  "gameId" uuid not null,
  "name" text not null,
  "nameKey" text not null,
  "answers" jsonb not null default '{}'::jsonb,
  "createdAt" timestamptz not null default now()
);
create unique index if not exists baby_guesses_player on baby_guesses ("gameId", "nameKey");
alter table baby_games add column if not exists "message" text;
`

let ready: Promise<void> | null = null
export function ensureBabyTables() {
  ready ??= pool
    .query(DDL)
    .then(() => undefined)
    .catch((error) => {
      ready = null
      throw error
    })
  return ready
}

/** Compare names loosely so "alex " and "Alex" count as the same person. */
export function nameKey(name: string) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function cleanName(name: string) {
  return name.trim().replace(/\s+/g, ' ').slice(0, 60)
}

/** "Thursday, Nov 26" for a yyyy-mm-dd day. */
export function deadlineLabel(day: string) {
  const [y, m, d] = day.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, d)),
  )
}

/** The note guests see on the upload page and in the chat message. The host can rewrite it on the Game tab. */
export function guestMessage(game: Pick<BabyGameRow, 'message' | 'deadline'>, partyName: string) {
  if (game.message?.trim()) return game.message.trim()
  const by = game.deadline ? ` by ${deadlineLabel(game.deadline).split(',')[0]}` : ' soon'
  return (
    `Hey! We're playing a little 'guess who's the baby' game at ${partyName} 🎉 ` +
    `All guests upload a childhood photo, and at the party everyone guesses who's who. ` +
    `So please upload your childhood photo (a photo from when you were under 5 is ideal). ` +
    `Try to upload${by}. ` +
    `Also, make sure you upload photos for your +1, parents or any other adults coming with you, or forward them this link!`
  )
}

export function babyCookieName(gameId: string) {
  return `baby_${gameId.replace(/-/g, '')}`
}

export async function getOrCreateGame(eventId: string, userId: string, deadline: string | null) {
  await ensureBabyTables()
  const [existing] = await db.select().from(babyGames).where(eq(babyGames.eventId, eventId)).limit(1)
  if (existing) return existing
  await db
    .insert(babyGames)
    .values({ eventId, userId, uploadToken: makeToken(9), playToken: makeToken(9), deadline })
    .onConflictDoNothing()
  const [game] = await db.select().from(babyGames).where(eq(babyGames.eventId, eventId)).limit(1)
  return game
}

export async function findGame(kind: 'upload' | 'play', token: string) {
  if (!features.games) return null
  if (!/^[\w-]{8,40}$/.test(token)) return null
  await ensureBabyTables()
  const col = kind === 'upload' ? babyGames.uploadToken : babyGames.playToken
  const [game] = await db.select().from(babyGames).where(eq(col, token)).limit(1)
  return game ?? null
}

/** The photos guests actually guess on, in their public order. */
export async function gamePhotos(gameId: string) {
  return db
    .select()
    .from(babyPhotos)
    .where(
      and(eq(babyPhotos.gameId, gameId), eq(babyPhotos.status, 'approved'), eq(babyPhotos.selected, true)),
    )
    .orderBy(asc(babyPhotos.sortKey), asc(babyPhotos.createdAt))
}

/** Names offered in the dropdown: everyone in the game plus names the host added. */
export function nameChoices(game: BabyGameRow, photos: Pick<BabyPhotoRow, 'name'>[]) {
  const byKey = new Map<string, string>()
  for (const n of [...photos.map((p) => p.name), ...game.extraNames]) {
    const k = nameKey(n)
    if (k && !byKey.has(k)) byKey.set(k, cleanName(n))
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b))
}

export type Scored = { id: string; name: string; score: number; createdAt: Date }

export function scoreGuesses(photos: BabyPhotoRow[], guesses: BabyGuessRow[]) {
  const total = photos.length
  const correctByPhoto = new Map(photos.map((p) => [p.id, 0]))
  const players: Scored[] = guesses.map((g) => {
    let score = 0
    for (const p of photos) {
      if (nameKey(g.answers[p.id] ?? '') === nameKey(p.name)) {
        score++
        correctByPhoto.set(p.id, (correctByPhoto.get(p.id) ?? 0) + 1)
      }
    }
    return { id: g.id, name: g.name, score, createdAt: g.createdAt }
  })
  // Ties go to whoever submitted first.
  players.sort((a, b) => b.score - a.score || a.createdAt.getTime() - b.createdAt.getTime())
  return { total, players, correctByPhoto }
}

/** Streams a photo from the private blob store. Callers check access first. */
export async function sendPhoto(pathname: string, request: Request) {
  try {
    const result = await get(pathname, {
      access: 'private',
      ifNoneMatch: request.headers.get('if-none-match') ?? undefined,
    })
    if (!result) return new NextResponse('Not found', { status: 404 })
    const headers = { ETag: result.blob.etag, 'Cache-Control': 'private, max-age=300, must-revalidate' }
    if (result.statusCode === 304) return new NextResponse(null, { status: 304, headers })
    return new NextResponse(result.stream, {
      headers: { ...headers, 'Content-Type': result.blob.contentType },
    })
  } catch (error) {
    console.error('Baby photo delivery failed:', error)
    return new NextResponse('Unavailable', { status: 502 })
  }
}
