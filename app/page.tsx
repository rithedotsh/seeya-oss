import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  Ban,
  Check,
  EyeOff,
  Gift,
  Heart,
  Images,
  ListChecks,
  Lock,
  Minus,
  Send,
  Server,
  Smartphone,
  Tv,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react'
import { Logo } from '@/components/logo'
import { JsonLd } from '@/components/pages/json-ld'
import { Button } from '@/components/ui/button'
import {
  AlbumGrid,
  BabyGame,
  GitHubMark,
  HeadcountCard,
  InvitePhone,
  TvSlideshow,
} from '@/components/home/mockups'
import { features } from '@/lib/features'
import { GAME_KINDS, GAMES } from '@/lib/games/engine'
import { newPartyHref, partySource } from '@/lib/new-party'
import { requestSiteUrl } from '@/lib/request-site-url'
import { getSession } from '@/lib/session'
import { OCCASIONS } from '@/lib/occasions'
import { cn } from '@/lib/utils'

const REPO_URL = 'https://github.com/rithedotsh/seeya-oss'

const steps = [
  {
    n: '1',
    title: 'Send one link',
    body: 'Drop it in the family WhatsApp or a text. Guests open it in the browser. No app, no account.',
    icon: Send,
    className: 'bg-pop -rotate-1',
  },
  {
    n: '2',
    title: 'Get real replies',
    body: 'Adults, kids, ages and allergies, totaled for you. Nudge the stragglers in one tap.',
    icon: Users,
    className: 'bg-aqua rotate-1',
  },
  {
    n: '3',
    title: 'Share the night',
    body: 'Everyone’s photos land in one album and play on the TV. Then start a game.',
    icon: Tv,
    className: 'bg-card -rotate-1',
  },
]

const extras = [
  { title: 'Checklist', body: 'Tasks for before, during and after.', icon: ListChecks },
  { title: 'Menu', body: 'Food amounts that scale with the headcount.', icon: UtensilsCrossed },
  { title: 'Budget', body: 'What you planned and what you spent.', icon: Wallet },
  { title: 'Gift list', body: 'Guests claim items, or chip in to a gift fund.', icon: Gift },
]

const compare: { label: string; seeya: boolean; others: boolean | 'some' }[] = [
  { label: 'Free to send invites', seeya: true, others: 'some' },
  { label: 'No ads in front of your guests', seeya: true, others: 'some' },
  { label: 'Guests reply without an account or app', seeya: true, others: 'some' },
  { label: 'Kids, ages and allergies in every reply', seeya: true, others: 'some' },
  { label: 'Shared photo album', seeya: true, others: 'some' },
  { label: 'TV slideshow and party games', seeya: true, others: false },
  { label: 'Open source, run it on your own server', seeya: true, others: false },
]

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  title: { absolute: 'seeya! · open source party invites people actually reply to' },
  description:
    'The open source Evite, only better: invites and RSVPs, a shared photo album, a TV slideshow and party games. Free, private, no ads. Use it at seeya.events or self-host it.',
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const [session, { from }] = await Promise.all([getSession(), searchParams])
  const source = partySource(from)
  // Signed-in hosts can still read the home page; their buttons lead back to their events.
  const signedIn = !!session?.user
  // A self-hosted server can switch features off (see lib/features.ts), so don't advertise them.
  const startHref = features.signups ? (source ? newPartyHref({ from: source }) : '/sign-up') : '/sign-in'

  return (
    <main className="min-h-dvh overflow-x-clip">
      <JsonLd
        data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Seeya', alternateName: 'seeya!', url: await requestSiteUrl() }}
      />
      {/* ---------- Hero ---------- */}
      <div className="sprinkles">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-safe-6 pb-16 md:pt-safe-8 md:pb-24">
          <header className="flex items-center justify-between gap-3">
            <Logo />
            <nav className="flex items-center gap-2 sm:gap-4">
              <a
                href="#features"
                className="hidden text-sm font-bold underline-offset-4 hover:underline sm:inline"
              >
                Features
              </a>
              {features.games && (
                <Link href="/games" className="hidden text-sm font-bold underline-offset-4 hover:underline sm:inline">
                  Games
                </Link>
              )}
              <a
                href="#open-source"
                className="hidden text-sm font-bold underline-offset-4 hover:underline sm:inline"
              >
                Open source
              </a>
              <a
                href={REPO_URL}
                data-track="home_github_header"
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-foreground bg-card px-3 py-1.5 text-sm font-bold sticker-sm press"
              >
                <GitHubMark className="size-4" />
                <span className="hidden sm:inline">GitHub</span>
              </a>
              {signedIn ? (
                <Button variant="outline" size="sm" data-track="home_header_events" render={<Link href="/events" />}>
                  My events
                </Button>
              ) : (
                <Button variant="outline" size="sm" data-track="home_header_signin" render={<Link href="/sign-in" />}>
                  Sign in
                </Button>
              )}
            </nav>
          </header>

          <section className="grid items-center gap-14 md:grid-cols-[1.15fr_1fr] md:gap-8">
            <div className="flex flex-col items-start gap-6 animate-pop-in">
              <a
                href={REPO_URL}
                className="inline-flex rotate-1 items-center gap-2 rounded-full border-2 border-foreground bg-aqua px-3 py-1 text-sm font-bold sticker-sm"
              >
                <GitHubMark className="size-3.5" />
                Open source · AGPL-3.0
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </a>
              <h1 className="font-display text-5xl leading-[0.92] font-extrabold tracking-tight text-balance sm:text-6xl lg:text-7xl">
                Party invites people{' '}
                <span className="inline-block -rotate-2 rounded-2xl bg-pop px-2">actually</span>{' '}
                reply to.
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-pretty md:text-xl">
                Seeya is the open source Evite, only better. Invites and RSVPs, a shared photo
                album, a TV slideshow and party games, all in one link.{' '}
                <strong>Free, private, and no ads.</strong>
              </p>
              <div className="flex flex-wrap gap-3">
                {signedIn ? (
                  <Button size="lg" data-track="home_events" render={<Link href="/events" />}>
                    Go to my events
                    <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button size="lg" data-track="home_signup" render={<Link href={startHref} />}>
                    Throw a party, it&apos;s free
                    <ArrowRight data-icon="inline-end" aria-hidden="true" />
                  </Button>
                )}
                <Button size="lg" variant="outline" data-track="home_demo" render={<a href="/demo" />}>
                  See a live demo
                </Button>
                <Button size="lg" variant="outline" data-track="home_github_hero" render={<a href={REPO_URL} />}>
                  <GitHubMark className="size-4" data-icon="inline-start" />
                  View the code
                </Button>
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-muted-foreground">
                {['No app for guests', 'No guest accounts', 'No ads, ever'].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <Check className="size-4 text-foreground" aria-hidden="true" /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative mx-auto flex w-full max-w-sm justify-center animate-pop-in [animation-delay:120ms]">
              <InvitePhone className="rotate-2" />
              <p className="absolute -top-4 -left-1 -rotate-6 rounded-xl bg-card px-3 py-2 text-sm font-bold sticker-sm sm:-left-10">
                18 adults · 14 kids
              </p>
              <p className="absolute top-[29%] -right-1 rotate-3 rounded-xl bg-pop px-3 py-2 text-sm font-bold sticker-sm sm:-right-10">
                3 peanut-free
              </p>
              <p className="absolute -bottom-5 left-2 -rotate-3 rounded-xl bg-aqua px-3 py-2 text-sm font-bold sticker-sm sm:-left-4">
                📸 42 photos on the TV
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* ---------- How it works ---------- */}
      <section aria-labelledby="how" className="border-y-2 border-foreground bg-secondary">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <h2
            id="how"
            className="text-center font-display text-3xl font-extrabold tracking-tight md:text-5xl"
          >
            The whole party, from invite to slideshow
          </h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className={cn('flex flex-col gap-3 rounded-3xl p-6 sticker', s.className)}>
                <span className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-full border-2 border-foreground bg-card font-display text-xl font-extrabold">
                    {s.n}
                  </span>
                  <s.icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="font-display text-2xl font-extrabold">{s.title}</h3>
                <p className="leading-relaxed">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Occasions ---------- */}
      {features.signups && (
        <section aria-labelledby="occasions" className="border-b-2 border-foreground bg-aqua">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 py-12 md:py-16">
            <h2 id="occasions" className="text-center font-display text-3xl font-extrabold tracking-tight md:text-4xl">
              What are you celebrating?
            </h2>
            <ul className="flex flex-wrap justify-center gap-3">
              {OCCASIONS.map((o) => (
                <li key={o.slug}>
                  <Link
                    href={`/invitations/${o.slug}`}
                    data-track={`home_occasion_${o.slug}`}
                    className="press inline-flex items-center gap-2 rounded-full bg-card px-5 py-3 font-bold sticker-sm"
                  >
                    <span aria-hidden="true">{o.emoji}</span> {o.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {features.games && (
        <>
      {/* ---------- Games ---------- */}
      <section aria-labelledby="games" className="relative overflow-hidden border-b-2 border-foreground bg-foreground text-primary-foreground">
        <div aria-hidden="true" className="pointer-events-none absolute -top-40 -left-40 size-[36rem] rounded-full bg-[#4f8bff] opacity-25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -bottom-60 size-[36rem] rounded-full bg-pop opacity-20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-[1fr_1.1fr] md:py-28">
          <div className="flex flex-col items-start gap-5">
            <p className="rounded-full border-2 border-primary-foreground px-3 py-1 text-sm font-bold">New · Seeya Games</p>
            <h2 id="games" className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-6xl">
              Game night on the TV. Everyone plays on their phone.
            </h2>
            <p className="max-w-lg text-lg leading-relaxed opacity-90">
              Seven party games built in: trivia, a write-the-funniest-answer game, Most Likely To, live drawing, Who
              Said It, Photo Bingo and more. Guests scan a code. No app, no accounts, up to 24 players.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" className="bg-pop" data-track="home_games" render={<Link href="/games" />}>
                See the games
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
              <Button size="lg" variant="outline" data-track="home_play" render={<Link href="/play" />}>
                <Smartphone data-icon="inline-start" aria-hidden="true" /> I have a code
              </Button>
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {GAME_KINDS.map((k, i) => (
              <li
                key={k}
                className={cn(
                  'flex flex-col gap-2 rounded-3xl border-2 border-primary-foreground p-4 shadow-[4px_4px_0_0_var(--primary-foreground)]',
                  i % 2 ? 'rotate-1' : '-rotate-1',
                )}
                style={{ background: GAMES[k].color }}
              >
                <span className="text-4xl" aria-hidden="true">
                  {GAMES[k].emoji}
                </span>
                <span className="font-display text-xl leading-tight font-extrabold">{GAMES[k].title}</span>
                <span className="text-xs leading-snug font-semibold opacity-90">{GAMES[k].tagline.split('.')[0]}.</span>
              </li>
            ))}
            <li className="flex flex-col justify-center gap-2 rounded-3xl border-2 border-dashed border-primary-foreground/60 p-4 text-sm font-semibold">
              <span className="text-4xl" aria-hidden="true">
                👶
              </span>
              Plus Guess Who&apos;s the Baby with your guests&apos; photos
            </li>
          </ul>
        </div>
      </section>

        </>
      )}

      {/* ---------- Features ---------- */}
      <div id="features" className="mx-auto flex max-w-6xl scroll-mt-6 flex-col gap-24 px-5 py-20 md:gap-32 md:py-28">
        <Feature
          kicker="Invites & RSVPs"
          title="Know who’s coming before you buy the cake."
          body="Every reply comes with adults, kids, ages and allergies, rolled up into totals you can shop from. See who hasn’t answered and send a friendly nudge on WhatsApp or text in one tap."
          points={[
            'Animated invite themes with a countdown',
            'Add to calendar and map in one tap',
            'Push alerts the moment someone replies',
          ]}
          visual={<HeadcountCard className="-rotate-1" />}
        />
        {features.album && (
          <>
            <Feature
              reverse
              kicker="Shared photo album"
              title="Every photo from every phone, in one place."
              body="Guests open the album link, enter the password and add what they shot. Full quality, iPhone HEIC photos and videos included. Download the lot as a zip when the party’s over."
              points={[
                'Only people with the link and password can see it',
                'No guest accounts or apps',
                'Guests can edit or remove their own uploads',
              ]}
              visual={<AlbumGrid className="rotate-1" />}
            />
            <Feature
              kicker="TV slideshow"
              title="Put the party on the big screen."
              body="Pick the best shots from the album, or play them all. Open the slideshow in a smart TV or laptop browser and let it run while everyone crowds round."
              points={['Nothing to install on the TV', 'Full screen with auto-advance', 'Skip and pause from the keyboard or remote']}
              visual={<TvSlideshow className="-rotate-1" />}
            />
          </>
        )}
        {features.games && (
          <Feature
            reverse
            kicker="Party games"
            title="Guess who’s the baby."
            body="Guests send in a childhood photo before the party. On the night, the TV shows the babies, everyone guesses on their phone, and the big reveal gets the whole room shouting."
            points={['Phones are the controllers', 'Scores and a winner at the end', 'Printable sheets for the no-phones crowd']}
            visual={<BabyGame className="rotate-1" />}
          />
        )}

        <section aria-labelledby="extras" className="flex flex-col gap-8">
          <h2 id="extras" className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
            And the boring bits, sorted
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {extras.map((e) => (
              <li key={e.title} className="flex flex-col gap-2 rounded-3xl bg-card p-5 sticker-sm">
                <e.icon className="size-6" aria-hidden="true" />
                <h3 className="font-display text-xl font-extrabold">{e.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{e.body}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* ---------- Compare ---------- */}
      <section aria-labelledby="compare" className="border-t-2 border-foreground bg-pop-soft">
        <div className="mx-auto max-w-4xl px-5 py-20 md:py-24">
          <h2
            id="compare"
            className="text-center font-display text-3xl font-extrabold tracking-tight text-balance md:text-5xl"
          >
            Like Evite. Minus the ads, plus the party.
          </h2>
          <div className="mt-10 overflow-hidden rounded-3xl bg-card sticker">
            <table className="w-full text-left text-sm md:text-base">
              <thead>
                <tr className="border-b-2 border-foreground">
                  <th scope="col" className="p-4">
                    <span className="sr-only">Feature</span>
                  </th>
                  <th scope="col" className="w-20 bg-pop p-3 text-center font-display font-extrabold md:w-32 md:p-4">
                    seeya!
                  </th>
                  <th scope="col" className="w-24 p-3 text-center text-xs font-bold text-muted-foreground md:w-36 md:p-4 md:text-sm">
                    Typical invite sites
                  </th>
                </tr>
              </thead>
              <tbody>
                {compare.map((row) => (
                  <tr key={row.label} className="border-b border-foreground/10 last:border-0">
                    <th scope="row" className="p-3 font-semibold md:p-4">
                      {row.label}
                    </th>
                    <td className="bg-pop/15 p-3 text-center md:p-4">
                      <Check className="mx-auto size-5" aria-label="Yes" />
                    </td>
                    <td className="p-3 text-center text-muted-foreground md:p-4">
                      {row.others === 'some' ? (
                        <span className="text-xs font-bold">Some</span>
                      ) : row.others ? (
                        <Check className="mx-auto size-5" aria-label="Yes" />
                      ) : (
                        <Minus className="mx-auto size-5" aria-label="No" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ---------- Open source ---------- */}
      <section
        id="open-source"
        aria-labelledby="oss"
        className="scroll-mt-6 border-y-2 border-foreground bg-foreground text-background"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 py-20 md:grid-cols-2 md:py-28">
          <div className="flex min-w-0 flex-col items-start gap-6">
            <p className="inline-flex -rotate-2 items-center gap-2 rounded-full border-2 border-background bg-aqua px-3 py-1 text-sm font-bold text-foreground">
              <GitHubMark className="size-3.5" /> 100% open source
            </p>
            <h2 id="oss" className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight md:text-6xl">
              Your party. Your server, if you want.
            </h2>
            <p className="max-w-lg text-lg leading-relaxed text-background/80">
              Seeya is on GitHub under the AGPL-3.0 license. Use it free on
              seeya.events, or run your own copy with Docker in about five minutes.
            </p>
            <p className="max-w-lg leading-relaxed text-background/70">
              Invites, RSVPs, the album, the slideshow and games are free today on seeya.events,
              and the code is yours to host yourself.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={REPO_URL}
                data-track="home_github_star"
                className="inline-flex h-13 items-center gap-2 rounded-full border-2 border-background bg-background px-6 font-bold text-foreground shadow-[3px_3px_0_0_var(--pop)] press"
              >
                <GitHubMark className="size-5" /> Star on GitHub
              </a>
              <a
                href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}
                className="inline-flex h-13 items-center gap-2 rounded-full border-2 border-background px-6 font-bold"
              >
                <Heart className="size-4" aria-hidden="true" /> Contribute
              </a>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div className="overflow-hidden rounded-2xl border-2 border-background/80 bg-[#140a24] shadow-[6px_6px_0_0_var(--aqua)]">
              <div className="flex items-center gap-1.5 border-b border-background/15 px-4 py-3">
                <span className="size-3 rounded-full bg-[#ff5f57]" />
                <span className="size-3 rounded-full bg-[#febc2e]" />
                <span className="size-3 rounded-full bg-[#28c840]" />
                <span className="ml-2 text-xs text-background/50">self-host in 5 minutes</span>
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed">
                <code>
                  <span className="text-background/40"># grab the code</span>
                  {'\n'}git clone {REPO_URL.replace('https://', '')}.git
                  {'\n'}cd seeya-oss
                  {'\n'}cp .env.example .env
                  {'\n\n'}
                  <span className="text-background/40"># start Postgres and the app</span>
                  {'\n'}docker compose up -d
                  {'\n\n'}
                  <span className="text-aqua">✔ Seeya is running on http://localhost:3000</span>
                </code>
              </pre>
            </div>
            <ul className="grid grid-cols-1 gap-3 text-sm font-semibold sm:grid-cols-2">
              {[
                { t: 'AGPL-3.0 license', i: Check },
                { t: 'Docker or Vercel', i: Server },
                { t: 'Next.js + Postgres', i: Check },
                { t: 'No analytics when self-hosted', i: EyeOff },
              ].map(({ t, i: Icon }) => (
                <li key={t} className="flex items-center gap-2 rounded-xl border border-background/20 px-3 py-2.5">
                  <Icon className="size-4 shrink-0 text-aqua" aria-hidden="true" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Privacy ---------- */}
      <section aria-labelledby="privacy" className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <h2 id="privacy" className="text-center font-display text-3xl font-extrabold tracking-tight md:text-5xl">
          Private by default
        </h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              title: 'No ads, no data selling',
              body: 'Your guests see your invite, not banner ads. We never sell anyone’s information or use it for advertising.',
              icon: Ban,
              className: 'bg-card -rotate-1',
            },
            {
              title: 'Albums behind a password',
              body: 'Only people with the link and password see the photos, and album pages are hidden from search engines.',
              icon: Lock,
              className: 'bg-aqua rotate-1',
            },
            {
              title: 'Nothing to install',
              body: 'Guests never make an account or download an app. One link in the browser is all it takes.',
              icon: Smartphone,
              className: 'bg-secondary -rotate-1',
            },
          ].map((p) => (
            <li key={p.title} className={cn('flex flex-col gap-3 rounded-3xl p-6 sticker', p.className)}>
              <p.icon className="size-7" aria-hidden="true" />
              <h3 className="font-display text-2xl font-extrabold">{p.title}</h3>
              <p className="leading-relaxed">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="sprinkles border-t-2 border-foreground bg-pop">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-20 text-center md:py-24">
          <Images className="size-10" aria-hidden="true" />
          <h2 className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-6xl">
            Your next party starts with one link.
          </h2>
          <p className="max-w-md text-lg font-semibold">Free for hosts. Free for guests. Takes two minutes.</p>
          <div className="flex flex-wrap justify-center gap-3">
            {signedIn ? (
              <Button size="lg" data-track="home_events_bottom" render={<Link href="/events" />}>
                Go to my events
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            ) : (
              <Button size="lg" data-track="home_signup_bottom" render={<Link href={startHref} />}>
                Throw a party
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            )}
            <Button size="lg" variant="outline" data-track="home_selfhost" render={<a href={REPO_URL} />}>
              <GitHubMark className="size-4" data-icon="inline-start" />
              Self-host it
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t-2 border-foreground bg-background">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 pt-8 pb-safe-8 text-sm font-semibold sm:flex-row">
          <div className="flex items-center gap-3">
            <Logo className="text-base" />
            <span className="text-muted-foreground">Open source party invites</span>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {features.signups && (
              <Link href="/invitations" className="underline-offset-4 hover:underline">
                Invitations
              </Link>
            )}
            <Link href="/themes" className="underline-offset-4 hover:underline">
              Themes
            </Link>
            {features.games && (
              <Link href="/games" className="underline-offset-4 hover:underline">
                Games
              </Link>
            )}
            <Link href="/tools" className="underline-offset-4 hover:underline">
              Free tools
            </Link>
            <a href={REPO_URL} className="underline-offset-4 hover:underline">
              GitHub
            </a>
            <a href={`${REPO_URL}/blob/main/LICENSE`} className="underline-offset-4 hover:underline">
              AGPL-3.0
            </a>
            <Link href="/privacy" className="underline-offset-4 hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="underline-offset-4 hover:underline">
              Terms
            </Link>
            {signedIn ? (
              <Link href="/events" className="underline-offset-4 hover:underline">
                My events
              </Link>
            ) : (
              <Link href="/sign-in" data-track="home_signin" className="underline-offset-4 hover:underline">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </footer>
    </main>
  )
}

function Feature({
  kicker,
  title,
  body,
  points,
  visual,
  reverse,
}: {
  kicker: string
  title: string
  body: string
  points: string[]
  visual: React.ReactNode
  reverse?: boolean
}) {
  return (
    <section className="grid items-center gap-12 md:grid-cols-2 md:gap-16">
      <div className={cn('flex flex-col items-start gap-5', reverse && 'md:order-2')}>
        <p className="rounded-full border-2 border-foreground bg-card px-3 py-1 text-sm font-bold">
          {kicker}
        </p>
        <h2 className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-5xl">
          {title}
        </h2>
        <p className="max-w-lg text-lg leading-relaxed text-pretty">{body}</p>
        <ul className="flex flex-col gap-2">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-2 font-semibold">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-aqua">
                <Check className="size-3" aria-hidden="true" />
              </span>
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className={cn('flex justify-center', reverse && 'md:order-1')}>{visual}</div>
    </section>
  )
}
