'use client'

import { useEffect, useState } from 'react'
import { CalendarPlus } from 'lucide-react'

export type CalendarLinks = { ics: string; google: string }

type Platform = 'apple' | 'google' | 'other'

function detectPlatform(): Platform {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod|Macintosh/.test(ua)) return 'apple'
  if (/Android|CrOS/.test(ua)) return 'google'
  return 'other'
}

export function AddToCalendar({ links, maybe }: { links: CalendarLinks; maybe: boolean }) {
  const [platform, setPlatform] = useState<Platform>('other')
  useEffect(() => setPlatform(detectPlatform()), [])

  const apple = { href: links.ics, label: 'Apple Calendar', external: false }
  const google = { href: links.google, label: 'Google Calendar', external: true }
  const [primary, secondary] = platform === 'google' ? [google, apple] : [apple, google]

  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl bg-card p-4 text-left sticker-sm">
      <div className="flex items-start gap-3">
        <CalendarPlus className="mt-0.5 size-5 shrink-0 text-event" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <p className="font-bold">{maybe ? 'Pencil it into your calendar' : 'Put it in your calendar'}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Reminds you the day before and 2 hours ahead, with your reply link inside.
          </p>
        </div>
      </div>
      {platform === 'other' ? (
        <div className="grid grid-cols-2 gap-2">
          <CalendarButton {...google} strong />
          <CalendarButton {...apple} label="Apple / Outlook" />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <CalendarButton {...primary} strong className="w-full" />
          <a
            href={secondary.href}
            {...(secondary.external ? { target: '_blank', rel: 'noreferrer' } : {})}
            className="text-sm font-semibold text-muted-foreground underline underline-offset-2"
          >
            Use {platform === 'google' ? 'Apple or Outlook' : 'Google Calendar'} instead
          </a>
        </div>
      )}
    </div>
  )
}

function CalendarButton({
  href,
  label,
  external,
  strong,
  className,
}: {
  href: string
  label: string
  external: boolean
  strong?: boolean
  className?: string
}) {
  return (
    <a
      href={href}
      data-track={`calendar_${label.split(' ')[0].toLowerCase()}`}
      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      className={
        (strong
          ? 'press flex h-11 items-center justify-center rounded-full bg-foreground px-3 text-sm font-bold text-background'
          : 'press flex h-11 items-center justify-center rounded-full bg-secondary px-3 text-sm font-bold text-foreground sticker-sm') +
        (className ? ` ${className}` : '')
      }
    >
      Add to {label}
    </a>
  )
}
