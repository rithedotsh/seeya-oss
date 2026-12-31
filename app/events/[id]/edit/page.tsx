import { and, asc, eq } from 'drizzle-orm'
import { deleteEvent, rotateLink } from '@/app/actions/events'
import { ConfirmAction } from '@/components/confirm-action'
import { CustomLinkForm } from '@/components/custom-link-form'
import { EventEditor } from '@/components/event-editor'
import { GiftManager } from '@/components/gift-manager'
import { db } from '@/lib/db'
import { gifts, rsvps } from '@/lib/db/schema'
import { PhotoManager } from '@/components/photo-manager'
import { Button } from '@/components/ui/button'
import { partsInZone } from '@/lib/event-utils'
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
      <PhotoManager eventId={event.id} slug={event.slug} initial={event.photos} />
      <GiftManager
        eventId={event.id}
        mode={event.giftMode}
        note={event.giftNote ?? ''}
        fundUrl={event.fundUrl ?? ''}
        items={giftItems}
      />
      <EventEditor
        event={{
          id: event.id,
          title: event.title,
          kind: event.kind,
          hostName: event.hostName ?? '',
          date: start.day,
          startTime: start.time,
          endTime: end,
          timezone: event.timezone,
          locationName: event.locationName ?? '',
          address: event.address ?? '',
          hideAddress: event.hideAddress,
          showGuests: event.showGuests,
          comments: event.comments,
          emailGuests: event.emailGuests,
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

      <section className="flex flex-col gap-4 rounded-2xl p-5 ring-1 ring-destructive/30">
        <h2 className="text-lg font-semibold">Link and cleanup</h2>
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
      </section>
    </div>
  )
}
