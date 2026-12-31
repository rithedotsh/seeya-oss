import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { encode as jpegEncode } from 'jpeg-js'
import { ImageResponse } from 'next/og'
import { PNG } from 'pngjs'
import { db } from '@/lib/db'
import { events } from '@/lib/db/schema'
import { accentOf, formatTimeRange } from '@/lib/event-utils'
import { NIGHT, isNight } from '@/lib/invite'
import { openStoredFile } from '@/lib/storage'

export const runtime = 'nodejs'

const WIDTH = 1200
const HEIGHT = 630
const INK = '#1d1a16'
const SUN = '#ffc93c'
const PAPER = '#fffdf8'

const TICKET_WIDTH = 700
const TICKET_HEIGHT = 470
const STUB_WIDTH = 190
const NOTCH = 46

const DEFAULT_COVERS: Record<string, string> = {
  birthday: 'birthday.png',
  dinner: 'dinner.png',
  shower: 'shower.png',
  holiday: 'holiday.png',
  games: 'games.png',
}

const fontDir = path.join(process.cwd(), 'assets/fonts')
const fonts = Promise.all([
  readFile(path.join(fontDir, 'bricolage-800.ttf')),
  readFile(path.join(fontDir, 'figtree-600.ttf')),
])

async function streamToBuffer(stream: ReadableStream<Uint8Array>) {
  return Buffer.from(await new Response(stream).arrayBuffer())
}

// The preview renderer can only decode JPEG and PNG, so other formats fall back to the default cover.
function imageType(data: Buffer) {
  if (data[0] === 0xff && data[1] === 0xd8) return 'image/jpeg'
  if (data[0] === 0x89 && data[1] === 0x50) return 'image/png'
  return null
}

async function loadCover(event: { kind: string; photos: { pathname: string }[] }) {
  const first = event.photos[0]
  if (first) {
    try {
      const stream = await openStoredFile(first.pathname)
      if (stream) {
        const data = await streamToBuffer(stream)
        const type = imageType(data)
        if (type) return { data, type }
      }
    } catch (error) {
      console.error('Preview cover fetch failed:', error)
    }
  }
  const file = DEFAULT_COVERS[event.kind] ?? 'birthday.png'
  const data = await readFile(path.join(process.cwd(), 'public/covers', file))
  return { data, type: 'image/png' }
}

function titleSize(title: string) {
  if (title.length <= 12) return 78
  if (title.length <= 20) return 66
  if (title.length <= 30) return 54
  return 44
}

function dateParts(date: Date, timeZone: string) {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', { timeZone, ...options }).format(date)
  return {
    weekday: part({ weekday: 'short' }).toUpperCase(),
    day: part({ day: 'numeric' }),
    month: part({ month: 'short' }).toUpperCase(),
  }
}

function deadlineLabel(deadline: string | null) {
  if (!deadline) return null
  const date = new Date(`${deadline}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date)
}

function clip(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export async function GET(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params
  const [event] = await db.select().from(events).where(eq(events.slug, slug)).limit(1)
  if (!event || event.status === 'archived') return new Response('Not found', { status: 404 })

  // Drawing the image is heavy. Only the current ?v= is drawn (and cached); any other query
  // string is sent there, so random query strings can't skip the cache and burn CPU.
  const url = new URL(request.url)
  const v = event.updatedAt.getTime().toString(36)
  if (url.search !== `?v=${v}`)
    return Response.redirect(new URL(`/i/${encodeURIComponent(slug)}/og?v=${v}`, url), 307)

  const night = isNight(event.theme)
  const sky = night && event.photos.length === 0
  const accent = night ? NIGHT : accentOf(event.accent)
  const year = new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: event.timezone }).format(event.startsAt)
  const [[display, body], cover] = await Promise.all([fonts, loadCover(event)])
  const coverUrl = `data:${cover.type};base64,${cover.data.toString('base64')}`

  const title = clip(event.title, 48)
  const when = dateParts(event.startsAt, event.timezone)
  const time = formatTimeRange(event)
  const host = event.hostName ? clip(event.hostName, 28) : null
  const place = event.locationName ? clip(event.locationName, 34) : null
  const replyBy = deadlineLabel(event.rsvpDeadline)

  const confetti = [
    { x: 36, y: 34, w: 34, c: accent.color, r: 24 },
    { x: 404, y: 22, w: 26, c: SUN, r: -18 },
    { x: 30, y: 566, w: 28, c: SUN, r: 40 },
    { x: 350, y: 584, w: 36, c: accent.color, r: -30 },
    { x: 1150, y: 26, w: 24, c: INK, r: 12 },
    { x: 1140, y: 590, w: 30, c: SUN, r: -12 },
  ]

  const notchLeft = TICKET_WIDTH - STUB_WIDTH - NOTCH / 2

  const png = new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 40,
          position: 'relative',
          backgroundColor: accent.soft,
          backgroundImage: `radial-gradient(circle at 1px 1px, ${accent.color}33 2px, transparent 0)`,
          backgroundSize: '28px 28px',
          fontFamily: 'Figtree',
          color: INK,
        }}
      >
        {confetti.map((bit, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: bit.x,
              top: bit.y,
              width: bit.w,
              height: bit.w * 0.42,
              borderRadius: 6,
              backgroundColor: bit.c,
              transform: `rotate(${bit.r}deg)`,
            }}
          />
        ))}

        <div style={{ display: 'flex', position: 'relative', transform: 'rotate(-5deg)' }}>
          <div
            style={{
              display: 'flex',
              backgroundColor: PAPER,
              padding: 14,
              paddingBottom: 44,
              borderRadius: 14,
              border: `4px solid ${INK}`,
              boxShadow: `8px 8px 0 ${INK}`,
            }}
          >
            {sky ? (
              <div
                style={{
                  display: 'flex',
                  width: 330,
                  height: 360,
                  borderRadius: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundImage: 'linear-gradient(180deg, #06051a 0%, #120d45 55%, #3a1866 100%)',
                  fontFamily: 'Bricolage',
                  fontSize: 104,
                  letterSpacing: -4,
                  color: SUN,
                }}
              >
                {year}
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverUrl} width={330} height={360} style={{ borderRadius: 8, objectFit: 'cover' }} alt="" />
            )}
          </div>
          <div
            style={{
              position: 'absolute',
              top: -20,
              left: 110,
              width: 150,
              height: 42,
              backgroundColor: `${SUN}cc`,
              transform: 'rotate(4deg)',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            position: 'relative',
            width: TICKET_WIDTH,
            height: TICKET_HEIGHT,
            backgroundColor: PAPER,
            border: `4px solid ${INK}`,
            borderRadius: 30,
            boxShadow: `12px 12px 0 ${INK}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              width: TICKET_WIDTH - STUB_WIDTH,
              padding: '34px 40px 34px 40px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div
                style={{
                  display: 'flex',
                  alignSelf: 'flex-start',
                  backgroundColor: SUN,
                  border: `3px solid ${INK}`,
                  borderRadius: 999,
                  padding: '6px 18px',
                  fontSize: 22,
                  letterSpacing: 2,
                  transform: 'rotate(-2deg)',
                }}
              >
                {"YOU'RE INVITED"}
              </div>
              <div
                style={{
                  display: 'flex',
                  fontFamily: 'Bricolage',
                  fontSize: titleSize(title),
                  lineHeight: 1.02,
                  letterSpacing: -2,
                  textWrap: 'balance',
                }}
              >
                {title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 26, color: '#4a443c' }}>
                {host && <div style={{ display: 'flex' }}>{`Hosted by ${host}`}</div>}
                {place && <div style={{ display: 'flex' }}>{place}</div>}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div
                style={{
                  display: 'flex',
                  backgroundColor: INK,
                  color: PAPER,
                  borderRadius: 999,
                  padding: '12px 28px',
                  fontSize: 26,
                }}
              >
                {'Tap to RSVP →'}
              </div>
              {replyBy && <div style={{ display: 'flex', fontSize: 22 }}>{`Reply by ${replyBy}`}</div>}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: STUB_WIDTH,
              padding: '34px 10px 28px',
              backgroundColor: accent.color,
              color: night ? INK : PAPER,
              borderLeft: `4px dashed ${INK}`,
              borderTopRightRadius: 26,
              borderBottomRightRadius: 26,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ display: 'flex', fontSize: 26, letterSpacing: 3 }}>{when.weekday}</div>
              <div style={{ display: 'flex', fontFamily: 'Bricolage', fontSize: 120, lineHeight: 1, letterSpacing: -4 }}>
                {when.day}
              </div>
              <div style={{ display: 'flex', fontSize: 30, letterSpacing: 4 }}>{when.month}</div>
            </div>
            <div
              style={{
                display: 'flex',
                textAlign: 'center',
                justifyContent: 'center',
                fontSize: 22,
                lineHeight: 1.25,
                padding: '0 6px',
              }}
            >
              {time}
            </div>
            <div style={{ display: 'flex', fontFamily: 'Bricolage', fontSize: 22 }}>seeya!</div>
          </div>

          <div
            style={{
              position: 'absolute',
              top: -NOTCH / 2 - 4,
              left: notchLeft,
              width: NOTCH,
              height: NOTCH,
              borderRadius: 999,
              backgroundColor: accent.soft,
              border: `4px solid ${INK}`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: -NOTCH / 2 - 4,
              left: notchLeft,
              width: NOTCH,
              height: NOTCH,
              borderRadius: 999,
              backgroundColor: accent.soft,
              border: `4px solid ${INK}`,
            }}
          />
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      fonts: [
        { name: 'Bricolage', data: display, weight: 800, style: 'normal' },
        { name: 'Figtree', data: body, weight: 600, style: 'normal' },
      ],
    },
  )

  // WhatsApp drops preview images over ~300 KB, so the PNG card is re-encoded as JPEG.
  // pngjs and jpeg-js are pure JavaScript, so there is no native install that can fail on deploy.
  const decoded = PNG.sync.read(Buffer.from(await png.arrayBuffer()))
  const jpeg = jpegEncode({ data: decoded.data, width: decoded.width, height: decoded.height }, 82).data

  return new Response(new Uint8Array(jpeg), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(jpeg.length),
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  })
}
