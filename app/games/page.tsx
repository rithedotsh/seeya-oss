import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Baby, Gamepad2, Monitor, Smartphone, Sparkles, Users } from 'lucide-react'
import { startRoom } from '@/app/games/actions'
import { GitHubMark } from '@/components/home/mockups'
import { Logo } from '@/components/logo'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import { gamePath } from '@/lib/game-pages'
import { BINGO_PACKS, DIAL_SPECTRA, DOODLE_WORDS, LIKELY_PACKS, QUIZ_PACKS, WHO_PACKS, ZINGER_PACKS, type PromptPack } from '@/lib/games/content'
import { GAME_KINDS, GAMES, MAX_PLAYERS, type GameKind } from '@/lib/games/engine'
import { latestRooms } from '@/lib/games/rooms'
import { getSession } from '@/lib/session'

export const metadata: Metadata = {
  alternates: { canonical: '/games' },
  title: 'Free party games for your TV, played on phones',
  description:
    'Seven free party games for your living room: trivia, a funny write-and-vote game, Most Likely To, live drawing, Who Said It, Photo Bingo and more. Guests join with a code. No app.',
}

const REPO_URL = 'https://github.com/rithedotsh/seeya-oss'

const inPacks = (packs: PromptPack[], what: string) =>
  `${packs.reduce((n, p) => n + p.prompts.length, 0)} ${what} in ${packs.length} packs`

const COUNTS: Record<GameKind, string> = {
  quiz: `${QUIZ_PACKS.reduce((n, p) => n + p.questions.length, 0)} questions in ${QUIZ_PACKS.length} packs`,
  zingers: inPacks(ZINGER_PACKS, 'prompts'),
  likely: inPacks(LIKELY_PACKS, 'prompts'),
  dial: `${DIAL_SPECTRA.length} scales`,
  doodle: `${DOODLE_WORDS.length} words`,
  whosaid: inPacks(WHO_PACKS, 'questions'),
  bingo: inPacks(BINGO_PACKS, 'things to find'),
}

export default async function GamesPage({ searchParams }: { searchParams: Promise<{ slow?: string }> }) {
  const [session, { slow }] = await Promise.all([getSession(), searchParams])
  const signedIn = !!session?.user
  const recent = signedIn ? await latestRooms(session!.user.id).catch(() => []) : []

  const start = signedIn ? (
    <form action={startRoom}>
      <SubmitButton size="lg" pendingLabel="Opening the TV screen…" data-track="games_start">
        <Monitor data-icon="inline-start" aria-hidden="true" /> Start a game night
      </SubmitButton>
    </form>
  ) : (
    <Button size="lg" data-track="games_signup" render={<Link href="/sign-up?next=/games" />}>
      <Monitor data-icon="inline-start" aria-hidden="true" /> Start a game night
    </Button>
  )

  return (
    <main className="min-h-dvh overflow-x-clip">
      <div className="sprinkles">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-safe-6 pb-16 md:pt-safe-8 md:pb-24">
          <header className="flex items-center justify-between gap-3">
            <Link href="/" aria-label="Seeya home">
              <Logo />
            </Link>
            <nav className="flex items-center gap-2 sm:gap-4">
              <Link href="/play" className="text-sm font-bold underline-offset-4 hover:underline">
                Join a game
              </Link>
              {signedIn ? (
                <Button variant="outline" size="sm" render={<Link href="/events" />}>
                  My events
                </Button>
              ) : (
                <Button variant="outline" size="sm" render={<Link href="/sign-in?next=/games" />}>
                  Sign in
                </Button>
              )}
            </nav>
          </header>

          <section className="grid items-center gap-12 md:grid-cols-[1.05fr_1fr] md:gap-10">
            <div className="flex flex-col items-start gap-6 animate-pop-in">
              <span className="inline-flex items-center gap-2 rounded-full border-2 border-foreground bg-card px-3 py-1 text-sm font-bold sticker-sm">
                <Gamepad2 className="size-4" aria-hidden="true" /> Seeya Games · free and open source
              </span>
              <h1 className="font-display text-5xl leading-[0.92] font-extrabold tracking-tight text-balance md:text-7xl">
                Game night on the TV. Everyone plays on their phone.
              </h1>
              <p className="max-w-lg text-lg leading-relaxed font-medium">
                Open Seeya on the TV, and your guests scan the code. Seven party games, up to {MAX_PLAYERS} players,
                nothing to install, and nobody needs an account but you.
              </p>
              <div className="flex flex-wrap gap-3">
                {start}
                <Button size="lg" variant="outline" data-track="games_join" render={<Link href="/play" />}>
                  <Smartphone data-icon="inline-start" aria-hidden="true" /> I have a code
                </Button>
              </div>
              {slow && <p className="text-sm font-bold text-destructive">You&apos;ve opened a lot of rooms. Try again in a little while.</p>}
              {recent.length > 0 && (
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  Your rooms:
                  {recent.map((r) => (
                    <Link
                      key={r.code}
                      href={`/games/tv/${r.code}`}
                      className="rounded-full border-2 border-foreground bg-card px-3 py-0.5 font-mono font-bold"
                    >
                      {r.code}
                      <span className="ml-1 font-sans text-xs font-semibold text-muted-foreground">
                        {r.players} player{r.players === 1 ? '' : 's'}
                      </span>
                    </Link>
                  ))}
                </p>
              )}
            </div>
            <HeroMock />
          </section>
        </div>
      </div>

      <section aria-labelledby="how" className="border-y-2 border-foreground bg-secondary">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-14 md:grid-cols-3">
          <h2 id="how" className="sr-only">
            How it works
          </h2>
          {[
            { icon: Monitor, title: 'Open it on the TV', body: 'A laptop on HDMI, a smart TV browser, or cast a tab. Pick a game.' },
            { icon: Smartphone, title: 'Guests scan the code', body: 'They type their name and they’re in. Works on any phone browser.' },
            { icon: Users, title: 'Play together', body: 'Phones are the buttons, the TV is the show. Scores, timers and reveals are automatic.' },
          ].map((s, i) => (
            <div key={s.title} className="flex gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-card font-display text-xl font-extrabold">
                {i + 1}
              </span>
              <div>
                <h3 className="flex items-center gap-2 font-display text-xl font-extrabold">
                  <s.icon className="size-5" aria-hidden="true" /> {s.title}
                </h3>
                <p className="text-sm leading-relaxed font-medium">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="lineup" className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-20">
        <h2 id="lineup" className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight md:text-5xl">
          The lineup
        </h2>
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {GAME_KINDS.map((k) => {
            const g = GAMES[k]
            return (
              <li key={k} className="flex flex-col gap-3 rounded-3xl bg-card p-5 sticker">
                <span
                  className="flex size-16 items-center justify-center rounded-2xl border-2 border-foreground text-4xl"
                  style={{ background: g.color }}
                  aria-hidden="true"
                >
                  {g.emoji}
                </span>
                <h3 className="font-display text-2xl font-extrabold">
                  <Link href={gamePath(k)} className="underline-offset-4 hover:underline">
                    {g.title}
                  </Link>
                </h3>
                <p className="font-medium">{g.tagline}</p>
                <ol className="flex flex-col gap-1 text-sm text-muted-foreground">
                  {g.howTo.map((h, i) => (
                    <li key={i}>
                      {i + 1}. {h}
                    </li>
                  ))}
                </ol>
                <p className="mt-auto flex flex-wrap gap-2 pt-2 text-xs font-bold">
                  <span className="rounded-full bg-secondary px-2.5 py-1">{g.minPlayers}+ players</span>
                  <span className="rounded-full bg-secondary px-2.5 py-1">{COUNTS[k]}</span>
                </p>
              </li>
            )
          })}
          <li className="flex flex-col gap-3 rounded-3xl bg-pop-soft p-5 sticker">
            <span className="flex size-16 items-center justify-center rounded-2xl border-2 border-foreground bg-card" aria-hidden="true">
              <Baby className="size-8" />
            </span>
            <h3 className="font-display text-2xl font-extrabold">
              <Link href="/games/guess-the-baby" className="underline-offset-4 hover:underline">
                Guess Who&apos;s the Baby
              </Link>
            </h3>
            <p className="font-medium">
              Guests upload a childhood photo before the party, everyone guesses on their phone, and the TV does the big
              reveal. It lives on each party&apos;s Games tab.
            </p>
            <p className="mt-auto pt-2 text-xs font-bold">
              <span className="rounded-full bg-card px-2.5 py-1">Uses your party&apos;s guest list</span>
            </p>
          </li>
        </ul>
      </section>

      <section aria-labelledby="why" className="border-t-2 border-foreground bg-foreground text-primary-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <h2 id="why" className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight md:text-5xl">
              Built for real living rooms
            </h2>
            <p className="text-lg leading-relaxed opacity-90">
              Kids, grandparents and the friend who never installs anything can all play. Content is family friendly,
              answers have no names on screen until the reveal, and the host can remove anyone from the room.
            </p>
          </div>
          <ul className="grid gap-3 text-base font-semibold sm:grid-cols-2">
            {[
              'No app or download',
              'Guests need no account',
              `Up to ${MAX_PLAYERS} players a room`,
              'Rejoin with your name if your phone dies',
              'Colour and shape on every quiz answer',
              'Works with a TV, or phones only',
              'The first player can run it from their phone',
              'Rooms clear themselves after two days',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2 rounded-2xl bg-primary-foreground/10 px-4 py-3">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-pop" aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sprinkles border-t-2 border-foreground bg-pop">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-20 text-center">
          <h2 className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-6xl">
            Write a prompt, ship a game.
          </h2>
          <p className="max-w-lg text-lg font-semibold">
            Every question, prompt and word lives in one file. New packs and whole new games are welcome contributions.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {start}
            <Button
              size="lg"
              variant="outline"
              data-track="games_github"
              render={<a href={`${REPO_URL}/blob/main/lib/games/content.ts`} />}
            >
              <GitHubMark className="size-4" data-icon="inline-start" /> Add your own prompts
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}

/** A TV showing a Quiz Rush question with a phone beside it, drawn in plain HTML. */
function HeroMock() {
  const colors = ['#ff4f8b', '#4f8bff', '#f5b82e', '#2fb380']
  const shapes = ['▲', '◆', '●', '■']
  const answers = ['Spain', 'Brazil', 'Japan', 'Germany']
  return (
    <div className="relative mx-auto w-full max-w-lg animate-pop-in" aria-hidden="true">
      <div className="rounded-3xl border-2 border-foreground bg-foreground p-3 shadow-[6px_6px_0_0_var(--foreground)]">
        <div className="flex flex-col gap-3 rounded-2xl bg-[#17143f] p-4 text-primary-foreground">
          <div className="flex items-center justify-between text-[10px] font-bold opacity-80">
            <span>⚡ Quiz Rush · Round 3 of 10</span>
            <span className="flex size-7 items-center justify-center rounded-full bg-card font-display text-sm text-foreground">12</span>
          </div>
          <p className="text-center font-display text-lg leading-tight font-extrabold">
            Where do people eat 12 grapes at midnight on New Year’s Eve?
          </p>
          <div className="grid grid-cols-2 gap-2">
            {answers.map((a, i) => (
              <span key={a} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-extrabold" style={{ background: colors[i] }}>
                {shapes[i]} {a}
              </span>
            ))}
          </div>
          <div className="flex gap-1">
            {['🦊', '🐼', '🐸', '🦄', '🐙', '🐯'].map((e, i) => (
              <span key={e} className={`flex size-6 items-center justify-center rounded-full bg-card text-xs ${i > 3 ? 'opacity-40' : ''}`}>
                {e}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="mx-auto h-4 w-24 border-x-2 border-foreground bg-foreground/80" />
      <div className="absolute -right-2 -bottom-10 w-32 rotate-6 rounded-[1.6rem] border-2 border-foreground bg-card p-2 shadow-[4px_4px_0_0_var(--foreground)] md:-right-8">
        <div className="flex flex-col gap-1.5 rounded-2xl bg-background p-2">
          <p className="text-center text-[9px] font-bold">🦊 Maya · 1,840</p>
          {answers.map((a, i) => (
            <span key={a} className="rounded-lg px-2 py-1.5 text-[10px] font-extrabold text-white" style={{ background: colors[i] }}>
              {shapes[i]} {a}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
