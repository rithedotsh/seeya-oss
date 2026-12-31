import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, Monitor } from 'lucide-react'
import { startRoom } from '@/app/games/actions'
import { BreadcrumbLd } from '@/components/pages/json-ld'
import { Breadcrumbs, SiteFooter, SiteHeader } from '@/components/pages/site-shell'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import { GAME_PAGES, gamePageOf, type GamePage } from '@/lib/game-pages'
import { newPartyHref } from '@/lib/new-party'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return GAME_PAGES.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = gamePageOf((await params).slug)
  if (!game) return {}
  return { title: game.title, description: game.description, alternates: { canonical: `/games/${game.slug}` } }
}

const PARENT = { href: '/games', name: 'Party games' }

/** Opens a room with this game picked, or a new party for the baby photo game. */
function Start({ game, bottom }: { game: GamePage; bottom?: boolean }) {
  const track = `game_${game.slug}${bottom ? '_bottom' : ''}`
  if (!game.kind)
    return (
      <Button
        size="lg"
        data-track={track}
        render={<Link href={newPartyHref({ start: 'baby-shower', from: 'search' })} />}
      >
        Start a party to play it
        <ArrowRight data-icon="inline-end" aria-hidden="true" />
      </Button>
    )
  return (
    <form action={startRoom}>
      <input type="hidden" name="kind" value={game.kind} />
      <SubmitButton pendingLabel="Opening the TV screen…" data-track={track}>
        <Monitor data-icon="inline-start" aria-hidden="true" /> Play {game.name}, it’s free
      </SubmitButton>
    </form>
  )
}

export default async function GamePageView({ params }: Props) {
  const game = gamePageOf((await params).slug)
  if (!game) notFound()
  const short = game.samples.items.every((s) => s.length < 34)

  return (
    <main className="min-h-dvh overflow-x-clip">
      <BreadcrumbLd parent={PARENT} name={game.name} path={`/games/${game.slug}`} />
      <div className="sprinkles">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 pt-safe-6 pb-16 md:pt-safe-8 md:pb-24">
          <SiteHeader />
          <section className="grid items-center gap-12 md:grid-cols-[1.2fr_1fr]">
            <div className="flex flex-col items-start gap-6">
              <Breadcrumbs parent={PARENT} name={game.name} />
              <h1 className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                {game.h1}
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-pretty md:text-xl">{game.lead}</p>
              <Start game={game} />
              <p className="text-sm font-semibold">
                The host makes a free account. Players just {game.kind ? 'scan a code' : 'open a link'} on their phone.
              </p>
            </div>
            <div className="mx-auto flex w-full max-w-md flex-col gap-5 rounded-3xl bg-card p-6 sticker">
              <div className="flex items-center gap-4">
                <span
                  className="flex size-20 shrink-0 items-center justify-center rounded-2xl border-2 border-foreground text-5xl"
                  style={{ background: game.color }}
                  aria-hidden="true"
                >
                  {game.emoji}
                </span>
                <p className="font-display text-3xl leading-none font-extrabold">{game.name}</p>
              </div>
              <dl className="flex flex-col divide-y divide-border">
                {game.facts.map((f) => (
                  <div key={f.label} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-muted-foreground">{f.label}</dt>
                    <dd className="text-right font-bold">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        </div>
      </div>

      <section aria-labelledby="how" className="border-y-2 border-foreground bg-secondary">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2">
          <div className="flex flex-col gap-6">
            <h2 id="how" className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
              How to play {game.name}
            </h2>
            <ol className="flex flex-col gap-4">
              {game.howTo.map((step, i) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-card font-display text-lg font-extrabold">
                    {i + 1}
                  </span>
                  <span className="pt-1 text-lg leading-snug">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-2xl font-extrabold">Scoring</h2>
              <p className="text-lg leading-relaxed">{game.scoring}</p>
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-2xl font-extrabold">Tips</h2>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-lg leading-snug">
                {game.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-20 px-5 py-20">
        <section aria-labelledby="samples" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h2 id="samples" className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
              {game.samples.title}
            </h2>
            <p className="text-lg">{game.samples.note}</p>
          </div>
          <ul className={short ? 'flex flex-wrap gap-3' : 'grid gap-3 md:grid-cols-2'}>
            {game.samples.items.map((s) => (
              <li key={s} className="rounded-2xl border-2 border-foreground bg-card px-4 py-3 font-semibold">
                {s}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="more" className="flex flex-col gap-6">
          <h2 id="more" className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
            More party games
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GAME_PAGES.filter((g) => g !== game).map((g) => (
              <li key={g.slug}>
                <Link href={`/games/${g.slug}`} className="press flex h-full items-center gap-3 rounded-2xl bg-card p-4 sticker-sm lg:flex-col lg:items-start">
                  <span
                    className="flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-foreground text-2xl"
                    style={{ background: g.color }}
                    aria-hidden="true"
                  >
                    {g.emoji}
                  </span>
                  <span className="font-display text-lg leading-tight font-extrabold">{g.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="sprinkles border-t-2 border-foreground bg-pop">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-20 text-center">
          <h2 className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-5xl">
            Got a TV and a few phones? You’re ready.
          </h2>
          <Start game={game} bottom />
          <p className="font-semibold">
            Planning the whole night?{' '}
            <Link href="/invitations/game-night" className="underline underline-offset-4">
              Send a game night invite
            </Link>
          </p>
        </div>
      </section>
      <SiteFooter />
    </main>
  )
}
