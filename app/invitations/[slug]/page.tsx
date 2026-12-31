import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, Check } from 'lucide-react'
import { CopyText } from '@/components/pages/copy-text'
import { Heading } from '@/components/pages/heading'
import { BreadcrumbLd } from '@/components/pages/json-ld'
import { OccasionInvite } from '@/components/pages/occasion-invite'
import { Breadcrumbs, SiteFooter, SiteHeader } from '@/components/pages/site-shell'
import { Button } from '@/components/ui/button'
import { whenOf } from '@/lib/checklist'
import { features } from '@/lib/features'
import { newPartyHref } from '@/lib/new-party'
import { OCCASIONS, occasionOf } from '@/lib/occasions'
import { PARTY_THEMES } from '@/lib/party-ideas'
import { starterOf } from '@/lib/party-starters'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return OCCASIONS.map((o) => ({ slug: o.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const occasion = occasionOf((await params).slug)
  if (!occasion) return {}
  return {
    title: occasion.title,
    description: occasion.description,
    alternates: { canonical: `/invitations/${occasion.slug}` },
  }
}

const PARENT = { href: '/invitations', name: 'Invitations' }
// The food table is worked out for this many people.
const ADULTS = 12
const KIDS = 8

export default async function OccasionPage({ params }: Props) {
  const occasion = occasionOf((await params).slug)
  if (!occasion) notFound()
  const party = starterOf(occasion.slug)
  const tasks = [...party.tasks].sort((a, b) => a.offset - b.offset)
  const themes = occasion.themes.flatMap((id) => PARTY_THEMES.find((t) => t.id === id) ?? [])
  const href = newPartyHref({ start: occasion.slug, from: 'search' })
  const track = `occasion_${occasion.slug}`

  return (
    <main className="min-h-dvh overflow-x-clip">
      <BreadcrumbLd parent={PARENT} name={occasion.name} path={`/invitations/${occasion.slug}`} />
      <div className="sprinkles">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 pt-safe-6 pb-16 md:pt-safe-8 md:pb-24">
          <SiteHeader />
          <section className="grid items-center gap-12 md:grid-cols-[1.15fr_1fr]">
            <div className="flex flex-col items-start gap-6">
              <Breadcrumbs parent={PARENT} name={occasion.name} />
              <h1 className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                {occasion.h1.split(/(sign-up)/).map((part, i) =>
                  i % 2 ? (
                    <span key={i} className="whitespace-nowrap">
                      {part}
                    </span>
                  ) : (
                    part
                  ),
                )}
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-pretty md:text-xl">{occasion.lead}</p>
              <div className="flex flex-wrap gap-3">
                <Button size="lg" data-track={track} render={<Link href={href} />}>
                  Start this party, it’s free
                  <ArrowRight data-icon="inline-end" aria-hidden="true" />
                </Button>
                <Button size="lg" variant="outline" data-track={`${track}_demo`} render={<a href="/demo" rel="nofollow" />}>
                  See a live demo
                </Button>
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                {['No app for guests', 'No guest accounts', 'No ads'].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5">
                    <Check className="size-4" aria-hidden="true" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <OccasionInvite occasion={occasion} question={party.questions[0]?.label} />
          </section>
        </div>
      </div>

      <section className="border-y-2 border-foreground bg-secondary">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 md:grid-cols-3">
          {occasion.points.map((p) => (
            <div key={p.title} className="flex flex-col gap-2">
              <h2 className="font-display text-2xl leading-tight font-extrabold">{p.title}</h2>
              <p className="leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-20 px-5 py-20">
        <section aria-labelledby="ready" className="flex flex-col gap-8">
          <Heading id="ready" title="Already filled in for you">
            The button above makes a party with all of this in it. Edit or delete anything.
          </Heading>
          <div className="grid items-start gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-4 rounded-3xl bg-card p-6 sticker">
              <h3 className="font-display text-xl font-extrabold">To-do list</h3>
              <ul className="flex flex-col divide-y divide-border">
                {tasks.map((t) => (
                  <li key={t.title} className="flex justify-between gap-4 py-2">
                    <span className="font-medium">{t.title}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">{whenOf(t.offset)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-5">
              {party.bring && (
                <div className="flex flex-col gap-3 rounded-3xl bg-pop-soft p-6 sticker">
                  <h3 className="font-display text-xl font-extrabold">Sign-up list</h3>
                  <ul className="flex flex-wrap gap-2 text-sm font-semibold">
                    {party.bring.items.map((item) => (
                      <li key={item} className="rounded-full border-2 border-foreground bg-card px-3 py-1">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {party.menu.length > 0 && (
                <div className="flex flex-col gap-4 rounded-3xl bg-card p-6 sticker">
                  <div>
                    <h3 className="font-display text-xl font-extrabold">{party.bring ? 'What you supply' : 'How much food to get'}</h3>
                    <p className="text-sm text-muted-foreground">
                      For {ADULTS} adults and {KIDS} kids. It changes as people reply.{' '}
                      <Link href="/tools/party-food-calculator" className="underline underline-offset-4">
                        Try your own numbers
                      </Link>
                    </p>
                  </div>
                  <ul className="flex flex-col divide-y divide-border">
                    {party.menu.map((m) => (
                      <li key={m.name} className="flex justify-between gap-4 py-2">
                        <span className="font-medium">{m.name}</span>
                        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                          {Math.ceil(m.perAdult * ADULTS + m.perKid * KIDS)} {m.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {party.questions.length > 0 && (
                <div className="flex flex-col gap-3 rounded-3xl bg-card p-6 sticker">
                  <h3 className="font-display text-xl font-extrabold">Asked on the reply form</h3>
                  <ul className="flex list-disc flex-col gap-1 pl-5 font-medium">
                    <li>Adults, kids and ages</li>
                    <li>Allergies</li>
                    {party.questions.map((q) => (
                      <li key={q.id}>{q.label}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>

        <section aria-labelledby="wording" className="flex flex-col gap-8">
          <Heading id="wording" title={`${occasion.name} invitation wording`}>
            Copy one and change the names, date and place, or{' '}
            <Link href="/tools/invitation-wording" className="font-semibold underline underline-offset-4">
              let the wording maker fill them in
            </Link>
            .
          </Heading>
          <ul className="grid gap-5 md:grid-cols-2">
            {occasion.wording.map((w) => (
              <li key={w.label} className="flex flex-col gap-3 rounded-3xl bg-card p-6 sticker">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-xl font-extrabold">{w.label}</h3>
                  <CopyText text={w.text} label={w.label} />
                </div>
                <p className="text-lg leading-relaxed">{w.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="themes" className="flex flex-col gap-8">
          <Heading id="themes" title="Theme ideas">
            Each one comes with decor, food and activities on your party’s Plan page.
          </Heading>
          <ul className="grid gap-5 md:grid-cols-3">
            {themes.map((t) => (
              <li key={t.id} className="flex flex-col overflow-hidden rounded-3xl bg-card sticker">
                <span className="flex h-16 border-b-2 border-foreground" aria-hidden="true">
                  {t.palette.map((c) => (
                    <span key={c} className="flex-1" style={{ background: c }} />
                  ))}
                </span>
                <div className="flex flex-col gap-3 p-5">
                  <h3 className="font-display text-xl font-extrabold">{t.name}</h3>
                  <p className="leading-relaxed">{t.blurb}</p>
                  <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
                    {[...t.decor.slice(0, 2), ...t.activities.slice(0, 2)].map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {features.games && (
          <section className="flex flex-col items-start gap-4 rounded-3xl bg-foreground p-8 text-primary-foreground md:p-12">
            <h2 className="font-display text-3xl leading-tight font-extrabold md:text-4xl">
              A game for the party: {occasion.game.title}
            </h2>
            <p className="max-w-xl text-lg leading-relaxed">{occasion.game.body}</p>
            <Button className="bg-pop text-foreground" data-track={`${track}_game`} render={<Link href={occasion.game.href} />}>
              See how it works
            </Button>
          </section>
        )}

        <section aria-labelledby="faq" className="flex max-w-3xl flex-col gap-6">
          <Heading id="faq" title="Questions hosts ask" />
          <dl className="flex flex-col gap-6">
            {occasion.faq.map((f) => (
              <div key={f.q} className="flex flex-col gap-1">
                <dt className="font-display text-xl font-extrabold">{f.q}</dt>
                <dd className="text-lg leading-relaxed">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="sprinkles border-t-2 border-foreground bg-pop">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-5 py-20 text-center">
          <h2 className="font-display text-4xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-5xl">
            Pick a date. The rest is started.
          </h2>
          <Button size="lg" data-track={`${track}_bottom`} render={<Link href={href} />}>
            Start this party
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </section>
      <SiteFooter />
    </main>
  )
}
