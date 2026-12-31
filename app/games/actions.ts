'use server'

import { redirect } from 'next/navigation'
import { GAME_PAGES } from '@/lib/game-pages'
import { createRoom } from '@/lib/games/rooms'
import { track } from '@/lib/insights'
import { allow } from '@/lib/rate-limit'
import { getOwnedEvent, getSession } from '@/lib/session'

/** Opens a new game room and sends the host to its TV screen. */
export async function startRoom(formData: FormData) {
  // The page of one game sends its kind, so the room opens with that game picked.
  const page = GAME_PAGES.find((g) => g.kind && g.kind === formData.get('kind'))
  const back = page ? `/games/${page.slug}` : '/games'
  const session = await getSession()
  if (!session?.user) redirect(`/sign-up?next=${back}`)
  const user = session.user
  if (!(await allow([`games:room:${user.id}`, 30, 3600]))) redirect('/games?slow=1')

  const eventId = String(formData.get('eventId') ?? '')
  const event = eventId ? await getOwnedEvent(eventId, user.id) : null
  const room = await createRoom(user.id, event?.id ?? null, event?.title ?? null, page?.kind)
  await track('game_room', { userId: user.id }).catch(() => {})
  redirect(`/games/tv/${room.code}`)
}
