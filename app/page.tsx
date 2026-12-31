import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { BellRing, CakeSlice, Link2, ListChecks } from 'lucide-react'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { getSession } from '@/lib/session'
import { cn } from '@/lib/utils'

const features = [
  {
    title: 'One link, no app',
    body: 'Guests tap it from WhatsApp or a text and reply in under a minute.',
    icon: Link2,
    className: 'bg-pop -rotate-1',
  },
  {
    title: 'Real headcounts',
    body: 'Adults, kids, ages and allergies roll up into totals you can shop from.',
    icon: CakeSlice,
    className: 'bg-aqua rotate-1',
  },
  {
    title: 'Gentle nudges',
    body: 'See who hasn’t replied and send a friendly reminder in one tap.',
    icon: BellRing,
    className: 'bg-card rotate-1',
  },
  {
    title: 'The rest of the plan',
    body: 'Checklist, budget and food list that grow with the guest list.',
    icon: ListChecks,
    className: 'bg-secondary -rotate-1',
  },
]

export default async function HomePage() {
  const session = await getSession()
  if (session?.user) redirect('/events')

  return (
    <main className="sprinkles min-h-dvh">
      <div className="mx-auto flex max-w-5xl flex-col gap-14 px-5 pt-safe-6 pb-safe-12 md:pt-safe-10">
        <header className="flex items-center justify-between">
          <Logo />
          <Button variant="outline" size="sm" render={<Link href="/sign-in" />}>
            Sign in
          </Button>
        </header>

        <section className="grid items-center gap-10 md:grid-cols-2">
          <div className="flex flex-col items-start gap-6 animate-pop-in">
            <p className="rotate-2 rounded-full border-2 border-foreground bg-aqua px-3 py-1 text-sm font-bold">
              Birthdays · dinners · backyard hangs
            </p>
            <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-7xl">
              Know who&apos;s coming{' '}
              <span className="inline-block -rotate-2 rounded-2xl bg-pop px-2">before</span> you buy
              the cake.
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-pretty">
              One cute invite link for every group chat. RSVPs with the details you actually need.
              Food, tasks and budget that keep up.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" render={<Link href="/sign-up" />}>
                Throw a party
              </Button>
              <Button size="lg" variant="outline" render={<Link href="/sign-in" />}>
                I have an account
              </Button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm animate-pop-in [animation-delay:120ms]">
            <div className="rotate-2 overflow-hidden rounded-3xl bg-card sticker">
              <Image
                src="/party.png"
                alt="Cake, balloons and gifts on a party table"
                width={1024}
                height={1024}
                priority
                className="h-auto w-full"
              />
            </div>
            <p className="absolute -top-4 -left-3 -rotate-6 rounded-xl bg-card px-3 py-2 text-sm font-bold sticker-sm">
              12 kids · 9 adults
            </p>
            <p className="absolute -right-2 -bottom-4 rotate-3 rounded-xl bg-pop px-3 py-2 text-sm font-bold sticker-sm">
              2 peanut-free
            </p>
          </div>
        </section>

        <section aria-label="What seeya does" className="grid gap-5 sm:grid-cols-2">
          {features.map((f, i) => (
            <div
              key={f.title}
              style={{ animationDelay: `${200 + i * 80}ms` }}
              className={cn('flex gap-4 rounded-3xl p-5 sticker animate-pop-in', f.className)}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-card">
                <f.icon className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-xl font-extrabold">{f.title}</h2>
                <p className="leading-relaxed">{f.body}</p>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  )
}
