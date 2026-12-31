import { del, put } from '@vercel/blob'
import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { events, type EventPhoto } from '@/lib/db/schema'
import { makeToken } from '@/lib/form'
import { MAX_PHOTO_BYTES, MAX_PHOTOS } from '@/lib/invite'

const TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

async function ownedEvent(request: NextRequest, id: string) {
  const session = await auth.api.getSession({ headers: request.headers })
  if (!session?.user || !/^[0-9a-f-]{36}$/i.test(id)) return null
  const [event] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), eq(events.userId, session.user.id)))
    .limit(1)
  return event ?? null
}

function done(id: string, photos: EventPhoto[]) {
  revalidatePath(`/events/${id}`, 'layout')
  return NextResponse.json({ photos })
}

export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const event = await ownedEvent(request, id)
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (event.photos.length >= MAX_PHOTOS)
    return NextResponse.json({ error: `Up to ${MAX_PHOTOS} photos per invite.` }, { status: 400 })

  const form = await request.formData()
  const file = form.get('file')
  if (!(file instanceof File) || !TYPES[file.type])
    return NextResponse.json({ error: 'Use a JPG, PNG or WebP image.' }, { status: 400 })
  if (file.size > MAX_PHOTO_BYTES)
    return NextResponse.json({ error: 'That photo is too large.' }, { status: 400 })

  const w = Math.min(Math.max(Number(form.get('w')) || 1200, 1), 10000)
  const h = Math.min(Math.max(Number(form.get('h')) || 1200, 1), 10000)

  try {
    const blob = await put(`events/${event.id}/${makeToken(8)}.${TYPES[file.type]}`, file, {
      access: 'private',
      contentType: file.type,
    })
    const photos = [...event.photos, { id: makeToken(6), pathname: blob.pathname, w, h }]
    await db
      .update(events)
      .set({ photos, updatedAt: new Date() })
      .where(and(eq(events.id, event.id), eq(events.userId, event.userId)))
    return done(event.id, photos)
  } catch (error) {
    console.error('Photo upload failed:', error)
    return NextResponse.json({ error: 'Upload failed. Try again.' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const event = await ownedEvent(request, id)
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const body = (await request.json().catch(() => null)) as {
    order?: unknown
    focus?: { id?: unknown; y?: unknown }
  } | null
  if (body?.focus) {
    const y = Number(body.focus.y)
    if (!Number.isFinite(y)) return NextResponse.json({ error: 'Bad position' }, { status: 400 })
    const photos = event.photos.map((p) =>
      p.id === body.focus!.id ? { ...p, focusY: Math.round(Math.min(100, Math.max(0, y))) } : p,
    )
    await db
      .update(events)
      .set({ photos, updatedAt: new Date() })
      .where(and(eq(events.id, event.id), eq(events.userId, event.userId)))
    return done(event.id, photos)
  }
  const order = Array.isArray(body?.order) ? body.order.filter((x) => typeof x === 'string') : []
  const byId = new Map(event.photos.map((p) => [p.id, p]))
  const sorted = order.map((pid) => byId.get(pid)).filter((p): p is EventPhoto => !!p)
  const rest = event.photos.filter((p) => !order.includes(p.id))
  const photos = [...sorted, ...rest]
  await db
    .update(events)
    .set({ photos, updatedAt: new Date() })
    .where(and(eq(events.id, event.id), eq(events.userId, event.userId)))
  return done(event.id, photos)
}

export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params
  const event = await ownedEvent(request, id)
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const photoId = request.nextUrl.searchParams.get('photo')
  const target = event.photos.find((p) => p.id === photoId)
  if (!target) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const photos = event.photos.filter((p) => p.id !== photoId)
  await db
    .update(events)
    .set({ photos, updatedAt: new Date() })
    .where(and(eq(events.id, event.id), eq(events.userId, event.userId)))
  await del(target.pathname).catch((error) => console.error('Blob delete failed:', error))
  return done(event.id, photos)
}
