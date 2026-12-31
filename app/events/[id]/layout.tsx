import Link from 'next/link'
import QRCode from 'qrcode'
import { ChevronLeft, ExternalLink } from 'lucide-react'
import { EventTabs } from '@/components/event-tabs'
import { ShareDialog } from '@/components/share-panel'
import { Button } from '@/components/ui/button'
import { features } from '@/lib/features'
import { accentOf, formatDay, formatTimeRange, inviteMessage } from '@/lib/event-utils'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'

export default async function EventLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const accent = accentOf(event.accent)
  const link = `${await getOrigin()}/i/${event.slug}`
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 320 })

  return (
    <div
      style={{ '--event': accent.color, '--event-soft': accent.soft } as React.CSSProperties}
      className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pt-4 pb-safe-28 sm:pt-6 sm:pb-safe-10"
    >
      <Link
        href="/events"
        className="-mb-3 flex h-8 items-center gap-0.5 self-start text-sm font-bold"
      >
        <ChevronLeft className="size-5" aria-hidden="true" />
        All parties
      </Link>
      <div className="sprinkles flex flex-col gap-4 rounded-3xl bg-event p-5 text-primary-foreground sticker sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-3xl leading-none font-extrabold text-balance sm:text-4xl">
            {event.title}
          </h1>
          <p className="flex flex-wrap gap-2 text-sm font-bold">
            <span className="rounded-full bg-card px-3 py-1 text-foreground">
              {formatDay(event.startsAt, event.timezone, event.country)}
            </span>
            <span className="rounded-full bg-card px-3 py-1 text-foreground">
              {formatTimeRange(event)}
            </span>
            {event.locationName && (
              <span className="rounded-full bg-card px-3 py-1 text-foreground">
                {event.locationName}
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2 self-start sm:self-auto">
          <ShareDialog link={link} qr={qr} message={inviteMessage(event, link)} />
          <Button variant="outline" render={<a href={`/i/${event.slug}`} target="_blank" rel="noreferrer" />}>
            <ExternalLink aria-hidden="true" />
            View invite
          </Button>
        </div>
      </div>
      <EventTabs id={event.id} shown={{ album: features.album, games: features.games }} />
      {children}
    </div>
  )
}
