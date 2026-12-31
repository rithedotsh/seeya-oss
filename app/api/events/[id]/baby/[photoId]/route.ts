import { features } from '@/lib/features'
import { and, eq } from 'drizzle-orm'
import { type NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { ensureBabyTables, sendPhoto } from '@/lib/baby'
import { db } from '@/lib/db'
import { babyGames, babyPhotos } from '@/lib/db/schema'
import { UUID } from '@/lib/form'

// The host sees every uploaded photo, including ones waiting for review.
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string; photoId: string }> }) {
  const { id, photoId } = await ctx.params
  if (!features.games) return new NextResponse('Not found', { status: 404 })
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user || !UUID.test(id) || !UUID.test(photoId))
    return new NextResponse('Not found', { status: 404 })
  await ensureBabyTables()
  const [row] = await db
    .select({ pathname: babyPhotos.pathname })
    .from(babyPhotos)
    .innerJoin(babyGames, eq(babyGames.id, babyPhotos.gameId))
    .where(
      and(eq(babyPhotos.id, photoId), eq(babyGames.eventId, id), eq(babyGames.userId, session.user.id)),
    )
    .limit(1)
  if (!row) return new NextResponse('Not found', { status: 404 })
  return sendPhoto(row.pathname, request)
}
