import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MapPin } from 'lucide-react'
import { Countdown } from '@/components/invite/countdown'
import { InviteHero } from '@/components/invite/hero'
import { formatDay } from '@/lib/event-utils'
import { newPartyHref } from '@/lib/new-party'
import { ART_THEMES, artTheme, themeVars } from '@/lib/themes'
import { cn } from '@/lib/utils'

type Props = { params: Promise<{ id: string }> }

// The sample party is always a couple of weeks away, so the page is redrawn once a day.
export const revalidate = 86400
export const generateStaticParams = () => ART_THEMES.map((t) => ({ id: t.id }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const theme = artTheme((await params).id)
  if (!theme) return { title: 'Theme not found' }
  return { title: `${theme.name} invite`, description: `${theme.blurb} A free animated party invite.`, alternates: { canonical: `/themes/${theme.id}` } }
}

const SAMPLES = {
  birthday: 'Maya turns 5',
  dinner: 'Supper at ours',
  shower: 'Baby shower for Nina',
  holiday: 'Holiday open house',
  games: 'Friday game night',
} as const

/** A full-size preview with a made-up party. It needs no database, so it works while drawing a new theme. */
export default async function ThemePage({ params }: Props) {
  const art = artTheme((await params).id)
  if (!art) notFound()
  const startsAt = new Date(Date.now() + 14 * 86_400_000)
  startsAt.setUTCHours(23, 0, 0, 0)
  return (
    <div style={themeVars(art.colors)} className={cn('min-h-dvh bg-background', art.dark && 'art-dark')}>
      <style>{`html{background-color:${art.colors.page}}`}</style>
      <main className="mx-auto flex max-w-lg flex-col pb-safe-8">
        <InviteHero
          theme={art.id}
          art={art}
          color={art.colors.main}
          cover={null}
          coverPosition="50% 50%"
          year=""
          hostName="Sam"
          title={SAMPLES[art.bestFor[0]]}
          day={formatDay(startsAt, 'America/New_York', 'US')}
          time="6:00 PM"
        />
        <div id="details" className="flex scroll-mt-4 flex-col gap-4 px-4 pt-6">
          <Countdown startsAt={startsAt.toISOString()} endsAt={null} />
          <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 sticker">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-event-soft text-event">
                <MapPin className="size-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">Sam&apos;s place</span>
                <span className="text-sm text-muted-foreground">12 Sample Street</span>
              </span>
            </div>
            <p className="leading-relaxed">
              This is the {art.name} theme with a made-up party. {art.blurb}
            </p>
            <a
              href={newPartyHref({ kind: art.bestFor[0], theme: art.id })}
              data-track="theme_use"
              className="press flex h-14 items-center justify-center rounded-full bg-event font-display text-lg font-extrabold text-primary-foreground sticker-sm"
            >
              Use this theme
            </a>
          </section>
          <p className="pt-2 text-center text-sm text-muted-foreground">
            Drawn by{' '}
            <a href={`https://github.com/${art.author}`} rel="nofollow" className="font-semibold text-foreground underline-offset-4 hover:underline">
              {art.author}
            </a>
            {' · '}
            <Link href="/themes" className="underline-offset-4 hover:underline">
              All themes
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
