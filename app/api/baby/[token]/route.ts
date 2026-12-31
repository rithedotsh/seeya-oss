import { count, eq } from 'drizzle-orm'
import { after, type NextRequest, NextResponse } from 'next/server'
import { onUpload } from '@/lib/watch'
import { cleanName, findGame, MAX_BABY_PHOTO_BYTES, MAX_BABY_PHOTOS } from '@/lib/baby'
import { db } from '@/lib/db'
import { babyPhotos } from '@/lib/db/schema'
import { makeToken } from '@/lib/form'
import { putFile } from '@/lib/storage'
import { looksLikeMedia } from '@/lib/album'
import { allow, currentIpKey } from '@/lib/rate-limit'

const TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

// Guests post their baby photo here from the upload link. No login: the link's token is the key.
export async function POST(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params
  const game = await findGame('upload', token)
  if (!game) return NextResponse.json({ error: 'This link is not valid.' }, { status: 404 })
  if (!game.uploadsOpen)
    return NextResponse.json({ error: 'Photo collection is closed. Thank you!' }, { status: 400 })

  // A whole family may share one Wi-Fi, so this only stops scripted floods.
  if (!(await allow([`baby:up:${game.id}:${await currentIpKey(request.headers)}`, 150, 3600])))
    return NextResponse.json({ error: 'Too many photos from your network. Try again in a while.' }, { status: 429 })

  const form = await request.formData()
  const name = cleanName(typeof form.get('name') === 'string' ? (form.get('name') as string) : '')
  const file = form.get('file')
  if (!name) return NextResponse.json({ error: 'Add your name first.' }, { status: 400 })
  if (!(file instanceof File) || !TYPES[file.type])
    return NextResponse.json({ error: 'Use a JPG, PNG or WebP photo.' }, { status: 400 })
  if (file.size > MAX_BABY_PHOTO_BYTES)
    return NextResponse.json({ error: 'That photo is too large.' }, { status: 400 })

  const start = new Uint8Array(await file.slice(0, 32).arrayBuffer())
  if (!looksLikeMedia(start, 'photo'))
    return NextResponse.json({ error: 'Use a JPG, PNG or WebP photo.' }, { status: 400 })

  const [{ n }] = await db.select({ n: count() }).from(babyPhotos).where(eq(babyPhotos.gameId, game.id))
  if (n >= MAX_BABY_PHOTOS)
    return NextResponse.json({ error: 'We have all the photos we can take. Thank you!' }, { status: 400 })

  const w = Math.min(Math.max(Number(form.get('w')) || 1200, 1), 10000)
  const h = Math.min(Math.max(Number(form.get('h')) || 1200, 1), 10000)
  try {
    // The file name is random so the stored path says nothing about who is in the photo.
    const pathname = await putFile(`baby/${game.id}/${makeToken(12)}.${TYPES[file.type]}`, file, file.type)
    await db
      .insert(babyPhotos)
      .values({ gameId: game.id, name, pathname, w, h, sortKey: Math.random() })
    after(() => onUpload('baby_upload', game.eventId, { headers: request.headers, bytes: file.size }))
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Baby photo upload failed:', error)
    return NextResponse.json({ error: 'Upload failed. Try again.' }, { status: 500 })
  }
}
