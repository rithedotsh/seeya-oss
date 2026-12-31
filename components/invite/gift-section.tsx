import { Check, ExternalLink, Gift, HandHeart, UtensilsCrossed } from 'lucide-react'
import { claimGift, unclaimGift } from '@/app/actions/gifts'
import { cn, isClaimList } from '@/lib/utils'

type Item = { id: string; title: string; url: string | null; claimedBy: string | null }

export function GiftSection({
  slug,
  mode,
  note,
  fundUrl,
  items,
  myRsvpId,
}: {
  slug: string
  mode: string
  note: string | null
  fundUrl: string | null
  items: Item[]
  myRsvpId: string | null
}) {
  if (mode === 'nogifts') {
    return (
      <section className="flex gap-3 rounded-2xl bg-card p-4 sticker">
        <HandHeart className="mt-0.5 size-6 shrink-0 text-event" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-extrabold">No gifts, please</h2>
          <p className="leading-relaxed text-muted-foreground">
            {note || 'Your company is the present. Truly, please come empty-handed.'}
          </p>
        </div>
      </section>
    )
  }

  if (mode === 'fund' && fundUrl) {
    return (
      <section className="flex flex-col gap-3 rounded-2xl bg-card p-4 sticker">
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
          <Gift className="size-5 text-event" aria-hidden="true" />
          Gifts
        </h2>
        <p className="leading-relaxed text-muted-foreground">
          {note || 'Instead of separate gifts, we’re pooling for one thing we’ll love.'}
        </p>
        <a
          href={fundUrl}
          target="_blank"
          rel="noreferrer nofollow ugc"
          className="press flex h-11 items-center justify-center gap-2 self-start rounded-full bg-event px-5 font-bold text-primary-foreground sticker-sm"
        >
          Chip in
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      </section>
    )
  }

  if (!isClaimList(mode) || items.length === 0) return null

  const bring = mode === 'bring'
  const Icon = bring ? UtensilsCrossed : Gift

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-card p-4 sticker">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
          <Icon className="size-5 text-event" aria-hidden="true" />
          {bring ? 'What to bring' : 'Wishlist'}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {note || (bring ? 'Pick one so nothing doubles up.' : 'Totally optional. Claim one so nothing doubles up.')}
          {!myRsvpId && (bring ? ' RSVP first to pick one.' : ' RSVP first to claim an item.')}
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-border">
        {items.map((g) => {
          const mine = myRsvpId !== null && g.claimedBy === myRsvpId
          const taken = Boolean(g.claimedBy) && !mine
          return (
            <li key={g.id} className={cn('flex items-center gap-3 py-2.5', taken && 'opacity-50')}>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className={cn('font-medium', taken && 'line-through')}>{g.title}</span>
                {g.url && !taken && (
                  <a
                    href={g.url}
                    target="_blank"
                    rel="noreferrer nofollow ugc"
                    className="text-xs font-semibold text-event underline underline-offset-2"
                  >
                    See it
                  </a>
                )}
              </div>
              {taken ? (
                <span className="text-xs font-bold uppercase">Taken</span>
              ) : mine ? (
                <form action={unclaimGift.bind(null, slug, g.id)}>
                  <button
                    type="submit"
                    className="press flex h-10 items-center gap-1.5 rounded-full bg-event px-3 text-sm font-bold text-primary-foreground sticker-sm"
                  >
                    <Check className="size-4" aria-hidden="true" />
                    You&apos;re bringing it
                    <span className="sr-only">, tap to undo</span>
                  </button>
                </form>
              ) : myRsvpId ? (
                <form action={claimGift.bind(null, slug, g.id)}>
                  <button
                    type="submit"
                    className="press h-10 rounded-full border-2 border-foreground bg-background px-4 text-sm font-bold"
                  >
                    I&apos;ll bring it
                  </button>
                </form>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
