'use client'

import { useActionState, useState } from 'react'
import { Check, ChevronDown, CircleHelp, Minus, Plus, X } from 'lucide-react'
import { submitRsvp, type RsvpState } from '@/app/actions/rsvp'
import { SteadySelect } from '@/components/steady-select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ReplyTicket } from '@/components/invite/reply-ticket'
import { AddToCalendar, type CalendarLinks } from '@/components/invite/add-to-calendar'
import { ReplyLink } from '@/components/invite/reply-link'
import { HostOffer } from '@/components/host-offer'
import { COUNTRIES, countryOf, splitPhone } from '@/lib/countries'
import { celebrate } from '@/lib/confetti'
import type { Question } from '@/lib/db/schema'
import {
  ALLERGENS,
  DIETS,
  NO_ALLERGIES,
  splitAllergies,
  type KidDetail,
} from '@/lib/guest-details'
import { replyToSelf } from '@/lib/replies'
import { cn } from '@/lib/utils'

type Status = 'going' | 'maybe' | 'no'

type Existing = {
  status: Status
  adults: number
  kids: number
  kidsDetails: KidDetail[]
  diet: string
  allergies: string
  note: string
  phone: string
  email: string
  answers: Record<string, string>
  waitlisted: boolean
  replyPath: string
}

const CHOICES: { value: Status; label: string; icon: typeof Check }[] = [
  { value: 'going', label: 'Going', icon: Check },
  { value: 'maybe', label: 'Maybe', icon: CircleHelp },
  { value: 'no', label: "Can't go", icon: X },
]

export function RsvpForm({
  slug,
  guestToken,
  defaultName,
  deadline,
  questions,
  existing,
  title,
  when,
  calendar,
  textsOn,
  canText,
  emailOn,
  offer,
  country,
}: {
  calendar: CalendarLinks
  textsOn: boolean
  canText: boolean
  /** The host lets Seeya email a reminder the day before and a link when the album is up. */
  emailOn: boolean
  /** "Throw your own" link, shown only once the guest has said they're coming. */
  offer: string | null
  /** The party's country, or null for a party made before hosts could pick one. */
  country: string | null
  slug: string
  guestToken: string
  defaultName: string
  title: string
  when: string
  deadline: string | null
  questions: Question[]
  existing: Existing | null
}) {
  const [state, action, pending] = useActionState<RsvpState, FormData>(async (prev, formData) => {
    const result = await submitRsvp(slug, prev, formData)
    if (result?.ok && 'vibrate' in navigator) {
      setTimeout(() => navigator.vibrate(result.status === 'no' ? 12 : [18, 40, 10]), 620)
    }
    if (result?.ok && result.status === 'going' && !result.waitlisted) setTimeout(() => celebrate(), 750)
    return result
  }, null)
  const [name, setName] = useState(defaultName)
  // Parties made before hosts could pick a country keep the plain US phone box.
  const [savedPhone] = useState(() =>
    country ? splitPhone(existing?.phone ?? '', country) : { country: null, number: existing?.phone ?? '' },
  )
  const [phone, setPhone] = useState(savedPhone.number)
  const [phoneCountry, setPhoneCountry] = useState<string | null>(savedPhone.country)
  const abroad = Boolean(phoneCountry && countryOf(phoneCountry).dial !== '1')
  const [status, setStatus] = useState<Status | null>(existing?.status ?? null)
  const [adults, setAdults] = useState(existing?.adults || 1)
  const [kids, setKids] = useState(existing?.kids ?? 0)
  const savedAllergies = splitAllergies(existing?.allergies ?? '')
  const [allergens, setAllergens] = useState<string[]>(
    savedAllergies.known.length || savedAllergies.other ? savedAllergies.known : [NO_ALLERGIES],
  )
  const toggleAllergen = (a: string) =>
    setAllergens((list) => {
      if (a === NO_ALLERGIES) return [NO_ALLERGIES]
      const next = list.includes(a) ? list.filter((x) => x !== a) : [...list.filter((x) => x !== NO_ALLERGIES), a]
      return next.length ? next : [NO_ALLERGIES]
    })
  const [editing, setEditing] = useState(!existing)
  const [dismissed, setDismissed] = useState<RsvpState>(null)

  const saved = state?.ok && state !== dismissed ? state : null
  if (saved || (existing && !editing && !state)) {
    const shownStatus = (saved?.status ?? existing?.status)!
    const waitlisted = Boolean(saved ? saved.waitlisted : existing?.waitlisted)
    // On a fresh reply, everything under the ticket arrives one piece at a time.
    const enter = (delay: number) =>
      saved ? { className: 'w-full animate-pop-in', style: { animationDelay: `${delay}ms` } } : { className: 'w-full' }
    return (
      <section aria-live="polite" className="relative flex flex-col items-center gap-4 text-center">
        {saved && shownStatus === 'no' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40">
            {[12, 30, 50, 68, 84].map((left, i) => (
              <span
                key={left}
                className="float-heart absolute bottom-0 text-2xl text-event"
                style={{ left: `${left}%`, animationDelay: `${900 + i * 180}ms` }}
              >
                ♥
              </span>
            ))}
          </div>
        )}
        <ReplyTicket
          key={saved ? 'fresh' : 'static'}
          status={shownStatus}
          waitlisted={waitlisted}
          title={title}
          when={when}
          name={name || defaultName}
          party={saved ? adults + kids : existing!.adults + existing!.kids}
          animate={Boolean(saved)}
        />
        <h2 {...enter(700)}>
          <span className="font-display text-3xl font-extrabold text-balance">
          {shownStatus === 'no'
            ? 'Maybe next time'
            : waitlisted
              ? "You're on the waitlist"
              : shownStatus === 'maybe'
                ? 'Marked as maybe'
                : 'See you there!'}
          </span>
        </h2>
        <p {...enter(850)}>
          <span className="leading-relaxed text-pretty text-muted-foreground">
          {saved?.message ??
            (shownStatus === 'no'
              ? 'You told the host you can’t make it.'
              : `Party of ${existing!.adults + existing!.kids}. You can change this anytime.`)}
          </span>
        </p>
        {(saved?.replyPath ?? existing?.replyPath) && (
          <div {...enter(1050)}>
            <ReplyLink
              slug={slug}
              path={(saved?.replyPath ?? existing?.replyPath)!}
              phone={phone}
              country={phoneCountry}
              email={saved?.emailedTo ?? existing?.email ?? ''}
              summary={(link) =>
                replyToSelf(
                  title,
                  when,
                  {
                    status: shownStatus,
                    waitlisted,
                    adults: shownStatus === 'no' ? 0 : saved ? adults : existing!.adults,
                    kids: shownStatus === 'no' ? 0 : saved ? kids : existing!.kids,
                  },
                  link,
                )
              }
              texted={canText}
              emailedTo={saved?.emailedTo}
              emailOn={emailOn}
            />
          </div>
        )}
        {shownStatus !== 'no' && !waitlisted && (
          <div {...enter(1250)}>
            <AddToCalendar links={calendar} maybe={shownStatus === 'maybe'} />
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setDismissed(state)
            setEditing(true)
          }}
          className="press mt-1 h-11 rounded-full bg-secondary px-5 font-bold sticker-sm"
        >
          Change my reply
        </button>
        {offer && shownStatus !== 'no' && !waitlisted && (
          <div {...enter(1450)}>
            <HostOffer href={offer} at="reply" />
          </div>
        )}
      </section>
    )
  }

  const attending = status === 'going' || status === 'maybe'

  return (
    <form
      action={action}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="g" value={guestToken} />
      <input type="hidden" name="status" value={status ?? ''} />
      <input type="hidden" name="adults" value={adults} />
      <input type="hidden" name="kids" value={kids} />
      <div aria-hidden="true" className="hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl bg-card p-5 sticker">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-3xl font-extrabold">Can you make it?</h2>
          {deadline && <p className="text-sm text-muted-foreground">Please reply by {deadline}.</p>}
        </div>

        <fieldset className="grid grid-cols-3 gap-2">
          <legend className="sr-only">Your reply</legend>
          {CHOICES.map(({ value, label, icon: Icon }) => {
            const active = status === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(value)}
                className={cn(
                  'flex h-22 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-foreground text-sm font-bold transition-[rotate,background-color,box-shadow] active:scale-95',
                  active
                    ? `choice-${value} -rotate-2 bg-event text-primary-foreground shadow-[3px_3px_0_0_var(--foreground)]`
                    : 'bg-background text-foreground',
                )}
              >
                <Icon className="size-6" strokeWidth={2.5} aria-hidden="true" />
                {label}
              </button>
            )
          })}
        </fieldset>

        <div className="flex flex-col gap-2">
          <Label htmlFor="rsvp-name">Your name</Label>
          <Input
            id="rsvp-name"
            name="name"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            placeholder="Jordan Lee"
            className="h-12 text-base"
          />
        </div>
      </section>

      {attending && (
        <section className="flex flex-col rounded-2xl bg-card sticker">
          <h2 className="px-5 pt-5 text-lg font-semibold">Who&apos;s coming</h2>
          <div className="divide-y divide-border">
            <Stepper label="Adults" value={adults} onChange={setAdults} min={0} />
            <Stepper label="Kids" value={kids} onChange={setKids} min={0} />
          </div>
        </section>
      )}

      {status && (
        <section className="flex flex-col gap-4 rounded-2xl bg-card p-5 sticker">
          {attending && (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-medium">Food preference</legend>
                <div className="flex flex-wrap gap-2">
                  {DIETS.map((d) => (
                    <Chip
                      key={d}
                      type="radio"
                      name="diet"
                      value={d}
                      required
                      defaultChecked={(existing?.diet || DIETS[0]) === d}
                    >
                      {d}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-medium">Any allergies in your group?</legend>
                <div className="flex flex-wrap gap-2">
                  {[NO_ALLERGIES, ...ALLERGENS].map((a) => (
                    <Chip
                      key={a}
                      type="checkbox"
                      name="allergen"
                      value={a}
                      checked={allergens.includes(a)}
                      onChange={() => toggleAllergen(a)}
                    >
                      {a}
                    </Chip>
                  ))}
                </div>
                <Label htmlFor="rsvp-allergies" className="sr-only">
                  Other allergies or needs
                </Label>
                <Input
                  id="rsvp-allergies"
                  name="allergiesOther"
                  maxLength={200}
                  defaultValue={savedAllergies.other}
                  placeholder="Anything else? e.g. no onion-garlic"
                  className="mt-1 h-12 text-base"
                />
              </fieldset>
            </>
          )}

          {attending &&
            questions.map((q) => (
              <QuestionField key={q.id} q={q} defaultValue={existing?.answers[q.id] ?? ''} />
            ))}

          <div className="flex flex-col gap-2">
            <Label htmlFor="rsvp-phone">
              Mobile number <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <div className="flex gap-2">
              {phoneCountry && <CallingCode value={phoneCountry} onChange={setPhoneCountry} />}
              <Input
                id="rsvp-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={30}
                pattern={abroad ? '[^0-9]*(?:[0-9][^0-9]*){5,}' : '[^0-9]*(?:[0-9][^0-9]*){10,}'}
                title={abroad ? 'Enter your full mobile number' : 'Enter a 10-digit mobile number'}
                placeholder={abroad ? 'Mobile number' : '(555) 123-4567'}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-12 min-w-0 flex-1 text-base"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              {textsOn ? (
                <>
                  By sending your reply, you agree to get texts about this event: a confirmation with a link to change
                  your reply, and occasional reminders. Msg frequency varies. Msg &amp; data rates may apply. Reply HELP
                  for help or STOP to opt out. See our{' '}
                  <a href="/terms" target="_blank" className="underline">
                    Terms
                  </a>{' '}
                  and{' '}
                  <a href="/privacy" target="_blank" className="underline">
                    Privacy Policy
                  </a>
                  .
                </>
              ) : (
                'After you reply, you can text or WhatsApp your reply link to this number. The host can see it too.'
              )}
            </p>
          </div>
          {emailOn && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="rsvp-email">
                Email <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="rsvp-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                maxLength={200}
                placeholder="you@example.com"
                defaultValue={existing?.email ?? ''}
                className="h-12 text-base"
              />
              <p className="text-sm text-muted-foreground">
                We’ll send a copy of your reply so you can find or change it later, a reminder the day before, and a
                link when the party photos are up. Nothing else, and every email has an unsubscribe link.
              </p>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="rsvp-note">
              {status === 'no' ? 'Send a wish to the host' : 'Note for the host'}{' '}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="rsvp-note"
              name="note"
              maxLength={600}
              rows={3}
              placeholder={status === 'no' ? 'Sorry we’ll miss it! Have the best day…' : undefined}
              defaultValue={existing?.note}
              className="text-base"
            />
          </div>
        </section>
      )}

      {state && !state.ok && (
        <p role="alert" className="rounded-2xl bg-card p-4 text-sm font-medium text-destructive sticker">
          {state.message}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 px-4 pt-2 pb-safe-3">
        <button
          type="submit"
          data-track="rsvp_submit"
          disabled={!status || pending}
          className="press h-14 w-full rounded-full border-2 border-foreground bg-primary font-display text-lg font-extrabold text-primary-foreground shadow-[4px_4px_0_0_var(--event)] active:shadow-none disabled:opacity-40"
        >
          {pending ? 'Sending…' : existing ? 'Update my reply' : 'Send my reply'}
        </button>
      </div>
    </form>
  )
}

function Stepper({
  label,
  value,
  onChange,
  min,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  min: number
}) {
  const max = 20
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3">
      <span className="font-medium" id={`step-${label}`}>
        {label}
      </span>
      <div className="flex items-center gap-3" role="group" aria-labelledby={`step-${label}`}>
        <button
          type="button"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className="flex size-11 items-center justify-center rounded-full bg-secondary transition-transform active:scale-90 disabled:opacity-30"
        >
          <Minus className="size-5" aria-hidden="true" />
        </button>
        <output aria-live="polite" className="w-6 text-center font-display text-2xl font-semibold tabular-nums">
          {value}
        </output>
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className="flex size-11 items-center justify-center rounded-full bg-event text-primary-foreground transition-transform active:scale-90 disabled:opacity-30"
        >
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function Chip({
  children,
  ...input
}: React.InputHTMLAttributes<HTMLInputElement> & { children: React.ReactNode }) {
  return (
    <label className="relative">
      <input {...input} className="peer sr-only" />
      <span className="flex h-11 cursor-pointer items-center rounded-full bg-background px-4 text-sm font-medium sticker peer-checked:bg-event peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
        {children}
      </span>
    </label>
  )
}

function QuestionField({ q, defaultValue }: { q: Question; defaultValue: string }) {
  const id = `q-${q.id}`
  const name = `q_${q.id}`
  const label = (
    <>
      {q.label}
      {q.required && <span className="text-destructive"> *</span>}
    </>
  )

  if (q.type === 'text') {
    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{label}</Label>
        <Input id={id} name={name} required={q.required} maxLength={500} defaultValue={defaultValue} className="h-12 text-base" />
      </div>
    )
  }

  const options = q.type === 'yesno' ? ['Yes', 'No'] : (q.options ?? [])
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <label key={opt} className="relative">
            <input
              type="radio"
              name={name}
              value={opt}
              required={q.required}
              defaultChecked={defaultValue === opt}
              className="peer sr-only"
            />
            <span className="flex h-11 cursor-pointer items-center rounded-full bg-background px-4 text-sm font-medium sticker peer-checked:bg-event peer-checked:text-primary-foreground peer-checked:ring-event peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
              {opt}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** The guest's calling code. It shows only "+91", with the full country list behind it. */
function CallingCode({ value, onChange }: { value: string; onChange: (country: string) => void }) {
  return (
    <span className="relative flex h-12 shrink-0 items-center gap-1 rounded-xl border-2 border-input bg-card px-3 text-base font-medium has-focus-visible:border-pop has-focus-visible:ring-3 has-focus-visible:ring-pop/30">
      <span aria-hidden="true">+{countryOf(value).dial}</span>
      <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
      <SteadySelect
        name="phoneCountry"
        aria-label="Country of your mobile number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer text-base opacity-0"
      >
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name} (+{c.dial})
          </option>
        ))}
      </SteadySelect>
    </span>
  )
}
