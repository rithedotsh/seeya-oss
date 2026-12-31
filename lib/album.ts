import { createHash, timingSafeEqual } from 'node:crypto'
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { del, get, head } from '@vercel/blob'
import { and, desc, eq, ne, or } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { db, pool } from '@/lib/db'
import { albumItems, albums, albumSlideshows, type AlbumItemRow, type AlbumRow } from '@/lib/db/schema'
import { fileKey } from '@/lib/album-media'
import { makeToken } from '@/lib/form'
import { features } from '@/lib/features'
import { getSession } from '@/lib/session'

export const MAX_ALBUM_ITEMS = 3000
export const MAX_PHOTO_BYTES = 60 * 1024 * 1024
export const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024
export const MAX_PREVIEW_BYTES = 8 * 1024 * 1024

// This repo has no migration step, so the album tables create themselves the
// first time any album code runs. Every statement is idempotent.
const DDL = `
create table if not exists albums (
  "id" uuid primary key default gen_random_uuid(),
  "userId" text not null,
  "eventId" uuid not null unique,
  "token" text not null unique,
  "pin" text not null,
  "accessKey" text not null,
  "enabled" boolean not null default true,
  "uploadsOpen" boolean not null default true,
  "approval" boolean not null default false,
  "createdAt" timestamptz not null default now()
);
create table if not exists album_items (
  "id" uuid primary key default gen_random_uuid(),
  "albumId" uuid not null,
  "kind" text not null,
  "status" text not null default 'uploading',
  "ownerKey" text not null,
  "byHost" boolean not null default false,
  "uploaderName" text not null default '',
  "caption" text not null default '',
  "fileName" text not null default '',
  "contentType" text not null,
  "bytes" double precision not null default 0,
  "origPath" text not null,
  "viewPath" text,
  "thumbPath" text,
  "w" integer not null default 1200,
  "h" integer not null default 1200,
  "duration" real,
  "createdAt" timestamptz not null default now()
);
create index if not exists album_items_album on album_items ("albumId", "createdAt");
create table if not exists album_tries (
  "albumId" uuid not null,
  "ipKey" text not null,
  "fails" integer not null default 0,
  "since" timestamptz not null default now(),
  primary key ("albumId", "ipKey")
);
create table if not exists album_slideshows (
  "albumId" uuid primary key,
  "itemIds" jsonb not null default '[]'::jsonb,
  "updatedAt" timestamptz not null default now()
);
`

let ready: Promise<void> | null = null
export function ensureAlbumTables() {
  ready ??= pool
    .query(DDL)
    .then(() => undefined)
    .catch((error) => {
      ready = null
      throw error
    })
  return ready
}

/** 24 url-safe characters: far too many to guess. */
export const newAlbumToken = () => makeToken(18)

/** A friendly default password, like "party-4821". The host can change it. */
export function defaultPin() {
  const n = createHash('sha256').update(makeToken(8)).digest().readUInt32BE(0) % 9000
  return `party${1000 + n}`
}

export function cleanPin(pin: string) {
  return pin.trim().slice(0, 40)
}

export function samePin(a: string, b: string) {
  const x = Buffer.from(a.trim().toLowerCase())
  const y = Buffer.from(b.trim().toLowerCase())
  return x.length === y.length && timingSafeEqual(x, y)
}

export async function getOrCreateAlbum(eventId: string, userId: string) {
  await ensureAlbumTables()
  const [existing] = await db.select().from(albums).where(eq(albums.eventId, eventId)).limit(1)
  if (existing) return existing
  await db
    .insert(albums)
    .values({ eventId, userId, token: newAlbumToken(), pin: defaultPin(), accessKey: makeToken(18) })
    .onConflictDoNothing()
  const [album] = await db.select().from(albums).where(eq(albums.eventId, eventId)).limit(1)
  return album
}

export async function findAlbum(token: string) {
  if (!features.album) return null
  if (!/^[\w-]{20,40}$/.test(token)) return null
  await ensureAlbumTables()
  const [album] = await db.select().from(albums).where(eq(albums.token, token)).limit(1)
  return album ?? null
}

/** The photo ids picked for the TV slideshow, in play order. Empty when the host hasn't picked any. */
export async function slideshowIds(albumId: string) {
  await ensureAlbumTables()
  const [row] = await db.select().from(albumSlideshows).where(eq(albumSlideshows.albumId, albumId)).limit(1)
  return row?.itemIds ?? []
}

// --- Who is looking --------------------------------------------------------

export const accessCookie = (album: Pick<AlbumRow, 'id'>) => `album_${album.id.replace(/-/g, '')}`
export const deviceCookie = 'album_device'

export const hashKey = (v: string) => createHash('sha256').update(v).digest('base64url')

export type Viewer = { canView: boolean; isHost: boolean; ownerKey: string | null }

/**
 * The host (signed in, owns the party) always gets in, even with the link switched off.
 * Guests need the link switched on and a cookie from typing the password.
 */
export async function viewerOf(album: AlbumRow): Promise<Viewer> {
  const session = await getSession().catch(() => null)
  const jar = await cookies()
  const device = jar.get(deviceCookie)?.value
  const isHost = session?.user?.id === album.userId
  const ownerKey = isHost ? `host:${album.userId}` : device ? hashKey(device) : null
  if (isHost) return { canView: true, isHost, ownerKey }
  const key = jar.get(accessCookie(album))?.value
  const unlocked = !!key && key.length === album.accessKey.length && timingSafeEqual(Buffer.from(key), Buffer.from(album.accessKey))
  return { canView: album.enabled && unlocked, isHost: false, ownerKey: unlocked ? ownerKey : null }
}

export function canEdit(item: Pick<AlbumItemRow, 'ownerKey'>, viewer: Viewer) {
  return viewer.isHost || (!!viewer.ownerKey && item.ownerKey === viewer.ownerKey)
}

// --- What they see ---------------------------------------------------------

export type AlbumMedia = {
  id: string
  kind: 'photo' | 'video'
  pending: boolean
  mine: boolean
  canEdit: boolean
  name: string
  caption: string
  w: number
  h: number
  duration: number | null
  thumb: string
  view: string
  download: string
  createdAt: string
  /** Only on the viewer's own uploads, so the same photo isn't sent twice. */
  fileKey?: string
}

/** Everyone sees live items. Uploaders also see their own items waiting for the host, and the host sees all. */
export async function visibleItems(album: AlbumRow, viewer: Viewer) {
  const where = viewer.isHost
    ? and(eq(albumItems.albumId, album.id), ne(albumItems.status, 'uploading'))
    : and(
        eq(albumItems.albumId, album.id),
        viewer.ownerKey
          ? or(
              eq(albumItems.status, 'live'),
              and(eq(albumItems.status, 'pending'), eq(albumItems.ownerKey, viewer.ownerKey)),
            )
          : eq(albumItems.status, 'live'),
      )
  return db.select().from(albumItems).where(where).orderBy(desc(albumItems.createdAt)).limit(MAX_ALBUM_ITEMS)
}

export function toMedia(album: AlbumRow, item: AlbumItemRow, viewer: Viewer): AlbumMedia {
  const base = `/api/album/${album.token}/m/${item.id}`
  const mine = !!viewer.ownerKey && item.ownerKey === viewer.ownerKey
  return {
    id: item.id,
    kind: item.kind === 'video' ? 'video' : 'photo',
    pending: item.status === 'pending',
    mine,
    canEdit: canEdit(item, viewer),
    name: item.uploaderName,
    caption: item.caption,
    w: item.w,
    h: item.h,
    duration: item.duration,
    thumb: item.thumbPath ? `${base}/thumb` : item.kind === 'photo' ? `${base}/view` : '',
    view: item.kind === 'video' ? `${base}/orig` : item.viewPath ? `${base}/view` : `${base}/orig`,
    download: `${base}/orig?dl=1`,
    createdAt: item.createdAt.toISOString(),
    ...(mine ? { fileKey: fileKey(item.fileName, item.bytes) } : {}),
  }
}

export function cleanText(v: unknown, max: number) {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : ''
}

/** "IMG_2041.jpg" stays readable inside the zip, without path tricks. */
export function safeFileName(name: string, fallback: string) {
  const cleaned = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').trim().slice(-120)
  return cleaned || fallback
}

// --- Password tries ----------------------------------------------------------

const TRY_WINDOW_MIN = 15
const MAX_FAILS = 8

// Which client IP to count failed tries against. On Vercel the platform sets X-Forwarded-For.
// Elsewhere, a reverse proxy (Caddy, nginx) appends the real client IP as the last entry, so we
// use the right-most value: anything earlier in the header could be typed by the client.
export function ipKeyOf(request: Request) {
  const hops = (request.headers.get('x-forwarded-for') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  const ip = (process.env.VERCEL ? hops[0] : hops.at(-1)) || request.headers.get('x-real-ip') || 'unknown'
  return hashKey(ip)
}

/** True when this device has typed a wrong password too many times lately. */
export async function tooManyTries(albumId: string, ipKey: string) {
  const { rows } = await pool.query(
    `select "fails" from album_tries where "albumId" = $1 and "ipKey" = $2 and "since" > now() - interval '${TRY_WINDOW_MIN} minutes'`,
    [albumId, ipKey],
  )
  return (rows[0]?.fails ?? 0) >= MAX_FAILS
}

export async function noteFail(albumId: string, ipKey: string) {
  await pool.query(
    `insert into album_tries ("albumId", "ipKey", "fails", "since") values ($1, $2, 1, now())
     on conflict ("albumId", "ipKey") do update set
       "fails" = case when album_tries."since" > now() - interval '${TRY_WINDOW_MIN} minutes' then album_tries."fails" + 1 else 1 end,
       "since" = case when album_tries."since" > now() - interval '${TRY_WINDOW_MIN} minutes' then album_tries."since" else now() end`,
    [albumId, ipKey],
  )
}

export async function clearFails(albumId: string, ipKey: string) {
  await pool.query(`delete from album_tries where "albumId" = $1 and "ipKey" = $2`, [albumId, ipKey])
}

// --- File storage --------------------------------------------------------------
// Files live in the private Blob store. Running locally without a Blob token,
// they go to .album-local/ instead so the whole flow can be tried offline.
// Self-hosted (Docker): set ALBUM_LOCAL_FILES=1 and ALBUM_LOCAL_DIR to a mounted volume.

export const localStorageMode = () =>
  !process.env.BLOB_READ_WRITE_TOKEN && (process.env.NODE_ENV === 'development' || process.env.ALBUM_LOCAL_FILES === '1')
const LOCAL_ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.ALBUM_LOCAL_DIR || path.join(process.cwd(), '.album-local'))

function localFile(pathname: string) {
  const file = path.join(/*turbopackIgnore: true*/ LOCAL_ROOT, pathname)
  if (!file.startsWith(LOCAL_ROOT + path.sep)) throw new Error('Bad path')
  return file
}

export async function writeLocal(pathname: string, body: ArrayBuffer, contentType: string) {
  const file = localFile(pathname)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, Buffer.from(body))
  await writeFile(`${file}.type`, contentType)
}

/** Size of a stored file, or null when it is not there. */
export async function storedSize(pathname: string) {
  if (localStorageMode()) {
    try {
      return (await stat(localFile(pathname))).size
    } catch {
      return null
    }
  }
  try {
    return (await head(pathname)).size
  } catch {
    return null
  }
}

export async function removeFiles(paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p)
  if (!list.length) return
  if (localStorageMode()) {
    await Promise.all(list.map((p) => rm(localFile(p), { force: true }).catch(() => undefined)))
    return
  }
  await del(list).catch((error) => console.error('Album blob delete failed:', error))
}

/** Opens a stored file as a web stream, for the zip download. */
export async function openFile(pathname: string): Promise<ReadableStream<Uint8Array> | null> {
  if (localStorageMode()) {
    try {
      const buf = await readFile(localFile(pathname))
      return new Blob([buf]).stream()
    } catch {
      return null
    }
  }
  const result = await get(pathname, { access: 'private' })
  return result?.statusCode === 200 ? result.stream : null
}

/**
 * Streams a file to the browser. Passes Range through so videos can seek and
 * so iPhones (which only play video with range support) can play them.
 */
export async function sendFile(pathname: string, request: Request, opts: { download?: string; type?: string } = {}) {
  const range = request.headers.get('range')
  const disposition: Record<string, string> = opts.download
    ? { 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(opts.download)}` }
    : {}
  // Paths are random and never reused, so the browser can keep files for a while.
  const cache: Record<string, string> = { 'Cache-Control': 'private, max-age=86400, immutable', 'Accept-Ranges': 'bytes', ...disposition }

  if (localStorageMode()) {
    try {
      const file = localFile(pathname)
      const buf = await readFile(file)
      const type = opts.type ?? (await readFile(`${file}.type`, 'utf8').catch(() => 'application/octet-stream'))
      const m = range?.match(/bytes=(\d*)-(\d*)/)
      if (m && (m[1] || m[2])) {
        const start = m[1] ? Number(m[1]) : Math.max(0, buf.length - Number(m[2]))
        const end = m[1] && m[2] ? Math.min(Number(m[2]), buf.length - 1) : buf.length - 1
        return new NextResponse(new Uint8Array(buf.subarray(start, end + 1)), {
          status: 206,
          headers: {
            ...cache,
            'Content-Type': type,
            'Content-Range': `bytes ${start}-${end}/${buf.length}`,
            'Content-Length': String(end - start + 1),
          },
        })
      }
      return new NextResponse(new Uint8Array(buf), {
        headers: { ...cache, 'Content-Type': type, 'Content-Length': String(buf.length) },
      })
    } catch {
      return new NextResponse('Not found', { status: 404 })
    }
  }

  try {
    const result = await get(pathname, {
      access: 'private',
      headers: range ? { range } : undefined,
      ifNoneMatch: range ? undefined : (request.headers.get('if-none-match') ?? undefined),
    })
    if (!result) return new NextResponse('Not found', { status: 404 })
    const pass: Record<string, string> = { ETag: result.blob.etag, ...cache }
    if (result.statusCode === 304) return new NextResponse(null, { status: 304, headers: pass })
    for (const h of ['content-range', 'content-length']) {
      const v = result.headers.get(h)
      if (v) pass[h] = v
    }
    const partial = !!result.headers.get('content-range')
    return new NextResponse(result.stream, {
      status: partial ? 206 : 200,
      headers: { ...pass, 'Content-Type': opts.type ?? result.blob.contentType },
    })
  } catch (error) {
    console.error('Album file delivery failed:', error)
    return new NextResponse('Unavailable', { status: 502 })
  }
}

// --- Route helpers -------------------------------------------------------------

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Loads the album behind a link and who is asking. Returns a ready error response when they can't get in. */
export async function openAlbum(token: string) {
  const album = await findAlbum(token)
  if (!album) return { error: json({ error: 'This album link is not valid.' }, 404) } as const
  const viewer = await viewerOf(album)
  if (!album.enabled && !viewer.isHost) return { error: json({ error: 'This album is closed.' }, 404) } as const
  if (!viewer.canView) return { error: json({ error: 'Type the album password first.', locked: true }, 401) } as const
  return { album, viewer } as const
}

const TYPES: Record<string, { kind: 'photo' | 'video'; ext: string }> = {
  'image/jpeg': { kind: 'photo', ext: 'jpg' },
  'image/png': { kind: 'photo', ext: 'png' },
  'image/webp': { kind: 'photo', ext: 'webp' },
  'image/gif': { kind: 'photo', ext: 'gif' },
  'image/heic': { kind: 'photo', ext: 'heic' },
  'image/heif': { kind: 'photo', ext: 'heif' },
  'image/avif': { kind: 'photo', ext: 'avif' },
  'video/mp4': { kind: 'video', ext: 'mp4' },
  'video/quicktime': { kind: 'video', ext: 'mov' },
  'video/webm': { kind: 'video', ext: 'webm' },
  'video/3gpp': { kind: 'video', ext: '3gp' },
  'video/x-m4v': { kind: 'video', ext: 'm4v' },
}
const BY_EXT: Record<string, string> = Object.fromEntries(Object.entries(TYPES).map(([t, v]) => [v.ext, t]))
BY_EXT.jpeg = 'image/jpeg'

/** Works out a file's type, falling back to its extension (some Android phones send no type). */
export function mediaType(contentType: string, fileName: string) {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
  const type = TYPES[contentType] ? contentType : BY_EXT[ext]
  return type ? { contentType: type, ...TYPES[type] } : null
}

export const itemPaths = (item: Pick<AlbumItemRow, 'origPath' | 'viewPath' | 'thumbPath'>) =>
  [item.origPath, item.viewPath, item.thumbPath].filter((p): p is string => !!p)

/** The largest file allowed at each of an item's paths. */
export function maxBytesFor(item: Pick<AlbumItemRow, 'origPath' | 'kind'>, pathname: string) {
  if (pathname !== item.origPath) return MAX_PREVIEW_BYTES
  return item.kind === 'video' ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES
}

/** Splits a big album into zips of about 1.5 GB so each download finishes in one go. */
export const ZIP_PART_BYTES = 1.5 * 1024 * 1024 * 1024
export function zipParts<T extends { bytes: number }>(items: T[]) {
  const parts: T[][] = []
  let current: T[] = []
  let size = 0
  for (const item of items) {
    if (current.length && size + item.bytes > ZIP_PART_BYTES) {
      parts.push(current)
      current = []
      size = 0
    }
    current.push(item)
    size += item.bytes
  }
  if (current.length) parts.push(current)
  return parts
}
