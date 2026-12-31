import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { PlayerRoom } from '@/components/games/player-room'
import { findRoom, normalizeCode, playCookieName, playerByToken, roomView } from '@/lib/games/rooms'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Join the game · Seeya',
  description: 'Play party games on your phone. No app, no sign-up.',
  robots: { index: false, follow: false },
}

// A guest's controller. They land here from the QR code on the TV, or by typing the code at /play.
export default async function PlayRoomPage({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code)
  const room = await findRoom(code)
  let initial = null
  if (room) {
    const me = await playerByToken(room.id, (await cookies()).get(playCookieName(room.id))?.value)
    initial = {
      version: room.version,
      room: { code: room.code, title: room.title },
      joined: Boolean(me?.active),
      kicked: Boolean(me && !me.active),
      view: await roomView(room, me),
    }
  }
  return <PlayerRoom code={code} initial={initial} />
}
