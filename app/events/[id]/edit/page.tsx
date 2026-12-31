import { and, asc, eq } from 'drizzle-orm'
import Link from 'next/link'
import { ChevronDown, ChevronRight, ClipboardList, ExternalLink, Printer } from 'lucide-react'
import { deleteEvent, rotateLink } from '@/app/actions/events'
import { ConfirmAction } from '@/components/confirm-action'
import { CustomLinkForm } from '@/components/custom-link-form'
import { EventEditor } from '@/components/event-editor'
import { GiftManager } from '@/components/gift-manager'
import { countryOf } from '@/lib/countries'
import { db } from '@/lib/db'
import { gifts, rsvps } from '@/lib/db/schema'
import { PhotoManager } from '@/components/photo-manager'
import { partsInZone } from '@/lib/event-utils'
import { themeChoices } from '@/lib/themes'
import { features } from '@/lib/features'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'

export const metadata = { title: 'Edit invite' }

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const origin = await getOrigin()
  const event = await getOwnedEvent(id, user.id)
  const start = partsInZone(event.startsAt, event.timezone)
  const end = event.endsAt ? partsInZone(event.endsAt, event.timezone).time : ''
  const giftItems = await db
    .select({ id: gifts.id, title: gifts.title, url: gifts.url, claimedBy: rsvps.name })
    .from(gifts)
    .leftJoin(rsvps, eq(rsvps.id, gifts.claimedByRsvpId))
    .where(and(eq(gifts.eventId, event.id), eq(gifts.userId, user.id)))
    .orderBy(asc(gifts.createdAt))

  return (
    <div className="flex flex-col gap-8">
      <Link href={`/events/${event.id}/plan`} className="press flex items-center gap-3 rounded-xl bg-card p-4 sticker">
        <ClipboardList className="size-5 shrink-0 text-event" aria-hidden="true" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold">Plan the party</span>
          <span className="text-sm text-muted-foreground">Theme ideas, AI planner, to-dos, food and budget</span>
        </span>
        <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
      </Link>
      {/* Nothing about the party or this server goes along: it's a plain link, opened without a referrer. */}
      {features.printLink && (
        <a
          href="https://seeya.events/prints"
          target="_blank"
          rel="noopener noreferrer"
          className="-mt-4 flex items-center gap-3 rounded-xl border-2 border-dashed border-neutral-400 bg-neutral-200 p-4 text-neutral-600"
        >
          <Printer className="size-5 shrink-0" aria-hidden="true" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
              Print shop
              <span className="rounded-full border border-current px-2 py-0.5 text-xs">Only on seeya.events</span>
            </span>
            <span className="text-sm">Order printed cards, welcome boards, stickers and return gifts for any party. No account needed.</span>
          </span>
          <ExternalLink className="size-5 shrink-0" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      )}
      <PhotoManager eventId={event.id} slug={event.slug} initial={event.photos} />
      <EventEditor
        themes={themeChoices()}
        event={{
          id: event.id,
          title: event.title,
          kind: event.kind,
          hostName: event.hostName ?? '',
          date: start.day,
          startTime: start.time,
          endTime: end,
          timezone: event.timezone,
          country: countryOf(event.country).code,
          currency: event.currency,
          locationName: event.locationName ?? '',
          address: event.address ?? '',
          hideAddress: event.hideAddress,
          showGuests: event.showGuests,
          comments: event.comments,
          emailGuests: event.emailGuests,
          guestChat: event.guestChat,
          photoAlbumUrl: event.photoAlbumUrl ?? '',
          description: event.description ?? '',
          announcement: event.announcement ?? '',
          rsvpDeadline: event.rsvpDeadline ?? '',
          kidsCap: event.kidsCap ? String(event.kidsCap) : '',
          accent: event.accent,
          theme: event.theme,
          status: event.status,
          questions: event.questions,
        }}
      />

      <GiftManager
        eventId={event.id}
        mode={event.giftMode}
        note={event.giftNote ?? ''}
        fundUrl={event.fundUrl ?? ''}
        items={giftItems}
      />

      <details className="group rounded-2xl p-5 ring-1 ring-foreground/15 open:ring-destructive/30">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span className="flex flex-col">
            <span className="text-lg font-semibold">Invite link and delete</span>
            <span className="text-sm text-muted-foreground">Change the link, make a new one, or delete the party</span>
          </span>
          <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="mt-4 flex flex-col gap-4">
          <CustomLinkForm eventId={event.id} slug={event.slug} origin={origin} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Shared the link somewhere it should not be? Make a new one. The old link stops working
              and replies are kept.
            </p>
            <ConfirmAction
              action={rotateLink.bind(null, event.id)}
              title="Make a new invite link?"
              body={`The link you already shared (${origin.replace(/^https?:\/\//, '')}/i/${event.slug}) stops working right away, so anyone who hasn't replied yet can't open it. Replies so far are kept.`}
              confirmLabel="Make a new link"
              variant="outline"
            >
              Make a new link
            </ConfirmAction>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Delete the event, its replies, guest list and plan. This cannot be undone. To keep it as
              a template, set it to Archived instead.
            </p>
            <ConfirmAction
              action={deleteEvent.bind(null, event.id)}
              title={`Delete “${event.title}”?`}
              body="Every reply, the guest list, photos and the plan are deleted for good, and the invite link stops working. This cannot be undone."
              confirmLabel="Delete event"
              variant="destructive"
            >
              Delete event
            </ConfirmAction>
          </div>
        </div>
      </details>
    </div>
  )
}
