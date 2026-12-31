import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { OccasionPicture } from '@/components/pages/occasion-invite'
import { SiteFooter, SiteHeader } from '@/components/pages/site-shell'
import { Button } from '@/components/ui/button'
import { newPartyHref } from '@/lib/new-party'
import { OCCASIONS } from '@/lib/occasions'

export const metadata: Metadata = {
  title: 'Free online party invitations with RSVP',
  description:
    'Pick your kind of party and start with the invite, to-dos and food already filled in. Guests reply from one link, no app or account. Free, no ads.',
  alternates: { canonical: '/invitations' },
}

export default function InvitationsPage() {
  return (
    <main className="min-h-dvh overflow-x-clip">
      <div className="sprinkles">
        <div className="mx-auto flex max-w-6xl flex-col gap-12 px-5 pt-safe-6 pb-16 md:pt-safe-8 md:pb-24">
          <SiteHeader />
          <div className="flex flex-col gap-4">
            <h1 className="max-w-3xl font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-7xl">
              What are you celebrating?
            </h1>
            <p className="max-w-xl text-lg leading-relaxed font-medium">
              Pick one and your party starts with the invite, the to-do list and the food already filled in. Change
              anything you like.
            </p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {OCCASIONS.map((o) => (
              <li key={o.slug}>
                <Link href={`/invitations/${o.slug}`} className="press flex h-full flex-col overflow-hidden rounded-3xl bg-card sticker">
                  <OccasionPicture occasion={o} className="h-44 w-full border-b-2 border-foreground" />
                  <span className="flex flex-1 flex-col gap-1 p-5">
                    <span className="font-display text-2xl font-extrabold">{o.name}</span>
                    <span className="leading-relaxed">{o.lead}</span>
                  </span>
                </Link>
              </li>
            ))}
            <li className="flex flex-col items-start justify-center gap-4 rounded-3xl bg-pop p-6 sticker">
              <h2 className="font-display text-2xl leading-tight font-extrabold">Something else?</h2>
              <p className="font-medium">Dinner, housewarming, graduation, a goodbye. Start with a blank invite.</p>
              <Button data-track="invitations_blank" render={<Link href={newPartyHref({ kind: 'other', from: 'search' })} />}>
                Start a party
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            </li>
          </ul>
        </div>
      </div>
      <SiteFooter />
    </main>
  )
}
