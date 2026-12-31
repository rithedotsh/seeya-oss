import { eq } from 'drizzle-orm'
import { ImageResponse } from 'next/og'
import QRCode from 'qrcode'
import { db } from '@/lib/db'
import { events } from '@/lib/db/schema'
import { accentOf, formatTimeRange } from '@/lib/event-utils'
import { NIGHT, isNight } from '@/lib/invite'
import { INK, PAPER, SUN, clip, dateParts, deadlineLabel, imageFonts, loadCover, toJpeg } from '@/lib/invite-image'
import { siteUrl } from '@/lib/site-url'

export const runtime = 'nodejs'

// A downloadable invitation card: "story" fits WhatsApp status and Instagram stories,
// "square" fits a chat or a feed post. Same details as the link preview, plus a QR code
// so a printed or forwarded card still leads back to the RSVP.
const FORMATS = {
  story: { width: 1080, height: 1920, title: [132, 112, 92, 76] },
  square: { width: 1080, height: 1080, title: [104, 88, 72, 60] },
} as const
type Format = keyof typeof FORMATS

function titleSize(title: string, sizes: readonly number[]) {
  if (title.length <= 12) return sizes[0]
  if (title.length <= 20) return sizes[1]
  if (title.length <= 30) return sizes[2]
  return sizes[3]
}

export async function GET(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params
  const [event] = await db.select().from(events).where(eq(events.slug, slug)).limit(1)
  if (!event || event.status === 'archived') return new Response('Not found', { status: 404 })

  // Same cache rule as the link preview: only the current version of each format is drawn.
  const url = new URL(request.url)
  const format: Format = url.searchParams.get('f') === 'square' ? 'square' : 'story'
  const v = event.updatedAt.getTime().toString(36)
  const canonical = `?f=${format}&v=${v}`
  if (url.search !== canonical)
    return Response.redirect(new URL(`/i/${encodeURIComponent(slug)}/card${canonical}`, url), 307)

  const size = FORMATS[format]
  const story = format === 'story'
  const night = isNight(event.theme)
  const sky = night && event.photos.length === 0
  const accent = night ? NIGHT : accentOf(event.accent)
  const link = `${siteUrl() ?? url.origin}/i/${event.slug}`
  const [fonts, coverUrl, qr] = await Promise.all([
    imageFonts(),
    loadCover(event),
    QRCode.toDataURL(link, { margin: 1, width: story ? 260 : 200, color: { dark: INK, light: PAPER } }),
  ])

  const title = clip(event.title, 48)
  const when = dateParts(event.startsAt, event.timezone)
  const time = formatTimeRange(event)
  const host = event.hostName ? clip(event.hostName, 30) : null
  const place = event.locationName ? clip(event.locationName, 36) : null
  const replyBy = deadlineLabel(event.rsvpDeadline)
  const fg = night ? PAPER : INK
  const photoW = story ? 760 : 360
  const photoH = story ? 640 : 300

  const confetti = story
    ? [
        { x: 60, y: 70, w: 70, c: accent.color, r: 24 },
        { x: 940, y: 110, w: 54, c: SUN, r: -18 },
        { x: 70, y: 1010, w: 50, c: SUN, r: 40 },
        { x: 960, y: 900, w: 64, c: accent.color, r: -30 },
        { x: 120, y: 1830, w: 50, c: INK, r: 12 },
        { x: 920, y: 1840, w: 58, c: SUN, r: -12 },
      ]
    : [
        { x: 40, y: 40, w: 56, c: accent.color, r: 24 },
        { x: 980, y: 40, w: 46, c: SUN, r: -18 },
        { x: 40, y: 1010, w: 46, c: SUN, r: 40 },
        { x: 990, y: 1010, w: 52, c: accent.color, r: -30 },
      ]

  const photo = (
    <div style={{ display: 'flex', position: 'relative', transform: 'rotate(-3deg)' }}>
      <div
        style={{
          display: 'flex',
          backgroundColor: PAPER,
          padding: 18,
          paddingBottom: story ? 60 : 44,
          borderRadius: 16,
          border: `5px solid ${INK}`,
          boxShadow: `12px 12px 0 ${INK}`,
        }}
      >
        {sky ? (
          <div
            style={{
              display: 'flex',
              width: photoW,
              height: photoH,
              borderRadius: 10,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundImage: 'linear-gradient(180deg, #06051a 0%, #120d45 55%, #3a1866 100%)',
              fontFamily: 'Bricolage',
              fontSize: story ? 200 : 120,
              letterSpacing: -6,
              color: SUN,
            }}
          >
            {when.year}
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} width={photoW} height={photoH} style={{ borderRadius: 10, objectFit: 'cover' }} alt="" />
        )}
      </div>
      <div
        style={{
          position: 'absolute',
          top: -26,
          left: photoW / 2 - 90,
          width: 220,
          height: 56,
          backgroundColor: `${SUN}cc`,
          transform: 'rotate(4deg)',
        }}
      />
    </div>
  )

  const dateStub = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        backgroundColor: accent.color,
        color: night ? INK : PAPER,
        border: `5px solid ${INK}`,
        borderRadius: 28,
        padding: story ? '22px 34px' : '16px 26px',
        boxShadow: `8px 8px 0 ${INK}`,
      }}
    >
      <div style={{ display: 'flex', fontSize: story ? 34 : 28, letterSpacing: 4 }}>{when.weekday}</div>
      <div style={{ display: 'flex', fontFamily: 'Bricolage', fontSize: story ? 140 : 110, lineHeight: 1, letterSpacing: -4 }}>
        {when.day}
      </div>
      <div style={{ display: 'flex', fontSize: story ? 38 : 30, letterSpacing: 5 }}>{when.month}</div>
    </div>
  )

  const details = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: story ? 14 : 10, fontSize: story ? 40 : 32, color: fg }}>
      <div style={{ display: 'flex' }}>{time}</div>
      {place && <div style={{ display: 'flex' }}>{place}</div>}
      {host && <div style={{ display: 'flex', opacity: 0.8 }}>{`Hosted by ${host}`}</div>}
    </div>
  )

  const rsvp = (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: story ? 30 : 24,
        backgroundColor: PAPER,
        color: INK,
        border: `5px solid ${INK}`,
        borderRadius: 30,
        padding: story ? 24 : 18,
        boxShadow: `8px 8px 0 ${INK}`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} width={story ? 220 : 160} height={story ? 220 : 160} alt="" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', fontFamily: 'Bricolage', fontSize: story ? 52 : 40 }}>Scan to RSVP</div>
        {replyBy && <div style={{ display: 'flex', fontSize: story ? 34 : 28 }}>{`Please reply by ${replyBy}`}</div>}
        <div style={{ display: 'flex', fontSize: story ? 28 : 22, opacity: 0.7 }}>{`seeya · /i/${clip(event.slug, 24)}`}</div>
      </div>
    </div>
  )

  const pill = (
    <div
      style={{
        display: 'flex',
        alignSelf: story ? 'center' : 'flex-start',
        backgroundColor: SUN,
        color: INK,
        border: `4px solid ${INK}`,
        borderRadius: 999,
        padding: story ? '10px 30px' : '8px 24px',
        fontSize: story ? 36 : 28,
        letterSpacing: 3,
        transform: 'rotate(-2deg)',
      }}
    >
      {"YOU'RE INVITED"}
    </div>
  )

  const heading = (
    <div
      style={{
        display: 'flex',
        fontFamily: 'Bricolage',
        fontSize: titleSize(title, size.title),
        lineHeight: 1.02,
        letterSpacing: -3,
        textWrap: 'balance',
        textAlign: story ? 'center' : 'left',
        justifyContent: story ? 'center' : 'flex-start',
        color: fg,
      }}
    >
      {title}
    </div>
  )

  const png = new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          backgroundColor: accent.soft,
          backgroundImage: `radial-gradient(circle at 1px 1px, ${accent.color}33 3px, transparent 0)`,
          backgroundSize: '40px 40px',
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
              borderRadius: 8,
              backgroundColor: bit.c,
              transform: `rotate(${bit.r}deg)`,
            }}
          />
        ))}
        {story ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              height: '100%',
              padding: '150px 80px 130px',
            }}
          >
            {photo}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28 }}>
              {pill}
              {heading}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 44 }}>
              {dateStub}
              {details}
            </div>
            {rsvp}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: '70px 70px 90px', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 50, alignItems: 'center' }}>
              {photo}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24, flex: 1 }}>
                {pill}
                {heading}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
              {dateStub}
              {details}
            </div>
            <div style={{ display: 'flex' }}>{rsvp}</div>
          </div>
        )}
      </div>
    ),
    { width: size.width, height: size.height, fonts },
  )

  const jpeg = await toJpeg(png, 88)
  return new Response(new Uint8Array(jpeg), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(jpeg.length),
      'Content-Disposition': `inline; filename="${event.slug}-invite-${format}.jpg"`,
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  })
}
