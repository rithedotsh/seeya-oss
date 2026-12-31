import { createHash, randomInt } from 'node:crypto'
import type { PoolClient } from 'pg'
import { pool } from '@/lib/db'
import { albumForGame, onlyLivePhotos, type RoomAlbum } from './album'
import { AVATARS } from './content'
import {
  activePlayers,
  advance,
  checkMove,
  due,
  leadOf,
  MAX_PLAYERS,
  readState,
  select,
  startGame,
  viewFor,
  type Deltas,
  type GameKind,
  type Moves,
  type Player,
  type RoomState,
  type Stage,
  type View,
} from './engine'

// Rooms live for two days after their last change, then the code is free for someone else.
const ROOM_TTL = "interval '2 days'"
// A name stays reserved for the player using it while their phone has checked in recently.
// After that, someone typing the same name takes the seat (a phone died, a new browser).
const SEAT_HOLD_SECONDS = 45

// Consonants only, so a code can never spell a word. 20^4 = 160,000 codes.
const ALPHABET = 'BCDFGHJKLMNPQRSTVWXZ'
export const CODE_RE = /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/

export function makeCode() {
  return Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
}

export function normalizeCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4)
}

export function playCookieName(roomId: string) {
  return `seeya_play_${roomId.replace(/-/g, '').slice(0, 16)}`
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('base64url')
}

export function cleanPlayerName(raw: unknown) {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, 20) : ''
}

const nameKey = (name: string) => name.toLowerCase()

export type RoomRow = {
  id: string
  code: string
  hostId: string
  eventId: string | null
  title: string | null
  state: unknown
  version: number
}

type Q = Pick<PoolClient, 'query'>

const ROOM_COLS = `"id", "code", "hostId", "eventId", "title", "state", "version"`

export async function createRoom(hostId: string, eventId: string | null, title: string | null, kind?: GameKind) {
  // Clear out old rooms first, which also frees their codes.
  await pool.query(`delete from game_rooms where "updatedAt" < now() - ${ROOM_TTL}`)
  for (let i = 0; i < 10; i++) {
    const { rows } = await pool.query<RoomRow>(
      `insert into game_rooms ("code", "hostId", "eventId", "title", "state")
       values ($1, $2, $3, $4, $5) on conflict ("code") do nothing returning ${ROOM_COLS}`,
      [makeCode(), hostId, eventId, title, JSON.stringify(select(readState(null), { kind }))],
    )
    if (rows[0]) return rows[0]
  }
  throw new Error('Could not find a free room code')
}

export async function findRoom(code: string) {
  if (!CODE_RE.test(code)) return null
  const { rows } = await pool.query<RoomRow>(
    `select ${ROOM_COLS} from game_rooms where "code" = $1 and "updatedAt" > now() - ${ROOM_TTL}`,
    [code],
  )
  return rows[0] ?? null
}

export async function latestRooms(hostId: string) {
  const { rows } = await pool.query<{ code: string; title: string | null; createdAt: Date; players: number }>(
    `select r."code", r."title", r."createdAt", (select count(*)::int from game_players p where p."roomId" = r."id") as "players"
     from game_rooms r where r."hostId" = $1 and r."updatedAt" > now() - ${ROOM_TTL}
     order by r."createdAt" desc limit 3`,
    [hostId],
  )
  return rows
}

async function loadPlayers(q: Q, roomId: string): Promise<Player[]> {
  const { rows } = await q.query(
    `select "id", "name", "avatar", "score", "active", "joinedAt" from game_players where "roomId" = $1 order by "joinedAt"`,
    [roomId],
  )
  return rows.map((r) => ({ ...r, joinedAt: new Date(r.joinedAt).getTime() }))
}

async function loadMoves(q: Q, roomId: string, s: RoomState): Promise<Moves> {
  if (s.phase === 'lobby') return {}
  const { rows } = await q.query(
    `select "stage", "playerId", "value", "createdAt" from game_moves where "roomId" = $1 and "game" = $2 and "round" = $3`,
    [roomId, s.game, s.round],
  )
  const moves: Moves = {}
  for (const r of rows) {
    const stage = r.stage as Stage
    ;(moves[stage] ??= {})[r.playerId] = { value: r.value, at: new Date(r.createdAt).getTime() }
  }
  return moves
}

export async function playerByToken(roomId: string, token: string | undefined) {
  if (!token || token.length < 16) return null
  const { rows } = await pool.query(
    `select "id", "name", "avatar", "score", "active", "joinedAt" from game_players where "roomId" = $1 and "tokenHash" = $2`,
    [roomId, hashToken(token)],
  )
  const r = rows[0]
  return r ? ({ ...r, joinedAt: new Date(r.joinedAt).getTime() } as Player) : null
}

/** Marks a player's phone as still here (at most one write every 20 seconds), which keeps their name reserved. */
export async function touchPlayer(roomId: string, token: string | undefined) {
  if (!token || token.length < 16) return
  await pool.query(
    `update game_players set "seenAt" = now() where "roomId" = $1 and "tokenHash" = $2 and "seenAt" < now() - interval '20 seconds'`,
    [roomId, hashToken(token)],
  )
}

type Ctx = { room: RoomRow; state: RoomState; players: Player[]; moves: Moves; client: PoolClient; now: number }
type Outcome<T> = { state?: RoomState; deltas?: Deltas; changed?: boolean; result: T }

/**
 * Runs `fn` with the room locked, then lets the game step on by itself if time is up or everyone
 * is in, and saves. Every phone and the TV go through here, so two taps can never race.
 */
async function withRoom<T>(roomId: string, fn: (ctx: Ctx) => Promise<Outcome<T>> | Outcome<T>): Promise<T> {
  const client = await pool.connect()
  try {
    await client.query('begin')
    const { rows } = await client.query<RoomRow>(`select ${ROOM_COLS} from game_rooms where "id" = $1 for update`, [roomId])
    if (!rows[0]) throw new Error('Room not found')
    const room = rows[0]
    const now = Date.now()
    const state = readState(room.state)
    const players = await loadPlayers(client, roomId)
    const ctx: Ctx = { room, state, players, moves: await loadMoves(client, roomId, state), client, now }
    const out = await fn(ctx)

    let next = out.state ?? state
    const deltas: Deltas = { ...(out.deltas ?? {}) }
    let changed = Boolean(out.changed || out.state)
    // Reload this round's moves if the round changed, then step on while the game is due.
    let moves = next.round === state.round && next.game === state.game ? ctx.moves : {}
    for (let i = 0; i < 4 && due(next, ctx.players, moves, now); i++) {
      const before = next
      const step = advance(next, ctx.players, moves, now, Math.random)
      next = step.state
      for (const [id, n] of Object.entries(step.deltas)) {
        deltas[id] = (deltas[id] ?? 0) + n
        const p = ctx.players.find((x) => x.id === id)
        if (p) p.score += n
      }
      if (next.round !== before.round) moves = {}
      changed = true
    }

    if (changed) {
      await client.query(
        `update game_rooms set "state" = $2, "version" = "version" + 1, "updatedAt" = now() where "id" = $1`,
        [roomId, JSON.stringify(next)],
      )
      const ids = Object.keys(deltas).filter((id) => deltas[id])
      if (ids.length)
        await client.query(
          `update game_players p set "score" = p."score" + d.n
           from unnest($1::uuid[], $2::int[]) as d(id, n) where p."id" = d.id and p."roomId" = $3`,
          [ids, ids.map((id) => deltas[id]), roomId],
        )
    }
    await client.query('commit')
    return out.result
  } catch (err) {
    await client.query('rollback').catch(() => {})
    throw err
  } finally {
    client.release()
  }
}

/** Steps a room on when its timer has run out. Cheap to call on every poll. */
export async function tickIfDue(room: RoomRow) {
  const s = readState(room.state)
  if (s.deadline === null || Date.now() < s.deadline) return false
  await withRoom(room.id, () => ({ result: null }))
  return true
}

export async function roomView(room: RoomRow, me: Player | null) {
  const state = readState(room.state)
  const [players, moves] = await Promise.all([loadPlayers(pool, room.id), loadMoves(pool, room.id, state)])
  const mine = me ? (players.find((p) => p.id === me.id) ?? null) : null
  return viewFor(state, players, moves, Date.now(), mine)
}

export type RoomSnapshot = {
  version: number
  room: { code: string; title: string | null }
  joined: boolean
  kicked: boolean
  view: View
  /** Photo Bingo only: the party album photos can go to. Never sent to a phone that hasn't joined. */
  album: RoomAlbum | null
}

/** Everything one screen needs: the TV when `me` is null and `tv` is set, otherwise a phone. */
export async function roomSnapshot(room: RoomRow, me: Player | null, tv: boolean): Promise<RoomSnapshot> {
  const joined = !tv && Boolean(me?.active)
  const [raw, album] = await Promise.all([roomView(room, me), tv || joined ? albumForGame(room) : null])
  return {
    version: room.version,
    room: { code: room.code, title: room.title },
    joined,
    kicked: Boolean(me && !me.active),
    // Photo ids are for the host's TV. Anyone can load the join page, so they never go there.
    view: tv ? await onlyLivePhotos(room, raw) : { ...raw, card: { ...raw.card, photos: undefined } },
    album,
  }
}

export type JoinResult = { ok: true; token: string; playerId: string } | { ok: false; error: string }

export async function joinRoom(room: RoomRow, rawName: string, token: string): Promise<JoinResult> {
  const name = cleanPlayerName(rawName)
  if (!name) return { ok: false, error: 'Type your name first.' }
  const key = nameKey(name)
  return withRoom<JoinResult>(room.id, async ({ client, players }) => {
    const { rows } = await client.query(
      `select "id", "active", "seenAt" > now() - make_interval(secs => $3) as "fresh", "tokenHash" = $4 as "mine"
       from game_players where "roomId" = $1 and "nameKey" = $2`,
      [room.id, key, SEAT_HOLD_SECONDS, hashToken(token)],
    )
    const taken = rows[0]
    if (taken) {
      if (!taken.active) return { result: { ok: false, error: 'The host took that name out of the game.' } }
      if (taken.fresh && !taken.mine)
        return { result: { ok: false, error: 'Someone here is already using that name. Add an initial?' } }
      // Same name on a new phone after the old one went quiet: take the seat back, score and all.
      await client.query(`update game_players set "tokenHash" = $2, "name" = $3, "seenAt" = now() where "id" = $1`, [
        taken.id,
        hashToken(token),
        name,
      ])
      return { changed: true, result: { ok: true, token, playerId: taken.id } }
    }
    if (activePlayers(players).length >= MAX_PLAYERS)
      return { result: { ok: false, error: `This room is full (${MAX_PLAYERS} players).` } }
    const used = new Set(players.map((p) => p.avatar))
    const avatar = AVATARS.findIndex((_, i) => !used.has(i))
    const { rows: added } = await client.query(
      `insert into game_players ("roomId", "name", "nameKey", "avatar", "tokenHash") values ($1, $2, $3, $4, $5) returning "id"`,
      [room.id, name, key, avatar >= 0 ? avatar : players.length % AVATARS.length, hashToken(token)],
    )
    return { changed: true, result: { ok: true, token, playerId: added[0].id } }
  })
}

export async function submitMove(room: RoomRow, playerId: string, stage: Stage, raw: unknown) {
  return withRoom<{ ok: true } | { ok: false; error: string }>(room.id, async ({ client, state, players, moves, now }) => {
    const me = players.find((p) => p.id === playerId)
    if (!me) return { result: { ok: false, error: 'Join the room first.' } }
    const checked = checkMove(state, players, moves, me, stage, raw, now)
    if ('error' in checked) return { result: { ok: false, error: checked.error } }
    await client.query(
      `insert into game_moves ("roomId", "game", "round", "stage", "playerId", "value", "createdAt", "updatedAt")
       values ($1, $2, $3, $4, $5, $6, to_timestamp($7 / 1000.0), now())
       on conflict ("roomId", "game", "round", "stage", "playerId") do update set "value" = excluded."value", "updatedAt" = now()`,
      [room.id, state.game, state.round, stage, playerId, JSON.stringify(checked.value), now],
    )
    const prev = moves[stage]?.[playerId]
    ;(moves[stage] ??= {})[playerId] = { value: checked.value, at: prev?.at ?? now }
    return { changed: true, result: { ok: true } }
  })
}

export type Command = 'select' | 'start' | 'next' | 'end' | 'kick' | 'again'
/** What the first player to join may do from their phone, for when the host is busy. */
const LEAD_COMMANDS: Command[] = ['select', 'start', 'next', 'again']

export async function runCommand(
  room: RoomRow,
  by: { host: true } | { playerId: string },
  cmd: Command,
  args: Record<string, unknown>,
) {
  return withRoom<{ ok: true } | { ok: false; error: string }>(room.id, async ({ client, state, players, moves, now }) => {
    if (!('host' in by)) {
      if (leadOf(players) !== by.playerId || !LEAD_COMMANDS.includes(cmd))
        return { result: { ok: false, error: 'Only the host can do that.' } }
      // The lead can move on from results, but can't cut a round short for everyone else.
      if (cmd === 'next' && state.phase !== 'reveal') return { result: { ok: false, error: 'Wait for the round to finish.' } }
    }
    switch (cmd) {
      case 'select':
        return { state: select(state, args), result: { ok: true } }
      case 'again':
        return { state: select(state, {}), result: { ok: true } }
      case 'start': {
        const started = startGame(state, players, now, Math.random)
        if ('error' in started) return { result: { ok: false, error: started.error } }
        await client.query(`update game_players set "score" = 0 where "roomId" = $1`, [room.id])
        for (const p of players) p.score = 0
        return { state: started.state, result: { ok: true } }
      }
      case 'next': {
        if (state.phase === 'lobby' || state.phase === 'final') return { result: { ok: true } }
        const step = advance(state, players, moves, now, Math.random)
        return { state: step.state, deltas: step.deltas, result: { ok: true } }
      }
      case 'end':
        return { state: { ...state, phase: 'lobby', deadline: null, reveal: null }, result: { ok: true } }
      case 'kick': {
        const id = typeof args.playerId === 'string' ? args.playerId : ''
        const p = players.find((x) => x.id === id)
        if (!p) return { result: { ok: false, error: 'That player already left.' } }
        await client.query(`update game_players set "active" = false where "id" = $1`, [id])
        p.active = false
        return { changed: true, result: { ok: true } }
      }
    }
    return { result: { ok: false, error: 'Unknown command.' } }
  })
}
