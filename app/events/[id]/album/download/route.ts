import { and, asc, eq, ne } from 'drizzle-orm'
import { downloadZip, predictLength } from 'client-zip'
import { type NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { ensureAlbumTables, openFile, safeFileName, zipParts } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems, albums, events } from '@/lib/db/schema'
import { UUID } from '@/lib/form'

export const maxDuration = 300

// Host-only: every original photo and video as one zip (or a few, for a big album).
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user || !UUID.test(id)) return new NextResponse('Not found', { status: 404 })
  await ensureAlbumTables()
  const [row] = await db
    .select({ album: albums, title: events.title })
    .from(albums)
    .innerJoin(events, eq(events.id, albums.eventId))
    .where(and(eq(albums.eventId, id), eq(albums.userId, session.user.id)))
    .limit(1)
  if (!row) return new NextResponse('Not found', { status: 404 })

  const items = await db
    .select()
    .from(albumItems)
    .where(and(eq(albumItems.albumId, row.album.id), ne(albumItems.status, 'uploading')))
    .orderBy(asc(albumItems.createdAt))
  const parts = zipParts(items)
  const part = Math.max(1, Math.min(parts.length, Number(request.nextUrl.searchParams.get('part')) || 1))
  const chosen = parts[part - 1] ?? []

  const used = new Set<string>()
  const files = chosen.map((item, i) => {
    const who = safeFileName(item.uploaderName, 'Guest').slice(0, 40)
    let name = `${String(i + 1).padStart(3, '0')} ${who} - ${safeFileName(item.fileName, `${item.kind}-${i + 1}`)}`
    while (used.has(name.toLowerCase())) name = name.replace(/(\.[^.]+)?$/, ' (2)$1')
    used.add(name.toLowerCase())
    return { item, name, size: item.bytes, lastModified: item.createdAt }
  })

  async function* inputs() {
    for (const f of files) {
      const stream = await openFile(f.item.origPath)
      if (stream) yield { input: stream, name: f.name, lastModified: f.lastModified, size: f.size }
      else console.error('Album zip: missing file', f.item.origPath)
    }
  }

  const base = safeFileName(row.title, 'Party').replace(/\s+/g, ' ')
  const zipName = parts.length > 1 ? `${base} album (part ${part} of ${parts.length}).zip` : `${base} album.zip`
  const response = downloadZip(inputs(), {
    length: predictLength(files.map((f) => ({ name: f.name, size: f.size, lastModified: f.lastModified }))),
  })
  const headers = new Headers(response.headers)
  headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(zipName)}`)
  headers.set('Cache-Control', 'no-store')
  return new NextResponse(response.body, { headers })
}
