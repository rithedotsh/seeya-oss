import { get } from '@vercel/blob'
import { asc, eq } from 'drizzle-orm'
import { downloadZip } from 'client-zip'
import { type NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { safeFileName } from '@/lib/album'
import { ensureBabyTables, gamePhotos, scoreGuesses } from '@/lib/baby'
import { db } from '@/lib/db'
import { babyGames, babyGuesses, babyPhotos, events } from '@/lib/db/schema'
import { UUID } from '@/lib/form'

export const maxDuration = 300

const csv = (rows: (string | number)[][]) =>
  rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n') + '\n'

// Host-only, read-only backup of the baby game: every uploaded photo (any status) plus the
// names, game order, guesses and scores as CSV and JSON. Nothing is changed.
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user || !UUID.test(id)) return new NextResponse('Not found', { status: 404 })
  await ensureBabyTables()
  const [row] = await db
    .select({ game: babyGames, title: events.title })
    .from(babyGames)
    .innerJoin(events, eq(events.id, babyGames.eventId))
    .where(eq(babyGames.eventId, id))
    .limit(1)
  if (!row || row.game.userId !== session.user.id) return new NextResponse('Not found', { status: 404 })
  const { game } = row

  const [all, inGame, guesses] = await Promise.all([
    db.select().from(babyPhotos).where(eq(babyPhotos.gameId, game.id)).orderBy(asc(babyPhotos.createdAt)),
    gamePhotos(game.id),
    db.select().from(babyGuesses).where(eq(babyGuesses.gameId, game.id)).orderBy(asc(babyGuesses.createdAt)),
  ])
  const number = new Map(inGame.map((p, i) => [p.id, i + 1]))
  const { players } = scoreGuesses(inGame, guesses)

  const used = new Set<string>()
  const files = all.map((p, i) => {
    const n = number.get(p.id)
    const tag = n ? `Baby ${String(n).padStart(2, '0')}` : p.status === 'approved' ? 'not in game' : p.status
    let name = `photos/${String(i + 1).padStart(3, '0')} ${safeFileName(p.name, 'Guest').slice(0, 40)} (${tag}).jpg`
    while (used.has(name.toLowerCase())) name = name.replace(/\.jpg$/, ' (2).jpg')
    used.add(name.toLowerCase())
    return { photo: p, name, number: n ?? null }
  })

  const photosCsv = csv([
    ['file', 'name', 'baby number', 'status', 'in game', 'uploaded at'],
    ...files.map((f) => [f.name, f.photo.name, f.number ?? '', f.photo.status, f.number ? 'yes' : 'no', f.photo.createdAt.toISOString()]),
  ])
  const answersCsv = csv([
    ['player', 'score', `out of`, 'submitted at', ...inGame.map((_, i) => `Baby ${i + 1}`)],
    ...guesses.map((g) => [
      g.name,
      players.find((p) => p.id === g.id)?.score ?? 0,
      inGame.length,
      g.createdAt.toISOString(),
      ...inGame.map((p) => g.answers[p.id] ?? ''),
    ]),
  ])
  const keyCsv = csv([['baby number', 'name'], ...inGame.map((p, i) => [i + 1, p.name])])
  const json = JSON.stringify({ exportedAt: new Date().toISOString(), party: row.title, game, photos: all, guesses }, null, 2)

  async function* inputs() {
    const now = new Date()
    yield { name: 'answer key.csv', input: keyCsv, lastModified: now }
    yield { name: 'photos.csv', input: photosCsv, lastModified: now }
    yield { name: 'guesses and scores.csv', input: answersCsv, lastModified: now }
    yield { name: 'all data.json', input: json, lastModified: now }
    for (const f of files) {
      try {
        const result = await get(f.photo.pathname, { access: 'private' })
        if (result?.stream) yield { name: f.name, input: result.stream, lastModified: f.photo.createdAt }
        else console.error('Baby backup: missing file', f.photo.pathname)
      } catch (error) {
        console.error('Baby backup: read failed', f.photo.pathname, error)
      }
    }
  }

  const zipName = `${safeFileName(row.title, 'Party')} baby game backup.zip`
  const response = downloadZip(inputs())
  const headers = new Headers(response.headers)
  headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(zipName)}`)
  headers.set('Cache-Control', 'no-store')
  return new NextResponse(response.body, { headers })
}
