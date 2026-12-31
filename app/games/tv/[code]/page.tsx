import { notFound } from 'next/navigation'
import QRCode from 'qrcode'
import { TvRoom } from '@/components/games/tv-room'
import { findRoom, normalizeCode, roomView } from '@/lib/games/rooms'
import { getOrigin, requireUser } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Party games · TV', robots: { index: false, follow: false } }

// The host's big screen for a game room. Only the host who opened the room can see it.
export default async function GameTvPage({ params }: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await params).code)
  const user = await requireUser()
  const room = await findRoom(code)
  if (!room || room.hostId !== user.id) notFound()
  const joinUrl = `${await getOrigin()}/play/${room.code}`
  const qr = await QRCode.toDataURL(joinUrl, { margin: 1, width: 420 })
  const initial = {
    version: room.version,
    room: { code: room.code, title: room.title },
    joined: false,
    kicked: false,
    view: await roomView(room, null),
  }
  return <TvRoom code={room.code} initial={initial} qr={qr} joinUrl={joinUrl} />
}
