import { createEvent } from '@/app/actions/events'
import { PlaceFields } from '@/components/place-fields'
import { SubmitButton } from '@/components/submit-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { EVENT_KINDS } from '@/lib/event-utils'
import { MAX_LINK_WORDS, type NewParty } from '@/lib/new-party'
import { starterOf } from '@/lib/party-starters'
import { selectClass } from '@/lib/ui'

export function NewEventForm({
  pastEvents,
  start = {},
}: {
  pastEvents: { id: string; title: string }[]
  /** Starting values from a link like "Throw your own" (lib/new-party.ts). */
  start?: NewParty
}) {
  const ready = start.start ? starterOf(start.start) : null
  return (
    <form
      action={createEvent}
      className="grid gap-4 rounded-2xl bg-card p-5 sticker md:grid-cols-6 md:items-end"
    >
      {(['start', 'theme', 'accent', 'from'] as const).map(
        (key) => start[key] && <input key={key} type="hidden" name={key} value={start[key]} />,
      )}
      <div className="flex flex-col gap-2 md:col-span-2">
        <Label htmlFor="title">Name</Label>
        <Input id="title" name="title" placeholder="Maya turns 5" defaultValue={start.title ?? ready?.title} required maxLength={120} />
      </div>
      <div className="flex flex-col gap-2 md:col-span-2">
        <Label htmlFor="kind">Kind of party</Label>
        <select id="kind" name="kind" className={selectClass} defaultValue={start.kind ?? ready?.kind ?? 'birthday'}>
          {Object.entries(EVENT_KINDS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="date">Date</Label>
        <Input id="date" name="date" type="date" defaultValue={start.date} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="time">Start</Label>
        <Input id="time" name="time" type="time" defaultValue={start.time ?? ready?.time ?? '14:00'} required />
      </div>
      <PlaceFields className="md:col-span-2" />
      {start.description && (
        <div className="flex flex-col gap-2 md:col-span-6">
          <Label htmlFor="description">Words on the invite</Label>
          <Textarea id="description" name="description" defaultValue={start.description} maxLength={MAX_LINK_WORDS} rows={3} />
        </div>
      )}
      {pastEvents.length > 0 && (
        <div className="flex flex-col gap-2 md:col-span-2">
          <Label htmlFor="copyFrom">Start from</Label>
          <select id="copyFrom" name="copyFrom" className={selectClass} defaultValue="">
            <option value="">A fresh template</option>
            {pastEvents.map((e) => (
              <option key={e.id} value={e.id}>
                Copy of {e.title}
              </option>
            ))}
          </select>
        </div>
      )}
      {(ready || start.theme) && (
        <p className="text-sm text-muted-foreground md:col-span-6">{ready
            ? 'The look, to-dos and food are already filled in. You can change everything on the next page.'
            : 'The look is already picked. You can change it on the next page.'}</p>
      )}
      <div className={pastEvents.length > 0 ? 'md:col-span-6' : 'md:col-span-2'}>
        <SubmitButton className="w-full md:w-auto" data-track="create_event">Create event</SubmitButton>
      </div>
    </form>
  )
}
