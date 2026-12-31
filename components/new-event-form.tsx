import { createEvent } from '@/app/actions/events'
import { SubmitButton } from '@/components/submit-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EVENT_KINDS, TIMEZONES } from '@/lib/event-utils'
import type { NewParty } from '@/lib/new-party'
import { selectClass } from '@/lib/ui'

export function NewEventForm({
  pastEvents,
  start = {},
}: {
  pastEvents: { id: string; title: string }[]
  /** Starting values from a link like "Throw your own" (lib/new-party.ts). */
  start?: NewParty
}) {
  return (
    <form
      action={createEvent}
      className="grid gap-4 rounded-2xl bg-card p-5 sticker md:grid-cols-6 md:items-end"
    >
      {(['theme', 'accent', 'from'] as const).map(
        (key) => start[key] && <input key={key} type="hidden" name={key} value={start[key]} />,
      )}
      <div className="flex flex-col gap-2 md:col-span-2">
        <Label htmlFor="title">Name</Label>
        <Input id="title" name="title" placeholder="Maya turns 5" required maxLength={120} />
      </div>
      <div className="flex flex-col gap-2 md:col-span-2">
        <Label htmlFor="kind">Kind of party</Label>
        <select id="kind" name="kind" className={selectClass} defaultValue={start.kind ?? 'birthday'}>
          {Object.entries(EVENT_KINDS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="date">Date</Label>
        <Input id="date" name="date" type="date" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="time">Start</Label>
        <Input id="time" name="time" type="time" defaultValue="14:00" required />
      </div>
      <div className="flex flex-col gap-2 md:col-span-2">
        <Label htmlFor="timezone">Time zone</Label>
        <select id="timezone" name="timezone" className={selectClass} defaultValue="" required>
          <option value="" disabled>
            Pick a time zone
          </option>
          {TIMEZONES.map((tz) => (
            <option key={tz} value={tz}>
              {tz.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>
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
      {start.theme && (
        <p className="text-sm text-muted-foreground md:col-span-6">The look is already picked. You can change it on the next page.</p>
      )}
      <div className={pastEvents.length > 0 ? 'md:col-span-2' : 'md:col-span-4'}>
        <SubmitButton className="w-full md:w-auto" data-track="create_event">Create event</SubmitButton>
      </div>
    </form>
  )
}
