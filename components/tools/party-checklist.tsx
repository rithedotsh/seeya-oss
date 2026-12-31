'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Printer } from 'lucide-react'
import { CopyText } from '@/components/pages/copy-text'
import { useLinkValues } from '@/components/tools/use-link-values'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CHECKLISTS, CHECKLIST_KEYS, checklistFor, isChecklist, type ChecklistKey } from '@/lib/checklist'
import { isDay, newPartyHref } from '@/lib/new-party'
import { isStarter } from '@/lib/party-starters'
import { selectClass } from '@/lib/ui'

const localToday = () => new Date().toLocaleDateString('en-CA')
const dayName = (day: string) =>
  new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))

export function PartyChecklist() {
  const [party, setParty] = useState<ChecklistKey>('kids-birthday')
  const [day, setDay] = useState('')
  useLinkValues((v) => {
    if (isChecklist(v.party)) setParty(v.party)
    if (isDay(v.date)) setDay(v.date)
  })
  const date = isDay(day) ? day : null
  // Without a date nothing depends on today, so the server and the browser show the same list.
  const items = checklistFor(party, date, date ? localToday() : undefined)
  const late = items.filter((i) => i.late).length
  const label = (i: (typeof items)[number]) => (i.day ? dayName(i.day) : i.when)
  const href = newPartyHref({
    ...(isStarter(party) ? { start: party } : { kind: party === 'dinner-party' ? 'dinner' : 'holiday' }),
    date: date ?? undefined,
    from: 'tools',
  })

  return (
    <div className="flex flex-col gap-6">
      <form className="grid gap-4 rounded-3xl bg-card p-6 sticker sm:grid-cols-2 print:hidden" onSubmit={(e) => e.preventDefault()}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="party">Party</Label>
          <select id="party" className={selectClass} value={party} onChange={(e) => isChecklist(e.target.value) && setParty(e.target.value)}>
            {CHECKLIST_KEYS.map((k) => (
              <option key={k} value={k}>
                {CHECKLISTS[k].name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="day">Party day</Label>
          <Input id="day" type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </div>
      </form>
      <section aria-labelledby="todo" className="flex flex-col gap-4 rounded-3xl bg-pop-soft p-6 sticker">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="todo" className="font-display text-2xl font-extrabold">
            {CHECKLISTS[party].name} to-do list
          </h2>
          <div className="flex gap-2 print:hidden">
            <CopyText text={items.map((i) => `${label(i)}: ${i.title}`).join('\n')} label="to-do list" />
            <Button type="button" variant="outline" size="sm" data-track="tool_checklist_print" onClick={() => window.print()}>
              <Printer data-icon="inline-start" aria-hidden="true" /> Print
            </Button>
          </div>
        </div>
        {late > 0 && (
          <p className="font-medium" role="status">
            {late === items.length ? 'That day has already gone by.' : `The party is soon, so ${late} ${late === 1 ? 'step is' : 'steps are'} already due. Start with ${late === 1 ? 'it' : 'those'}.`}
          </p>
        )}
        <ul className="flex flex-col divide-y divide-foreground/15">
          {items.map((i) => (
            <li key={i.title} className="flex items-center gap-3 py-2.5">
              <span className="size-5 shrink-0 rounded border-2 border-foreground bg-card" aria-hidden="true" />
              <span className="flex-1 font-medium">{i.title}</span>
              <span className={i.late ? 'shrink-0 text-right text-sm font-bold text-destructive' : 'shrink-0 text-right text-sm'}>{i.late ? 'Now' : label(i)}</span>
            </li>
          ))}
        </ul>
        <Button className="self-start print:hidden" data-track="tool_checklist_start" render={<Link href={href} rel="nofollow" />}>
          Start this party with the list in it
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Button>
      </section>
    </div>
  )
}
