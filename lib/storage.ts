import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { del as blobDel, get as blobGet, head as blobHead, put as blobPut } from '@vercel/blob'
import { AwsClient } from 'aws4fetch'
import { NextResponse } from 'next/server'

// --- Where files live ------------------------------------------------------------
// Every uploaded file (album photos and videos, invite cover photos, baby game photos) goes
// through this one module. Pick a driver with STORAGE_DRIVER, or let it choose:
//
//   blob   Vercel Blob, when BLOB_READ_WRITE_TOKEN is set (what seeya.events uses)
//   s3     Any S3-compatible store (AWS S3, Cloudflare R2, MinIO, Backblaze B2), when S3_BUCKET is set
//   local  This server's disk, in STORAGE_DIR (Docker mounts a volume there). The default.
//
// Files are private in every driver: the app checks who is asking and streams them itself.

export type StorageDriver = 'blob' | 's3' | 'local'

export function storageDriver(): StorageDriver {
  const set = process.env.STORAGE_DRIVER?.trim().toLowerCase()
  if (set === 'blob' || set === 's3' || set === 'local') return set
  if (process.env.BLOB_READ_WRITE_TOKEN) return 'blob'
  if (process.env.S3_BUCKET) return 's3'
  return 'local'
}

type Body = Blob | ArrayBuffer | Uint8Array

export type StoredFile = {
  status: 200 | 206 | 304
  /** Empty for 304. */
  stream: ReadableStream<Uint8Array> | null
  contentType: string
  etag?: string
  /** Content-Length and Content-Range, passed on to the browser as they are. */
  headers: Record<string, string>
}

// --- Local disk ------------------------------------------------------------------

// ALBUM_LOCAL_DIR is the older name, still read so existing installs keep their files.
const LOCAL_ROOT = path.resolve(
  /*turbopackIgnore: true*/ process.env.STORAGE_DIR || process.env.ALBUM_LOCAL_DIR || path.join(process.cwd(), '.album-local'),
)

function localFile(pathname: string) {
  const file = path.join(/*turbopackIgnore: true*/ LOCAL_ROOT, pathname)
  if (!file.startsWith(LOCAL_ROOT + path.sep)) throw new Error('Bad path')
  return file
}

async function localType(file: string) {
  return readFile(`${file}.type`, 'utf8').catch(() => 'application/octet-stream')
}

class TooBig extends Error {}

/**
 * Streams a request body to disk without holding it in memory, and stops once it passes
 * maxBytes. Writes to a temporary name first so a half-finished upload is never served.
 */
export async function writeLocalStream(
  pathname: string,
  body: ReadableStream<Uint8Array>,
  contentType: string,
  maxBytes: number,
) {
  const file = localFile(pathname)
  await mkdir(path.dirname(file), { recursive: true })
  const temp = `${file}.part`
  let seen = 0
  const limit = new Transform({
    transform(chunk: Buffer, _enc, done) {
      seen += chunk.length
      if (seen > maxBytes) done(new TooBig('Too big'))
      else done(null, chunk)
    },
  })
  try {
    await pipeline(Readable.fromWeb(body as import('node:stream/web').ReadableStream), limit, createWriteStream(temp))
    await writeFile(`${file}.type`, contentType)
    await rename(temp, file)
    return { ok: true as const, bytes: seen }
  } catch (error) {
    await rm(temp, { force: true }).catch(() => undefined)
    if (error instanceof TooBig) return { ok: false as const, reason: 'too-big' as const }
    throw error
  }
}

function parseRange(range: string | null, size: number) {
  const m = range?.match(/^bytes=(\d*)-(\d*)$/)
  if (!m || (!m[1] && !m[2])) return null
  let start: number
  let end: number
  if (!m[1]) {
    start = Math.max(0, size - Number(m[2]))
    end = size - 1
  } else {
    start = Number(m[1])
    end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1
  }
  if (start > end || start >= size) return 'unsatisfiable' as const
  return { start, end }
}

const localEtag = (info: { size: number; mtimeMs: number }) =>
  `"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`

async function localRead(pathname: string, opts: ReadOpts): Promise<StoredFile | 'range' | null> {
  const file = localFile(pathname)
  let info
  try {
    info = await stat(file)
  } catch {
    return null
  }
  const contentType = await localType(file)
  const etag = localEtag(info)
  if (!opts.range && opts.ifNoneMatch === etag) return { status: 304, stream: null, contentType, etag, headers: {} }
  const r = parseRange(opts.range ?? null, info.size)
  if (r === 'unsatisfiable') return 'range'
  const toWeb = (s: ReturnType<typeof createReadStream>) => Readable.toWeb(s) as ReadableStream<Uint8Array>
  if (r) {
    return {
      status: 206,
      stream: toWeb(createReadStream(file, { start: r.start, end: r.end })),
      contentType,
      etag,
      headers: { 'Content-Range': `bytes ${r.start}-${r.end}/${info.size}`, 'Content-Length': String(r.end - r.start + 1) },
    }
  }
  return { status: 200, stream: toWeb(createReadStream(file)), contentType, etag, headers: { 'Content-Length': String(info.size) } }
}

// --- S3-compatible ---------------------------------------------------------------

let s3Client: AwsClient | null = null
function s3() {
  if (!s3Client) {
    const accessKeyId = process.env.S3_ACCESS_KEY_ID
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY
    if (!process.env.S3_BUCKET || !accessKeyId || !secretAccessKey)
      throw new Error('S3 storage needs S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY')
    s3Client = new AwsClient({ accessKeyId, secretAccessKey, service: 's3', region: process.env.S3_REGION || 'auto' })
  }
  return s3Client
}

/** The object's URL. Path style (endpoint/bucket/key) works with every S3-compatible store. */
function s3Url(pathname: string) {
  const bucket = process.env.S3_BUCKET!
  const key = pathname.split('/').map(encodeURIComponent).join('/')
  const endpoint = process.env.S3_ENDPOINT?.replace(/\/+$/, '')
  if (endpoint) return `${endpoint}/${bucket}/${key}`
  const region = process.env.S3_REGION || 'us-east-1'
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`
}

async function s3Read(pathname: string, opts: ReadOpts): Promise<StoredFile | 'range' | null> {
  const headers: Record<string, string> = {}
  if (opts.range) headers.Range = opts.range
  else if (opts.ifNoneMatch) headers['If-None-Match'] = opts.ifNoneMatch
  const res = await s3().fetch(s3Url(pathname), { headers })
  if (res.status === 404 || res.status === 403) return null
  if (res.status === 416) return 'range'
  const contentType = res.headers.get('content-type') ?? 'application/octet-stream'
  const etag = res.headers.get('etag') ?? undefined
  if (res.status === 304) return { status: 304, stream: null, contentType, etag, headers: {} }
  if (!res.ok) throw new Error(`S3 read failed: ${res.status}`)
  const pass: Record<string, string> = {}
  for (const [h, name] of [['content-length', 'Content-Length'], ['content-range', 'Content-Range']]) {
    const v = res.headers.get(h)
    if (v) pass[name] = v
  }
  return { status: res.status === 206 ? 206 : 200, stream: res.body, contentType, etag, headers: pass }
}

/**
 * A signed URL the browser can PUT one file to, straight to the bucket, so big videos
 * don't pass through the app server. The bucket needs a CORS rule allowing PUT from SITE_URL.
 */
export async function presignedPut(pathname: string, contentType: string, expiresSeconds = 2 * 60 * 60) {
  const url = new URL(s3Url(pathname))
  url.searchParams.set('X-Amz-Expires', String(expiresSeconds))
  const signed = await s3().sign(url.toString(), {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    aws: { signQuery: true, allHeaders: true },
  })
  return signed.url
}

// --- One interface for all three ------------------------------------------------

type ReadOpts = { range?: string | null; ifNoneMatch?: string | null }

/** Saves a file and returns the pathname to keep in the database. */
export async function putFile(pathname: string, body: Body, contentType: string): Promise<string> {
  const driver = storageDriver()
  if (driver === 'blob') {
    const blob = await blobPut(pathname, body as Blob, { access: 'private', contentType })
    return blob.pathname
  }
  const bytes = body instanceof Blob ? new Uint8Array(await body.arrayBuffer()) : new Uint8Array(body as ArrayBuffer)
  if (driver === 's3') {
    const res = await s3().fetch(s3Url(pathname), {
      method: 'PUT',
      body: bytes,
      headers: { 'Content-Type': contentType, 'Content-Length': String(bytes.byteLength) },
    })
    if (!res.ok) throw new Error(`S3 upload failed: ${res.status}`)
    return pathname
  }
  const file = localFile(pathname)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(`${file}.part`, bytes)
  await writeFile(`${file}.type`, contentType)
  await rename(`${file}.part`, file)
  return pathname
}

/** Opens a stored file. Null when it isn't there; 'range' when the asked-for range is past the end. */
export async function readStoredFile(pathname: string, opts: ReadOpts = {}): Promise<StoredFile | 'range' | null> {
  const driver = storageDriver()
  if (driver === 'local') return localRead(pathname, opts)
  if (driver === 's3') return s3Read(pathname, opts)
  const result = await blobGet(pathname, {
    access: 'private',
    headers: opts.range ? { range: opts.range } : undefined,
    ifNoneMatch: opts.range ? undefined : (opts.ifNoneMatch ?? undefined),
  })
  if (!result) return null
  const etag = result.blob.etag
  if (result.statusCode === 304) return { status: 304, stream: null, contentType: result.blob.contentType ?? 'application/octet-stream', etag, headers: {} }
  const pass: Record<string, string> = {}
  for (const [h, name] of [['content-length', 'Content-Length'], ['content-range', 'Content-Range']]) {
    const v = result.headers.get(h)
    if (v) pass[name] = v
  }
  return {
    status: pass['Content-Range'] ? 206 : 200,
    stream: result.stream,
    contentType: result.blob.contentType ?? 'application/octet-stream',
    etag,
    headers: pass,
  }
}

/** The whole file as a stream (for zips and previews), or null when it isn't there. */
export async function openStoredFile(pathname: string): Promise<ReadableStream<Uint8Array> | null> {
  try {
    const f = await readStoredFile(pathname)
    return f && f !== 'range' ? f.stream : null
  } catch (error) {
    console.error('Storage read failed:', pathname, error)
    return null
  }
}

/** Size and ETag of a stored file, or null when it is not there. */
export async function storedFileInfo(pathname: string): Promise<{ size: number; etag: string | null } | null> {
  const driver = storageDriver()
  try {
    if (driver === 'local') {
      const info = await stat(localFile(pathname))
      return { size: info.size, etag: localEtag(info) }
    }
    if (driver === 's3') {
      const res = await s3().fetch(s3Url(pathname), { method: 'HEAD' })
      if (!res.ok) return null
      return { size: Number(res.headers.get('content-length') ?? 'NaN') || 0, etag: res.headers.get('etag') }
    }
    const info = await blobHead(pathname)
    return { size: info.size, etag: info.etag ?? null }
  } catch {
    return null
  }
}

/** Size of a stored file, or null when it is not there. */
export async function storedFileSize(pathname: string): Promise<number | null> {
  return (await storedFileInfo(pathname))?.size ?? null
}

/** The first bytes of a stored file, to check what it really is. */
export async function storedFileStart(pathname: string, bytes = 32): Promise<Uint8Array | null> {
  try {
    const file = await readStoredFile(pathname, { range: `bytes=0-${bytes - 1}` })
    if (!file || file === 'range' || !file.stream) return null
    const reader = file.stream.getReader()
    const out = new Uint8Array(bytes)
    let at = 0
    while (at < bytes) {
      const { done, value } = await reader.read()
      if (done || !value) break
      const take = value.subarray(0, bytes - at)
      out.set(take, at)
      at += take.length
    }
    reader.cancel().catch(() => {})
    return out.subarray(0, at)
  } catch (error) {
    console.error('Storage file check failed:', pathname, error)
    return null
  }
}

/** Deletes files. Never throws: a failed delete is logged and left for later. */
export async function removeStoredFiles(paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p)
  if (!list.length) return
  const driver = storageDriver()
  try {
    if (driver === 'local') {
      await Promise.all(
        list.flatMap((p) => {
          const f = localFile(p)
          return [rm(f, { force: true }), rm(`${f}.type`, { force: true })]
        }),
      )
    } else if (driver === 's3') {
      await Promise.all(
        list.map(async (p) => {
          const res = await s3().fetch(s3Url(p), { method: 'DELETE' })
          if (!res.ok && res.status !== 404) throw new Error(`S3 delete failed: ${res.status}`)
        }),
      )
    } else {
      await blobDel(list)
    }
  } catch (error) {
    console.error('Storage delete failed:', error)
  }
}

/**
 * Streams a stored file to the browser. Passes Range through so videos can seek (iPhones only
 * play video with range support) and answers If-None-Match with 304.
 */
export async function sendStoredFile(
  pathname: string,
  request: Request,
  opts: { cache: string; type?: string; download?: string; etag?: string | null },
) {
  const range = request.headers.get('range')
  const base: Record<string, string> = { 'Cache-Control': opts.cache, 'Accept-Ranges': 'bytes' }
  if (opts.download) base['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(opts.download)}`
  try {
    const file = await readStoredFile(pathname, { range, ifNoneMatch: request.headers.get('if-none-match') })
    if (!file) return new NextResponse('Not found', { status: 404 })
    if (file === 'range') return new NextResponse(null, { status: 416, headers: base })
    // Replaced after the upload finished (e.g. after the host approved it): don't serve the swap.
    if (opts.etag && file.etag && file.etag !== opts.etag) {
      file.stream?.cancel().catch(() => {})
      return new NextResponse('Not found', { status: 404 })
    }
    const headers = { ...base, ...file.headers, ...(file.etag ? { ETag: file.etag } : {}) }
    if (file.status === 304) return new NextResponse(null, { status: 304, headers })
    return new NextResponse(file.stream, {
      status: file.status,
      headers: { ...headers, 'Content-Type': opts.type ?? file.contentType },
    })
  } catch (error) {
    console.error('File delivery failed:', pathname, error)
    return new NextResponse('Unavailable', { status: 502 })
  }
}
