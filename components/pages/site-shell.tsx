import Link from 'next/link'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { features } from '@/lib/features'
import { GAME_PAGES } from '@/lib/game-pages'
import { OCCASIONS } from '@/lib/occasions'

// Header and footer for the public pages search engines find. These pages don't look at who is
// signed in, so they can be served from cache.

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between gap-3">
      <Link href="/" aria-label="Seeya home">
        <Logo />
      </Link>
      <nav className="flex items-center gap-3 sm:gap-5">
        {features.signups && (
          <Link href="/invitations" className="hidden text-sm font-bold underline-offset-4 hover:underline sm:inline">
            Invitations
          </Link>
        )}
        {features.games && (
          <Link href="/games" className="text-sm font-bold underline-offset-4 hover:underline">
            Games
          </Link>
        )}
        <Button variant="outline" size="sm" render={<Link href="/sign-in" />}>
          Sign in
        </Button>
      </nav>
    </header>
  )
}

export function Breadcrumbs({ parent, name }: { parent: { href: string; name: string }; name: string }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <li>
          <Link href={parent.href} className="underline underline-offset-4">
            {parent.name}
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page">{name}</li>
      </ol>
    </nav>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-foreground bg-background">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 pt-12 pb-safe-10 text-sm sm:grid-cols-3">
        {features.signups && (
          <FooterList title="Invitations" links={OCCASIONS.map((o) => ({ href: `/invitations/${o.slug}`, name: o.name }))} />
        )}
        {features.games && (
          <FooterList title="Party games" links={GAME_PAGES.map((g) => ({ href: `/games/${g.slug}`, name: g.name }))} />
        )}
        <FooterList
          title="Seeya"
          links={[
            { href: '/', name: 'Home' },
            { href: '/themes', name: 'Invite themes' },
            { href: '/tools', name: 'Free party tools' },
            { href: '/assistants', name: 'Use it with ChatGPT or Claude' },
            ...(features.games ? [{ href: '/play', name: 'Join a game' }] : []),
            { href: '/support', name: 'Get help' },
            { href: '/privacy', name: 'Privacy' },
            { href: '/terms', name: 'Terms' },
          ]}
        />
      </div>
    </footer>
  )
}

function FooterList({ title, links }: { title: string; links: { href: string; name: string }[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="font-display text-lg font-extrabold">{title}</h2>
      <ul className="flex flex-col">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-block py-1 font-medium underline-offset-4 hover:underline">
              {l.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
