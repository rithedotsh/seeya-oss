'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { CopyText } from '@/components/pages/copy-text'
import { useLinkValues } from '@/components/tools/use-link-values'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { newPartyHref } from '@/lib/new-party'
import { checkboxClass, selectClass } from '@/lib/ui'
import { EXTRAS, TONES, WORDINGS, WORDING_KEYS, isWording, wordingFor, type ExtraKey, type Tone, type WordingKey, type WordingOccasion } from '@/lib/wording'

export function WordingMaker() {
  const [occasion, setOccasion] = useState<WordingKey>('kids-birthday')
  const [words, setWords] = useState({ who: '', when: '', where: '', replyBy: '' })
  const [extras, setExtras] = useState<ExtraKey[]>([])
  useLinkValues((v) => {
    if (isWording(v.occasion)) setOccasion(v.occasion)
  })
  const o: WordingOccasion = WORDINGS[occasion]
  const field = (key: keyof typeof words, label: string, placeholder: string) => (
    <div className="flex flex-col gap-2">
      <Label htmlFor={key}>{label}</Label>
      <Input id={key} value={words[key]} maxLength={80} placeholder={placeholder} autoComplete="off" onChange={(e) => setWords({ ...words, [key]: e.target.value })} />
    </div>
  )

  return (
    <div className="grid items-start gap-6 md:grid-cols-[1fr_1.4fr]">
      <form className="flex flex-col gap-4 rounded-3xl bg-card p-6 sticker" onSubmit={(e) => e.preventDefault()}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="occasion">Party</Label>
          <select id="occasion" className={selectClass} value={occasion} onChange={(e) => isWording(e.target.value) && setOccasion(e.target.value)}>
            {WORDING_KEYS.map((k) => (
              <option key={k} value={k}>
                {WORDINGS[k].name}
              </option>
            ))}
          </select>
        </div>
        {field('who', o.who.label, o.who.example)}
        {field('when', 'Date and time', 'Saturday, June 12 at 2 PM')}
        {field('where', 'Place', 'Pinecrest Park')}
        {field('replyBy', 'Reply by (optional)', 'June 5')}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">Add a line</legend>
          {(Object.keys(EXTRAS) as ExtraKey[]).map((k) => (
            <label key={k} className="flex items-center gap-2.5 font-medium">
              <input
                type="checkbox"
                className={checkboxClass}
                checked={extras.includes(k)}
                onChange={(e) => setExtras(e.target.checked ? [...extras, k] : extras.filter((x) => x !== k))}
              />
              {EXTRAS[k].label}
            </label>
          ))}
        </fieldset>
      </form>
      <div className="flex flex-col gap-5">
        {(Object.keys(TONES) as Tone[]).map((tone) => {
          const text = wordingFor(occasion, tone, { ...words, extras })
          return (
            <section key={tone} aria-label={`${TONES[tone]} wording`} className="flex flex-col gap-3 rounded-3xl bg-pop-soft p-6 sticker">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-extrabold">{TONES[tone]}</h2>
                <CopyText text={text} label={TONES[tone]} />
              </div>
              <p className="text-lg leading-relaxed break-words">{text}</p>
              <Button
                variant="outline"
                size="sm"
                className="self-start"
                data-track="tool_wording_start"
                render={<Link href={newPartyHref({ start: o.start, kind: o.kind, description: text, from: 'tools' })} rel="nofollow" />}
              >
                Make an invite with these words
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>
            </section>
          )
        })}
      </div>
    </div>
  )
}
