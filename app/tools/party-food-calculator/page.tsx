import Link from 'next/link'
import { Heading } from '@/components/pages/heading'
import { ToolShell, toolMetadata } from '@/components/pages/tool-shell'
import { FoodCalculator } from '@/components/tools/food-calculator'
import { Button } from '@/components/ui/button'
import { newPartyHref } from '@/lib/new-party'
import { FOOD_SOURCES, MAINS, partyFood } from '@/lib/party-food'

export const metadata = toolMetadata('party-food-calculator')

const SIZES = [10, 15, 20, 25, 30, 40, 50]
const pizzas = (adults: number, kids: number) => partyFood({ adults, kids, hours: 3, main: 'pizza' })[0]

export default function Page() {
  return (
    <ToolShell slug="party-food-calculator" intro="Enter your numbers and get a shopping list. As a quick rule, order 3 slices of pizza for each adult and 1 or 2 for each child.">
      <FoodCalculator />

      <section aria-labelledby="pizza" className="flex flex-col gap-6">
        <Heading id="pizza" title="How many pizzas for 10 to 50 people">
          For large pizzas cut into 8 slices.
        </Heading>
        <div className="overflow-x-auto rounded-3xl bg-card sticker">
          <table className="w-full text-left">
            <thead className="border-b-2 border-foreground">
              <tr>
                <th className="px-5 py-3">People</th>
                <th className="px-5 py-3">All adults</th>
                <th className="px-5 py-3">Half kids</th>
              </tr>
            </thead>
            <tbody>
              {SIZES.map((n) => {
                const half = Math.floor(n / 2)
                return (
                  <tr key={n} className="border-b border-border last:border-0">
                    <th scope="row" className="px-5 py-3">{n}</th>
                    <td className="px-5 py-3 tabular-nums">{Math.ceil(pizzas(n, 0).amount / 8)} pizzas</td>
                    <td className="px-5 py-3 tabular-nums">{Math.ceil(pizzas(n - half, half).amount / 8)} pizzas</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="each" className="flex flex-col gap-6">
        <Heading id="each" title="How much each person eats">
          Pick one main food. If you serve two, plan about half of each.
        </Heading>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(MAINS).map((m) => (
            <li key={m.name} className="rounded-2xl border-2 border-foreground bg-card px-4 py-3">
              <span className="font-bold">{m.name}</span>
              <span className="block">
                {m.adult} per adult, {m.kid} per child
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="flex max-w-3xl flex-col gap-4">
        <Heading id="how" title="Where the numbers come from" />
        <p className="text-lg leading-relaxed">
          They sit inside the ranges in these guides, and totals are rounded up. Kids’ fruit and vegetables, at half an adult’s
          share, is our own guess. Get a little more for teenagers, and ask about allergies before you shop.
        </p>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-lg">
          {FOOD_SOURCES.map((s) => (
            <li key={s.href}>
              {s.used}:{' '}
              <a href={s.href} className="font-semibold underline underline-offset-4">
                {s.name}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col items-start gap-4 rounded-3xl bg-foreground p-8 text-primary-foreground md:p-12">
        <h2 className="font-display text-3xl leading-tight font-extrabold md:text-4xl">Don’t know how many are coming?</h2>
        <p className="max-w-xl text-lg leading-relaxed">
          Send one link. Guests tell you how many adults and kids are coming and who has allergies, and your food list
          updates as they reply.
        </p>
        <Button className="bg-pop text-foreground" data-track="tool_food_start" render={<Link href={newPartyHref({ from: 'tools' })} rel="nofollow" />}>
          Make a free invite
        </Button>
      </section>
    </ToolShell>
  )
}
