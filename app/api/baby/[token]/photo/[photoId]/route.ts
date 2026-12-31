import { and, eq } from 'drizzle-orm'
import { type NextRequest, NextResponse } from 'next/server'
import { findGame, sendPhoto } from '@/lib/baby'
import { db } from '@/lib/db'
import { babyPhotos } from '@/lib/db/schema'
import { UUID } from '@/lib/form'

// Players see only photos the host put in the game, by the play link's token.
export async function GET(request: NextRequest, ctx: { params: Promise<{ token: string; photoId: string }> }) {
  const { token, photoId } = await ctx.params
  if (!UUID.test(photoId)) return new NextResponse('Not found', { status: 404 })
  const game = await findGame('play', token)
  if (!game) return new NextResponse('Not found', { status: 404 })
  const [photo] = await db
    .select({ pathname: babyPhotos.pathname })
    .from(babyPhotos)
    .where(
      and(
        eq(babyPhotos.id, photoId),
        eq(babyPhotos.gameId, game.id),
        eq(babyPhotos.status, 'approved'),
        eq(babyPhotos.selected, true),
      ),
    )
    .limit(1)
  if (!photo) return new NextResponse('Not found', { status: 404 })
  return sendPhoto(photo.pathname, request)
}
