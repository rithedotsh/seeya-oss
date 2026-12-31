import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { encode as jpegEncode } from 'jpeg-js'
import { PNG } from 'pngjs'
import { formatShortDate } from '@/lib/event-utils'
import { openStoredFile } from '@/lib/storage'
import { artTheme } from '@/lib/themes'
import { themeSvg } from '@/lib/themes/draw'

// Shared by the link preview (og) and the downloadable invitation card (card).

export const INK = '#1d1a16'
export const SUN = '#ffc93c'
export const PAPER = '#fffdf8'

const DEFAULT_COVERS: Record<string, string> = {
  birthday: 'birthday.png',
  dinner: 'dinner.png',
  shower: 'shower.png',
  holiday: 'holiday.png',
  games: 'games.png',
}

const fontDir = path.join(process.cwd(), 'assets/fonts')
const fontFiles = Promise.all([
  readFile(path.join(fontDir, 'bricolage-800.ttf')),
  readFile(path.join(fontDir, 'figtree-600.ttf')),
])

export async function imageFonts() {
  const [display, body] = await fontFiles
  return [
    { name: 'Bricolage', data: display, weight: 800 as const, style: 'normal' as const },
    { name: 'Figtree', data: body, weight: 600 as const, style: 'normal' as const },
  ]
}

async function streamToBuffer(stream: ReadableStream<Uint8Array>) {
  return Buffer.from(await new Response(stream).arrayBuffer())
}

// The image renderer can only decode JPEG and PNG, so other formats fall back to the default cover.
function imageType(data: Buffer) {
  if (data[0] === 0xff && data[1] === 0xd8) return 'image/jpeg'
  if (data[0] === 0x89 && data[1] === 0x50) return 'image/png'
  return null
}

/** The event's cover as a data URL: the host's photo, the theme's drawing, or the default for its kind. */
export async function loadCover(event: { kind: string; theme: string; photos: { pathname: string }[] }) {
  const first = event.photos[0]
  if (first) {
    try {
      const stream = await openStoredFile(first.pathname)
      if (stream) {
        const data = await streamToBuffer(stream)
        const type = imageType(data)
        if (type) return `data:${type};base64,${data.toString('base64')}`
      }
    } catch (error) {
      console.error('Cover fetch failed:', error)
    }
  }
  const art = artTheme(event.theme)
  if (art) return `data:image/svg+xml;base64,${Buffer.from(themeSvg(art, 800, 880)).toString('base64')}`
  const file = DEFAULT_COVERS[event.kind] ?? 'birthday.png'
  const data = await readFile(path.join(process.cwd(), 'public/covers', file))
  return `data:image/png;base64,${data.toString('base64')}`
}

export function dateParts(date: Date, timeZone: string) {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', { timeZone, ...options }).format(date)
  return {
    weekday: part({ weekday: 'short' }).toUpperCase(),
    day: part({ day: 'numeric' }),
    month: part({ month: 'short' }).toUpperCase(),
    year: part({ year: 'numeric' }),
  }
}

export function deadlineLabel(deadline: string | null, country: string | null) {
  if (!deadline) return null
  return formatShortDate(deadline, country)
}

export function clip(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** Re-encodes a rendered PNG as JPEG, which is far smaller for photo-heavy cards. */
export async function toJpeg(png: Response, quality = 82) {
  // pngjs and jpeg-js are pure JavaScript, so there is no native install that can fail on deploy.
  const decoded = PNG.sync.read(Buffer.from(await png.arrayBuffer()))
  return jpegEncode({ data: decoded.data, width: decoded.width, height: decoded.height }, quality).data
}
