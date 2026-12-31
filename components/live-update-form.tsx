'use client'

import { useActionState } from 'react'
import { Radio } from 'lucide-react'
import { postUpdate, type UpdateState } from '@/app/actions/messages'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function LiveUpdateForm({
  eventId,
  current,
  postedAgo,
}: {
  eventId: string
  current: string
  postedAgo: string | null
}) {
  const [state, action, pending] = useActionState<UpdateState, FormData>(
    postUpdate.bind(null, eventId),
    null,
  )

  return (
    <form action={action} className="flex flex-col gap-3 rounded-2xl bg-card p-5 sticker">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <Radio className="size-5 text-event" aria-hidden="true" />
            Live update
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Pinned to the top of the invite with a live badge. Rain plan, parking, running late.
          </p>
        </div>
        {postedAgo && (
          <span className="shrink-0 rounded-full bg-event-soft px-3 py-1 text-xs font-bold">
            Posted {postedAgo}
          </span>
        )}
      </div>
      <Label htmlFor="live-update" className="sr-only">
        Update text
      </Label>
      <Textarea
        id="live-update"
        name="announcement"
        defaultValue={current}
        maxLength={600}
        rows={3}
        placeholder="Moving indoors because of rain. Park on Elm St, the driveway is full."
        className="text-base"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="press h-11 rounded-full border-2 border-foreground bg-event px-5 font-bold text-primary-foreground shadow-[3px_3px_0_0_var(--foreground)] disabled:opacity-50"
        >
          {pending ? 'Posting…' : 'Post to invite'}
        </button>
        <p aria-live="polite" className="text-sm font-medium text-muted-foreground">
          {state?.message ?? 'Leave it empty and post to clear it.'}
        </p>
      </div>
    </form>
  )
}
