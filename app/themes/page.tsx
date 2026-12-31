import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { EVENT_KINDS } from '@/lib/event-utils'
import { ART_THEMES, themePicture } from '@/lib/themes'

const GUIDE = 'https://github.com/rithedotsh/seeya-oss/blob/main/themes/README.md'

export const metadata: Metadata = {
  title: 'Animated invite themes',
  description:
    'Free animated party invites for birthdays, baby showers, dinners, holidays and game nights. Pick a theme, send one link, and collect replies.',
  alternates: { canonical: '/themes' },
}

export default function ThemesPage() {
  return (
    <main className="min-h-dvh">
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 pt-safe-6 pb-16">
      <Link href="/" aria-label="Seeya home" className="self-start">
        <Logo />
      </Link>
      <div className="flex max-w-2xl flex-col gap-2">
        <h1 className="font-display text-5xl leading-none font-extrabold tracking-tight">Invite themes</h1>
        <p className="text-lg">Every one moves. Tap a theme to see it full size.</p>
      </div>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {ART_THEMES.map((t) => (
          <li key={t.id}>
            <Link href={`/themes/${t.id}`} className="press flex h-full flex-col overflow-hidden rounded-2xl bg-card sticker">
              <img src={themePicture(t.id)} alt="" width={400} height={440} loading="lazy" className="w-full" />
              <span className="flex flex-col gap-1 border-t-2 border-foreground p-3">
                <span className="font-display text-lg leading-tight font-extrabold">{t.name}</span>
                <span className="text-sm text-muted-foreground">{t.bestFor.map((k) => EVENT_KINDS[k]).join(', ')}</span>
                <span className="text-xs text-muted-foreground">by {t.author}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="flex flex-col items-start gap-3 rounded-2xl bg-card p-5 sticker">
        <h2 className="text-2xl font-extrabold">Draw your own</h2>
        <p className="max-w-2xl leading-relaxed">
          A theme is one small file of shapes and colors, with no code to write. Add yours to Seeya and every host can
          pick it, with your name on it.
        </p>
        <Button variant="outline" render={<a href={GUIDE} />}>
          Read the guide
        </Button>
      </section>
    </div>
    </main>
  )
}
