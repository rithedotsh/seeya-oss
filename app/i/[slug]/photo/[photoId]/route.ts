import { get } from '@vercel/blob'
import { eq } from 'drizzle-orm'
import { type NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { events } from '@/lib/db/schema'

// Photos live in a private store. Anyone holding the invite link can see them,
// so access is gated by the unguessable slug plus membership in the event's list.
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ slug: string; photoId: string }> },
) {
  const { slug, photoId } = await ctx.params
  const [event] = await db
    .select({ photos: events.photos, status: events.status })
    .from(events)
    .where(eq(events.slug, slug))
    .limit(1)
  const photo = event && event.status !== 'archived' && event.photos.find((p) => p.id === photoId)
  if (!photo) return new NextResponse('Not found', { status: 404 })

  try {
    const result = await get(photo.pathname, {
      access: 'private',
      ifNoneMatch: request.headers.get('if-none-match') ?? undefined,
    })
    if (!result) return new NextResponse('Not found', { status: 404 })
    const headers = {
      ETag: result.blob.etag,
      'Cache-Control': 'private, max-age=300, must-revalidate',
    }
    if (result.statusCode === 304) return new NextResponse(null, { status: 304, headers })
    return new NextResponse(result.stream, {
      headers: { ...headers, 'Content-Type': result.blob.contentType },
    })
  } catch (error) {
    console.error('Photo delivery failed:', error)
    return new NextResponse('Unavailable', { status: 502 })
  }
}
