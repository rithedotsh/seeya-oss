'use client'

import { useActionState, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { updateEvent, type SaveState } from '@/app/actions/events'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { Question } from '@/lib/db/schema'
import { ACCENTS, EVENT_KINDS, TIMEZONES, newQuestion } from '@/lib/event-utils'
import { THEMES } from '@/lib/invite'
import { checkboxClass, selectClass } from '@/lib/ui'
import { cn } from '@/lib/utils'

type EditorEvent = {
  id: string
  title: string
  kind: string
  hostName: string
  date: string
  startTime: string
  endTime: string
  timezone: string
  locationName: string
  address: string
  hideAddress: boolean
  showGuests: boolean
  comments: boolean
  emailGuests: boolean
  guestChat: boolean
  photoAlbumUrl: string
  description: string
  announcement: string
  rsvpDeadline: string
  kidsCap: string
  accent: string
  theme: string
  status: string
  questions: Question[]
}

export function EventEditor({ event }: { event: EditorEvent }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(
    updateEvent.bind(null, event.id),
    null,
  )
  const [questions, setQuestions] = useState<Question[]>(event.questions)
  const [accent, setAccent] = useState(event.accent)
  const [theme, setTheme] = useState(event.theme)

  const updateQ = (i: number, patch: Partial<Question>) =>
    setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)))
  const moveQ = (i: number, d: number) =>
    setQuestions((qs) => {
      const next = [...qs]
      const [q] = next.splice(i, 1)
      next.splice(i + d, 0, q)
      return next
    })

  return (
    <form action={action} className="flex flex-col gap-8">
      <input type="hidden" name="questions" value={JSON.stringify(questions)} />

      <Fieldset legend="The basics">
        <Field label="Event name" id="title" className="md:col-span-2">
          <Input id="title" name="title" defaultValue={event.title} required maxLength={120} />
        </Field>
        <Field label="Kind of party" id="kind">
          <select id="kind" name="kind" defaultValue={event.kind} className={selectClass}>
            {Object.entries(EVENT_KINDS).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Hosted by" id="hostName" hint="Shown on the invite">
          <Input id="hostName" name="hostName" defaultValue={event.hostName} placeholder="The Garcias" />
        </Field>
        <Field label="Date" id="date">
          <Input id="date" name="date" type="date" defaultValue={event.date} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts" id="startTime">
            <Input id="startTime" name="startTime" type="time" defaultValue={event.startTime} required />
          </Field>
          <Field label="Ends" id="endTime">
            <Input id="endTime" name="endTime" type="time" defaultValue={event.endTime} />
          </Field>
        </div>
        <Field label="Time zone" id="timezone">
          <select id="timezone" name="timezone" defaultValue={event.timezone} className={selectClass}>
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz.replace('_', ' ')}
              </option>
            ))}
          </select>
        </Field>
      </Fieldset>

      <Fieldset legend="Where">
        <Field label="Place name" id="locationName" hint="Always shown, e.g. “Our house”">
          <Input id="locationName" name="locationName" defaultValue={event.locationName} />
        </Field>
        <Field label="Street address" id="address" hint="Or paste a Google Maps link">
          <Input id="address" name="address" defaultValue={event.address} autoComplete="off" />
        </Field>
        <label className="flex items-start gap-3 text-sm md:col-span-2">
          <input
            type="checkbox"
            name="hideAddress"
            defaultChecked={event.hideAddress}
            className={cn(checkboxClass, 'mt-0.5')}
          />
          <span className="leading-relaxed">
            <span className="font-medium">Only show the address after someone RSVPs.</span>{' '}
            <span className="text-muted-foreground">
              Good for parties at home when the link might be forwarded.
            </span>
          </span>
        </label>
      </Fieldset>

      <Fieldset legend="The invite">
        <Field label="Details" id="description" className="md:col-span-2" hint="What to expect, what to bring, parking">
          <Textarea id="description" name="description" defaultValue={event.description} rows={5} />
        </Field>
        <Field
          label="Update for guests"
          id="announcement"
          className="md:col-span-2"
          hint="Shown at the top of the invite, e.g. “Moved indoors because of rain”"
        >
          <Input id="announcement" name="announcement" defaultValue={event.announcement} />
        </Field>
        <fieldset className="flex flex-col gap-2 md:col-span-2">
          <legend className="mb-2 text-sm font-medium">Color</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(ACCENTS).map(([k, a]) => (
              <label
                key={k}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm sticker',
                  accent === k && 'ring-2 ring-foreground',
                )}
              >
                <input
                  type="radio"
                  name="accent"
                  value={k}
                  checked={accent === k}
                  onChange={() => setAccent(k)}
                  className="sr-only"
                />
                <span className="size-4 rounded-full" style={{ backgroundColor: a.color }} aria-hidden="true" />
                {a.label}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-2 md:col-span-2">
          <legend className="mb-2 text-sm font-medium">Invite animation</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(THEMES).map(([k, t]) => (
              <label
                key={k}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm sticker',
                  theme === k && 'bg-foreground text-background',
                )}
              >
                <input
                  type="radio"
                  name="theme"
                  value={k}
                  checked={theme === k}
                  onChange={() => setTheme(k)}
                  className="sr-only"
                />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>
      </Fieldset>

      <Fieldset legend="Replies">
        <Field label="Reply by" id="rsvpDeadline" hint="The form closes after this day">
          <Input id="rsvpDeadline" name="rsvpDeadline" type="date" defaultValue={event.rsvpDeadline} />
        </Field>
        <Field label="Kid spots" id="kidsCap" hint="Leave empty for no limit. Extra kids go on a waitlist.">
          <Input id="kidsCap" name="kidsCap" type="number" min={1} max={500} defaultValue={event.kidsCap} />
        </Field>
        <Field label="Status" id="status">
          <select id="status" name="status" defaultValue={event.status} className={selectClass}>
            <option value="open">Open for replies</option>
            <option value="closed">Closed (invite still visible)</option>
            <option value="archived">Archived (keep as a template)</option>
          </select>
        </Field>
      </Fieldset>

      <details className="group flex flex-col gap-8 rounded-2xl border-2 border-dashed border-foreground/25 p-4 open:border-solid open:border-transparent open:p-0">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 group-open:mb-8 [&::-webkit-details-marker]:hidden">
          <span className="flex flex-col">
            <span className="text-lg font-semibold">More options</span>
            <span className="text-sm text-muted-foreground">
              Who&rsquo;s coming list, comments, private messages, reminder emails, photo album link and extra questions
            </span>
          </span>
          <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="flex flex-col gap-8">
          <Fieldset legend="Guests">
            <label className="flex items-start gap-3 text-sm md:col-span-2">
              <input type="checkbox" name="showGuests" defaultChecked={event.showGuests} className={cn(checkboxClass, 'mt-0.5')} />
              <span className="leading-relaxed">
                <span className="font-medium">Show who&rsquo;s coming on the invite.</span>{' '}
                <span className="text-muted-foreground">First names and last initials of guests who said yes.</span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm md:col-span-2">
              <input type="checkbox" name="comments" defaultChecked={event.comments} className={cn(checkboxClass, 'mt-0.5')} />
              <span className="leading-relaxed">
                <span className="font-medium">Let guests comment on the invite.</span>{' '}
                <span className="text-muted-foreground">You can delete any comment from the invite page.</span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm md:col-span-2">
              <input type="checkbox" name="guestChat" defaultChecked={event.guestChat} className={cn(checkboxClass, 'mt-0.5')} />
              <span className="leading-relaxed">
                <span className="font-medium">Let guests message you privately.</span>{' '}
                <span className="text-muted-foreground">Guests who replied get a private chat with you on the invite. Other guests can&rsquo;t see it.</span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm md:col-span-2">
              <input type="checkbox" name="emailGuests" defaultChecked={event.emailGuests} className={cn(checkboxClass, 'mt-0.5')} />
              <span className="leading-relaxed">
                <span className="font-medium">Email guests a reminder the day before, and a link when the album is up.</span>{' '}
                <span className="text-muted-foreground">Only guests who add their email when they reply.</span>
              </span>
            </label>
          </Fieldset>

          <Fieldset legend="Photos">
            <Field
              label="Shared photo album"
              id="photoAlbumUrl"
              className="md:col-span-2"
              hint="Google Photos, iCloud or Dropbox link where guests can add and see party photos"
            >
              <Input
                id="photoAlbumUrl"
                name="photoAlbumUrl"
                type="url"
                inputMode="url"
                defaultValue={event.photoAlbumUrl}
                placeholder="https://photos.app.goo.gl/…"
              />
            </Field>
          </Fieldset>

          <section className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">Questions for guests</h2>
                <p className="text-sm text-muted-foreground">
                  Name, adults and kids, each kid’s age and gender, food preference and allergies are always asked.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQuestions((qs) => [...qs, newQuestion()])}
                disabled={questions.length >= 12}
              >
                <Plus aria-hidden="true" />
                Add question
              </Button>
            </div>
            {questions.length === 0 && (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No extra questions.
              </p>
            )}
            <ol className="flex flex-col gap-3">
              {questions.map((q, i) => (
                <li key={q.id} className="flex flex-col gap-3 rounded-xl bg-card p-4 sticker">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div className="flex flex-1 flex-col gap-2">
                      <Label htmlFor={`q-${q.id}`}>Question</Label>
                      <Input
                        id={`q-${q.id}`}
                        value={q.label}
                        onChange={(e) => updateQ(i, { label: e.target.value })}
                        placeholder="Can you bring a dish?"
                      />
                    </div>
                    <div className="flex flex-col gap-2 sm:w-40">
                      <Label htmlFor={`qt-${q.id}`}>Answer type</Label>
                      <select
                        id={`qt-${q.id}`}
                        value={q.type}
                        onChange={(e) => updateQ(i, { type: e.target.value as Question['type'] })}
                        className={selectClass}
                      >
                        <option value="text">Short text</option>
                        <option value="yesno">Yes or no</option>
                        <option value="choice">Pick one</option>
                      </select>
                    </div>
                  </div>
                  {q.type === 'choice' && (
                    <div className="flex flex-col gap-2">
                      <Label htmlFor={`qo-${q.id}`}>Choices, separated by commas</Label>
                      <Input
                        id={`qo-${q.id}`}
                        defaultValue={(q.options ?? []).join(', ')}
                        onBlur={(e) =>
                          updateQ(i, {
                            options: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="Pizza, Pasta, No preference"
                      />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={q.required}
                        onChange={(e) => updateQ(i, { required: e.target.checked })}
                        className={checkboxClass}
                      />
                      Required
                    </label>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Move up"
                        disabled={i === 0}
                        onClick={() => moveQ(i, -1)}
                      >
                        <ArrowUp aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Move down"
                        disabled={i === questions.length - 1}
                        onClick={() => moveQ(i, 1)}
                      >
                        <ArrowDown aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Remove question"
                        onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

        </div>
      </details>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Saving…' : 'Save changes'}
        </Button>
        <p
          role="status"
          className={cn('text-sm', state && !state.ok ? 'text-destructive' : 'text-muted-foreground')}
        >
          {state?.message}
        </p>
      </div>
    </form>
  )
}

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-4 text-lg font-semibold">{legend}</legend>
      <div className="grid gap-4 rounded-xl bg-card p-4 sticker md:grid-cols-2">{children}</div>
    </fieldset>
  )
}

function Field({
  label,
  id,
  hint,
  className,
  children,
}: {
  label: string
  id: string
  hint?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
