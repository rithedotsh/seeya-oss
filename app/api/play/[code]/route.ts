import { cookies } from 'next/headers'
import { type NextRequest, NextResponse } from 'next/server'
import { makeToken } from '@/lib/form'
import type { Stage } from '@/lib/games/engine'
import {
  findRoom,
  joinRoom,
  normalizeCode,
  playCookieName,
  playerByToken,
  roomView,
  runCommand,
  submitMove,
  tickIfDue,
  touchPlayer,
  type Command,
  type RoomRow,
} from '@/lib/games/rooms'
import { allow, currentIpKey } from '@/lib/rate-limit'
import { getSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
const STAGES: Stage[] = ['answer', 'vote', 'clue', 'guess', 'strokes']
const COMMANDS: Command[] = ['select', 'start', 'next', 'end', 'kick', 'again']

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status, headers: NO_STORE })
}

async function isHost(room: RoomRow) {
  const session = await getSession()
  return session?.user?.id === room.hostId
}

async function snapshot(room: RoomRow, tv: boolean) {
  const token = (await cookies()).get(playCookieName(room.id))?.value
  const me = tv ? null : await playerByToken(room.id, token)
  return {
    version: room.version,
    room: { code: room.code, title: room.title },
    joined: Boolean(me?.active),
    kicked: Boolean(me && !me.active),
    view: await roomView(room, me),
  }
}

// Phones and the TV poll this about once a second. ?v= is the version the screen already has:
// if nothing changed, the answer is a tiny { same: true }.
export async function GET(request: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await ctx.params).code)
  let room = await findRoom(code)
  if (!room) return fail('No game with that code. Check the code on the TV.', 404)
  const tv = request.nextUrl.searchParams.get('tv') === '1'
  if (tv && !(await isHost(room))) return fail('Only the host can open the TV screen.', 403)

  if (!tv) await touchPlayer(room.id, (await cookies()).get(playCookieName(room.id))?.value)
  if (await tickIfDue(room)) room = (await findRoom(code)) ?? room
  const have = Number(request.nextUrl.searchParams.get('v'))
  // A kick bumps the version too, so a kicked phone still finds out on its next poll.
  if (have === room.version) return NextResponse.json({ same: true, version: room.version }, { headers: NO_STORE })
  return NextResponse.json(await snapshot(room, tv), { headers: NO_STORE })
}

export async function POST(request: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await ctx.params).code)
  const room = await findRoom(code)
  if (!room) return fail('No game with that code. Check the code on the TV.', 404)
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return fail('Bad request.')
  }
  const jar = await cookies()
  const cookieName = playCookieName(room.id)
  const tv = body.tv === true

  if (body.op === 'join') {
    const ip = await currentIpKey(request.headers)
    if (!(await allow([`play:join:${ip}`, 60, 600])))
      return fail('Too many joins from your network. Wait a minute and try again.', 429)
    const token = jar.get(cookieName)?.value ?? makeToken(18)
    const joined = await joinRoom(room, String(body.name ?? ''), token.length >= 16 ? token : makeToken(18))
    if (!joined.ok) return fail(joined.error)
    jar.set(cookieName, joined.token, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 2,
    })
    const fresh = (await findRoom(code)) ?? room
    const me = await playerByToken(room.id, joined.token)
    return NextResponse.json(
      {
        version: fresh.version,
        room: { code: fresh.code, title: fresh.title },
        joined: true,
        kicked: false,
        view: await roomView(fresh, me),
      },
      { headers: NO_STORE },
    )
  }

  const host = await isHost(room)
  const me = host && tv ? null : await playerByToken(room.id, jar.get(cookieName)?.value)

  if (body.op === 'move') {
    if (!me) return fail('Join the game first.', 401)
    const stage = body.stage as Stage
    if (!STAGES.includes(stage)) return fail('Bad request.')
    // Drawing sends a few updates a second; everything else is one tap per round.
    if (!(await allow([`play:move:${me.id}`, 400, 60]))) return fail('Slow down a little!', 429)
    const out = await submitMove(room, me.id, stage, body.value)
    if (!out.ok) return fail(out.error)
  } else if (body.op === 'cmd') {
    const cmd = body.cmd as Command
    if (!COMMANDS.includes(cmd)) return fail('Bad request.')
    const by = host && (tv || !me) ? ({ host: true } as const) : me ? { playerId: me.id } : null
    if (!by) return fail('Join the game first.', 401)
    const args = body.args && typeof body.args === 'object' ? (body.args as Record<string, unknown>) : {}
    const out = await runCommand(room, by, cmd, args)
    if (!out.ok) return fail(out.error)
  } else {
    return fail('Bad request.')
  }

  const fresh = (await findRoom(code)) ?? room
  return NextResponse.json(await snapshot(fresh, tv && host), { headers: NO_STORE })
}
