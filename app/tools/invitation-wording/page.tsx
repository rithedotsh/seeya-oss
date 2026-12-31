import { Heading } from '@/components/pages/heading'
import { ToolShell, toolMetadata } from '@/components/pages/tool-shell'
import { WordingMaker } from '@/components/tools/wording-maker'
import { EXTRAS, TONES, WORDINGS, WORDING_KEYS, wordingFor, type Tone } from '@/lib/wording'

export const metadata = toolMetadata('invitation-wording')

export default function Page() {
  return (
    <ToolShell slug="invitation-wording" intro="Fill in what you know and copy the one that sounds like you. It stays on your device unless you turn it into an invite.">
      <WordingMaker />

      <section aria-labelledby="say" className="flex flex-col gap-6">
        <Heading id="say" title="How to say the awkward bits">
          One plain sentence at the end works better than a hint.
        </Heading>
        <dl className="grid gap-4 md:grid-cols-2">
          {Object.values(EXTRAS).map((e) => (
            <div key={e.label} className="rounded-2xl border-2 border-foreground bg-card px-5 py-4">
              <dt className="font-bold">{e.label}</dt>
              <dd className="text-lg leading-relaxed">{e.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="all" className="flex flex-col gap-8">
        <Heading id="all" title="Wording for every party" />
        {WORDING_KEYS.map((k) => (
          <div key={k} className="flex flex-col gap-3">
            <h3 className="font-display text-2xl font-extrabold">{WORDINGS[k].name} invitation wording</h3>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-lg leading-relaxed">
              {(Object.keys(TONES) as Tone[]).map((t) => (
                <li key={t}>{wordingFor(k, t)}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </ToolShell>
  )
}
