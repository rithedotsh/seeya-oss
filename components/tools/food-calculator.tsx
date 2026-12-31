'use client'

import { useState } from 'react'
import { CopyText } from '@/components/pages/copy-text'
import { useLinkValues } from '@/components/tools/use-link-values'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MAINS, foodText, partyFood, readPartySize, type MainKey } from '@/lib/party-food'
import { selectClass } from '@/lib/ui'

export function FoodCalculator() {
  const [raw, setRaw] = useState({ adults: '12', kids: '8', hours: '3', main: 'pizza' })
  useLinkValues((v) => {
    const s = readPartySize(v)
    setRaw({ adults: String(s.adults), kids: String(s.kids), hours: String(s.hours), main: s.main })
  })
  // An empty box counts as zero people while someone is typing.
  const size = readPartySize({ ...raw, adults: raw.adults || '0', kids: raw.kids || '0', hours: raw.hours || '1' })
  const set = (key: keyof typeof raw) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setRaw({ ...raw, [key]: e.target.value })

  return (
    <div className="grid items-start gap-6 md:grid-cols-[1fr_1.4fr]">
      <form className="grid grid-cols-2 gap-4 rounded-3xl bg-card p-6 sticker" onSubmit={(e) => e.preventDefault()}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="adults">Adults</Label>
          <Input id="adults" type="number" inputMode="numeric" min={0} max={500} value={raw.adults} onChange={set('adults')} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kids">Kids</Label>
          <Input id="kids" type="number" inputMode="numeric" min={0} max={500} value={raw.kids} onChange={set('kids')} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="hours">Hours</Label>
          <Input id="hours" type="number" inputMode="numeric" min={1} max={12} value={raw.hours} onChange={set('hours')} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="main">Main food</Label>
          <select id="main" className={selectClass} value={raw.main} onChange={set('main')}>
            {(Object.keys(MAINS) as MainKey[]).map((k) => (
              <option key={k} value={k}>
                {MAINS[k].name}
              </option>
            ))}
          </select>
        </div>
      </form>
      <section aria-labelledby="list" aria-live="polite" className="flex flex-col gap-4 rounded-3xl bg-pop-soft p-6 sticker">
        <div className="flex items-center justify-between gap-3">
          <h2 id="list" className="font-display text-2xl font-extrabold">
            Shopping list
          </h2>
          <CopyText text={foodText(size)} label="shopping list" />
        </div>
        <ul className="flex flex-col divide-y divide-foreground/15">
          {partyFood(size).map((l) => (
            <li key={l.name} className="flex justify-between gap-4 py-2.5">
              <span className="font-bold">{l.name}</span>
              <span className="text-right tabular-nums">
                {l.amount} {l.unit}
                {l.buy && <span className="block text-sm">Get {l.buy}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
