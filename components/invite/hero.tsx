import { ChevronDown } from 'lucide-react'
import { NightSky } from '@/components/invite/night-sky'
import { ThemeLayer } from '@/components/invite/theme-layer'
import { ThemeFloaters, ThemeScene } from '@/components/themes/theme-art'
import { isNight } from '@/lib/invite'
import type { ArtTheme } from '@/lib/themes/check'

/** The top of an invite: cover photo or drawing, moving theme, and the title. */
export function InviteHero({
  theme,
  art,
  color,
  cover,
  coverPosition,
  year,
  hostName,
  title,
  day,
  time,
}: {
  theme: string
  /** Set when the theme is one of the drawn ones in /themes. */
  art: ArtTheme | null
  color: string
  /** Null when the theme's own drawing is the cover. */
  cover: string | null
  coverPosition: string
  year: string
  hostName: string | null
  title: string
  day: string
  time: string
}) {
  const night = isNight(theme)
  const words = title.split(/\s+/).filter(Boolean)
  return (
    <header
      className={
        night
          ? 'relative flex h-[76svh] min-h-[540px] flex-col justify-end overflow-hidden md:mt-4 md:rounded-[2.5rem]'
          : 'relative flex h-[82svh] min-h-[560px] flex-col justify-end overflow-hidden rounded-b-[2.5rem] border-b-2 border-foreground md:mt-4 md:rounded-[2.5rem] md:border-2'
      }
    >
      {cover ? (
        <>
          <img
            src={cover}
            alt=""
            className="animate-ken-burns absolute inset-0 size-full object-cover"
            style={{ objectPosition: coverPosition }}
          />
          <div
            aria-hidden="true"
            className={
              night
                ? 'absolute inset-0 bg-gradient-to-b from-[#06051a]/60 via-[#06051a]/20 to-[#06051a]/90'
                : art?.dark
                ? 'absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80'
                : 'absolute inset-0 bg-gradient-to-b from-foreground/30 via-transparent to-foreground/85'
            }
          />
        </>
      ) : art ? (
        <ThemeScene theme={art} />
      ) : (
        <>
          <NightSky skyline={false} />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#0d0b26]" />
        </>
      )}
      {art ? <ThemeFloaters theme={art} /> : <ThemeLayer theme={theme} color={color} />}
      {night && (
        <p
          aria-hidden="true"
          className="year-outline animate-pop-in pointer-events-none absolute inset-x-0 top-[14%] text-center font-display text-[7.5rem] leading-none font-extrabold tracking-tighter sm:text-[10rem]"
          style={{ animationDelay: '150ms' }}
        >
          {year}
        </p>
      )}

      <div className={night ? 'relative flex flex-col items-start gap-4 px-5 pt-safe-4 pb-10' : 'relative flex flex-col items-start gap-4 px-5 pt-safe-4 pb-12'}>
        <p
          className="animate-pop-in rounded-full bg-card px-4 py-1.5 text-sm font-semibold text-foreground sticker-sm"
          style={{ animationDelay: '200ms' }}
        >
          {hostName
            ? `${hostName} ${/&| and |,/i.test(hostName) ? 'invite' : 'invites'} you to`
            : night
              ? "We'd love you to join us for"
              : "You're invited to"}
        </p>
        <h1
          className={
            night
              ? 'animate-slap max-w-full font-display text-6xl leading-[0.92] font-extrabold tracking-tight text-balance drop-shadow-[0_4px_24px_rgba(245,201,92,0.35)] sm:text-7xl'
              : 'animate-slap max-w-full rounded-2xl bg-event px-4 py-3 font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance text-primary-foreground sticker sm:text-6xl'
          }
          style={{ animationDelay: '350ms' }}
        >
          {words.map((w, i) => (
            <span
              key={i}
              className={night ? 'animate-word-rise gold-text inline-block' : 'animate-word-rise inline-block'}
              style={{ animationDelay: `${550 + i * 110}ms` }}
            >
              {w}
              {i < words.length - 1 && '\u00a0'}
            </span>
          ))}
        </h1>
        <div
          className="animate-pop-in flex flex-wrap gap-2 text-sm font-semibold"
          style={{ animationDelay: `${700 + words.length * 110}ms` }}
        >
          <span className="rounded-full bg-card px-3 py-1.5 text-foreground sticker-sm">{day}</span>
          <span className="rounded-full bg-foreground px-3 py-1.5 text-background">{time}</span>
        </div>
        {night && (
          <a
            href="#details"
            className="press animate-pop-in mt-2 flex items-center gap-2 self-stretch justify-center rounded-full bg-primary px-6 py-3.5 font-display text-lg font-extrabold text-primary-foreground shadow-[0_10px_30px_-8px_#f5c95caa]"
            style={{ animationDelay: `${900 + words.length * 110}ms` }}
          >
            See details &amp; RSVP
            <ChevronDown className="animate-nudge-down size-5" aria-hidden="true" />
          </a>
        )}
      </div>

      {!night && (
      <a
        href="#details"
        className="animate-nudge-down absolute bottom-3 left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full bg-card text-foreground sticker-sm"
        aria-label="See the details"
      >
        <ChevronDown className="size-5" aria-hidden="true" />
      </a>
      )}
    </header>
  )
}
