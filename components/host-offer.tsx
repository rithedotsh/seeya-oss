import Link from 'next/link'
import { cn } from '@/lib/utils'

const COPY = {
  reply: { title: 'Planning something too?', body: 'Make an invite like this. It’s free.' },
  game: { title: 'Want this at your place?', body: 'Host your own party, games included. It’s free.' },
  album: { title: 'Got a party coming up?', body: 'Get an invite and a photo album like this one. It’s free.' },
} as const

/** A quiet nudge for guests who already replied. See lib/new-party.ts for who gets one. */
export function HostOffer({ href, at, className }: { href: string; at: keyof typeof COPY; className?: string }) {
  return (
    <aside
      aria-label="Throw your own party"
      className={cn('flex w-full items-center gap-3 rounded-2xl bg-card p-4 text-left sticker-sm', className)}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="font-bold">{COPY[at].title}</p>
        <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{COPY[at].body}</p>
      </div>
      <Link
        href={href}
        data-track={`offer_${at}`}
        className="press flex h-11 shrink-0 items-center rounded-full bg-secondary px-4 text-sm font-bold text-secondary-foreground sticker-sm"
      >
        Throw your own
      </Link>
    </aside>
  )
}
