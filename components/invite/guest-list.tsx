import { Users } from 'lucide-react'

export type GuestChip = { name: string; party: number; maybe: boolean }

// First name and last initial only: enough for guests to see who's coming, without full names
// on a page that can be forwarded.
export function shortName(full: string) {
  const parts = full.replace(/\s+/g, ' ').trim().split(' ')
  if (parts.length < 2) return parts[0] ?? ''
  const last = parts[parts.length - 1]
  return /^(family|fam|and|&)$/i.test(last) ? parts.join(' ') : `${parts[0]} ${last[0].toUpperCase()}.`
}

const SHOWN = 40

export function GuestList({ going, maybe }: { going: GuestChip[]; maybe: number }) {
  if (going.length === 0) return null
  const people = going.reduce((n, g) => n + g.party, 0)
  const shown = going.slice(0, SHOWN)
  return (
    <section aria-label="Who's coming" className="flex flex-col gap-3 rounded-2xl bg-card p-4 sticker">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
        <Users className="size-5 text-event" aria-hidden="true" />
        Who&rsquo;s coming
        <span className="ml-auto font-sans text-sm font-semibold text-muted-foreground">
          {people} {people === 1 ? 'person' : 'people'}
        </span>
      </h2>
      <ul className="flex flex-wrap gap-2">
        {shown.map((g, i) => (
          <li key={i} className="rounded-full bg-event-soft px-3 py-1.5 text-sm font-semibold">
            {g.name}
            {g.party > 1 && <span className="font-normal text-muted-foreground"> +{g.party - 1}</span>}
          </li>
        ))}
        {going.length > SHOWN && (
          <li className="rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground">
            and {going.length - SHOWN} more
          </li>
        )}
      </ul>
      {maybe > 0 && (
        <p className="text-sm text-muted-foreground">
          {maybe} {maybe === 1 ? 'maybe' : 'maybes'} so far.
        </p>
      )}
    </section>
  )
}
