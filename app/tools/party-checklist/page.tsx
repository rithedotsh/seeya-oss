import Link from 'next/link'
import { ToolShell, toolMetadata } from '@/components/pages/tool-shell'
import { Heading } from '@/components/pages/heading'
import { PartyChecklist } from '@/components/tools/party-checklist'

export const metadata = toolMetadata('party-checklist')

const FAQ = [
  {
    q: 'When should I send invitations?',
    a: 'This list says three weeks before for most parties and two for a potluck. For a shorter plan, send them today. The date you pick matters less than asking people to reply by a certain day.',
  },
  {
    q: 'What if my party is next week?',
    a: 'Pick the date anyway. Steps that should already be done are marked “Now”, so you can do those first and drop the ones you don’t need.',
  },
]

export default function Page() {
  return (
    <ToolShell slug="party-checklist" intro="Pick your party and its day. Every step gets a date you can print or copy.">
      <PartyChecklist />
      <section aria-labelledby="faq" className="flex max-w-3xl flex-col gap-6 print:hidden">
        <Heading id="faq" title="Questions hosts ask" />
        <dl className="flex flex-col gap-6">
          {FAQ.map((f) => (
            <div key={f.q} className="flex flex-col gap-1">
              <dt className="font-display text-xl font-extrabold">{f.q}</dt>
              <dd className="text-lg leading-relaxed">{f.a}</dd>
            </div>
          ))}
        </dl>
        <p className="text-lg">
          Next, work out{' '}
          <Link href="/tools/party-food-calculator" className="font-semibold underline underline-offset-4">
            how much food to buy
          </Link>
          .
        </p>
      </section>
    </ToolShell>
  )
}
