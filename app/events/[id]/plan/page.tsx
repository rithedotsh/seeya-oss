import { and, asc, eq, isNull } from 'drizzle-orm'
import { Check, Trash2 } from 'lucide-react'
import {
  addBudgetItem,
  addMenuItem,
  addTask,
  deleteBudgetItem,
  deleteMenuItem,
  deleteTask,
  toggleTask,
  updateBudgetItem,
} from '@/app/actions/planning'
import { ConfirmAction } from '@/components/confirm-action'
import { PartyIdeas } from '@/components/party-ideas'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { countryOf } from '@/lib/countries'
import { unitsPer } from '@/lib/currencies'
import { db } from '@/lib/db'
import { budgetItems, menuItems, rsvps, tasks } from '@/lib/db/schema'
import { EVENT_KINDS, currencySign, formatDay, formatShortDate, money, partsInZone, summarize, todayInZone } from '@/lib/event-utils'
import { decorDueDate, themesFor } from '@/lib/party-ideas'
import { getOwnedEvent, requireUser } from '@/lib/session'
import { checkboxClass } from '@/lib/ui'
import { cn } from '@/lib/utils'

export const metadata = { title: 'Plan' }

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const [taskList, budget, menu, replies] = await Promise.all([
    db
      .select()
      .from(tasks)
      .where(and(eq(tasks.eventId, id), eq(tasks.userId, user.id)))
      .orderBy(asc(tasks.done), asc(tasks.dueDate), asc(tasks.createdAt)),
    db
      .select()
      .from(budgetItems)
      .where(and(eq(budgetItems.eventId, id), eq(budgetItems.userId, user.id)))
      .orderBy(asc(budgetItems.category), asc(budgetItems.createdAt)),
    db
      .select()
      .from(menuItems)
      .where(and(eq(menuItems.eventId, id), eq(menuItems.userId, user.id)))
      .orderBy(asc(menuItems.createdAt)),
    db.select().from(rsvps).where(and(eq(rsvps.eventId, id), eq(rsvps.userId, user.id), isNull(rsvps.hiddenAt))),
  ])

  const today = todayInZone(event.timezone)
  const s = summarize(replies)
  const maybes = replies.filter((r) => r.status === 'maybe')
  const maybeAdults = maybes.reduce((a, r) => a + r.adults, 0)
  const maybeKids = maybes.reduce((a, r) => a + r.kids, 0)
  const planned = budget.reduce((a, b) => a + b.plannedCents, 0)
  const actual = budget.reduce((a, b) => a + b.actualCents, 0)
  const cash = (amount: number) => money(amount, event.currency, event.country)
  const sign = currencySign(event.currency, event.country)
  const doneCount = taskList.filter((t) => t.done).length
  const kindLabel = EVENT_KINDS[event.kind as keyof typeof EVENT_KINDS] ?? 'Party'
  const headcount =
    s.goingAdults + s.goingKids > 0
      ? `${s.goingAdults} adults and ${s.goingKids} kids have said yes so far`
      : 'About 15 guests (change this)'
  const budgetHint =
    event.currency === 'USD' ? 'Budget: about $200 (change this).' : `Country: ${countryOf(event.country).name}. Budget in ${event.currency}: (add yours).`
  const brief = `${kindLabel}: "${event.title}" on ${formatDay(event.startsAt, event.timezone, event.country)}${event.locationName ? ` at ${event.locationName}` : ''}. ${headcount}. ${budgetHint} Things we love: `

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <details className="group flex min-w-0 flex-col gap-3 rounded-2xl bg-card p-4 sticker lg:col-span-2" open={taskList.length + menu.length < 3}>
        <summary className="flex cursor-pointer list-none items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Party ideas</h2>
          <span className="text-sm text-muted-foreground group-open:hidden">Themes, colors, food and decor</span>
        </summary>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          Pick a theme for colors and a feel. Add any food to the menu or decor to the to-do list with one tap.
        </p>
        <PartyIdeas
          brief={brief}
          eventId={event.id}
          inviteTheme={event.theme}
          themes={themesFor(event.kind)}
          menuNames={menu.map((m) => m.name)}
          taskTitles={taskList.map((t) => t.title)}
          decorDue={decorDueDate(partsInZone(event.startsAt, event.timezone).day, today)}
        />
      </details>
      <section className="flex min-w-0 flex-col gap-3" aria-labelledby="tasks-h">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="tasks-h" className="text-lg font-semibold">
            To do
          </h2>
          <span className="text-sm text-muted-foreground">
            {doneCount} of {taskList.length} done
          </span>
        </div>
        <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl bg-card sticker">
          {taskList.map((t) => {
            const overdue = !t.done && t.dueDate && t.dueDate < today
            return (
              <li key={t.id} className="flex items-center gap-3 px-3 py-2.5">
                <form action={toggleTask.bind(null, event.id, t.id, !t.done)}>
                  <button
                    type="submit"
                    aria-label={t.done ? `Mark “${t.title}” not done` : `Mark “${t.title}” done`}
                    className={cn(
                      'flex size-5 items-center justify-center rounded-md sticker transition-colors',
                      t.done && 'bg-event text-primary-foreground ring-event',
                    )}
                  >
                    {t.done && <Check className="size-3.5" aria-hidden="true" />}
                  </button>
                </form>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className={cn('text-sm', t.done && 'text-muted-foreground line-through')}>
                    {t.title}
                  </span>
                  {(t.dueDate || t.owner) && (
                    <span className={cn('text-xs', overdue ? 'font-medium text-destructive' : 'text-muted-foreground')}>
                      {[t.dueDate && `${overdue ? 'Overdue · ' : ''}${formatShortDate(t.dueDate, event.country)}`, t.owner]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </div>
                <ConfirmAction
                  action={deleteTask.bind(null, event.id, t.id)}
                  title={`Delete “${t.title}”?`}
                  body="This can't be undone."
                  confirmLabel="Delete"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Delete ${t.title}`}
                >
                  <Trash2 aria-hidden="true" />
                </ConfirmAction>
              </li>
            )
          })}
          <li className="p-3">
            <form action={addTask.bind(null, event.id)} className="flex flex-wrap gap-2">
              <Input name="title" placeholder="Add a task" aria-label="Task" required className="basis-full sm:basis-auto sm:min-w-40 sm:flex-1" />
              <Input name="dueDate" type="date" aria-label="Due date" className="w-36 flex-1 sm:flex-none" />
              <Input name="owner" placeholder="Who" aria-label="Who is doing it" className="w-24 flex-1 sm:flex-none" />
              <SubmitButton size="default" pendingLabel="…">
                Add
              </SubmitButton>
            </form>
          </li>
        </ul>
      </section>

      <section className="flex min-w-0 flex-col gap-3" aria-labelledby="food-h">
        <div className="flex flex-col gap-1">
          <h2 id="food-h" className="text-lg font-semibold">
            Food and drinks
          </h2>
          <p className="text-sm text-muted-foreground">
            Amounts follow your RSVPs: {s.goingAdults} adults and {s.goingKids} kids confirmed
            {maybes.length > 0 && `, plus ${maybeAdults + maybeKids} maybe`}.
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl bg-card sticker">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground">
              <tr className="border-b border-border">
                <th scope="col" className="px-3 py-2 font-medium">Item</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Need</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">With maybes</th>
                <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {menu.map((m) => {
                const need = Math.ceil(s.goingAdults * m.perAdult + s.goingKids * m.perKid)
                const withMaybe = Math.ceil(need + maybeAdults * m.perAdult + maybeKids * m.perKid)
                return (
                  <tr key={m.id}>
                    <td className="px-3 py-2">
                      <span className="font-medium">{m.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {m.perAdult} per adult · {m.perKid} per kid
                        {m.source && ` · ${m.source}`}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-display font-semibold whitespace-nowrap">
                      {need} {m.unit}
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap text-muted-foreground">
                      {withMaybe}
                    </td>
                    <td className="px-1 py-2 text-right">
                      <ConfirmAction
                        action={deleteMenuItem.bind(null, event.id, m.id)}
                        title={`Delete “${m.name}”?`}
                        body="This can't be undone."
                        confirmLabel="Delete"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Delete ${m.name}`}
                      >
                        <Trash2 aria-hidden="true" />
                      </ConfirmAction>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <form action={addMenuItem.bind(null, event.id)} className="flex flex-wrap gap-2 border-t border-border p-3">
            <Input name="name" placeholder="Add food, e.g. Pizza" aria-label="Item" required className="basis-full sm:basis-auto sm:min-w-32 sm:flex-1" />
            <Input name="unit" placeholder="slices" aria-label="Unit" className="w-24 flex-1 sm:flex-none" />
            <Input name="perAdult" type="number" step="0.25" min={0} defaultValue={1} aria-label="Per adult" title="Per adult" className="w-20" />
            <Input name="perKid" type="number" step="0.25" min={0} defaultValue={0.5} aria-label="Per kid" title="Per kid" className="w-20" />
            <SubmitButton size="default" pendingLabel="…">
              Add
            </SubmitButton>
          </form>
        </div>
      </section>

      <section className="flex min-w-0 flex-col gap-3 lg:col-span-2" aria-labelledby="budget-h">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="budget-h" className="text-lg font-semibold">
            Budget
          </h2>
          <p className="text-sm">
            <span className="font-display font-semibold">{cash(actual)}</span>{' '}
            <span className="text-muted-foreground">spent of {cash(planned)} planned</span>
            {actual > planned && planned > 0 && (
              <span className="ml-2 font-medium text-destructive">{cash(actual - planned)} over</span>
            )}
          </p>
        </div>
        <div className="overflow-hidden rounded-xl bg-card sticker">
          <ul className="flex flex-col divide-y divide-border text-sm">
            {budget.map((b) => {
              const formId = `budget-${b.id}`
              return (
                <li key={b.id} className="flex flex-col gap-2 px-3 py-3 md:flex-row md:items-center md:gap-4">
                  <div className="flex min-w-0 items-start justify-between gap-2 md:flex-1">
                    <div className="flex min-w-0 flex-col">
                      <span className="font-medium">{b.label}</span>
                      <span className="text-xs text-muted-foreground">{b.category}</span>
                    </div>
                    <ConfirmAction
                      action={deleteBudgetItem.bind(null, event.id, b.id)}
                      title={`Delete “${b.label}”?`}
                      body="This can't be undone."
                      confirmLabel="Delete"
                      variant="ghost"
                      size="icon-xs"
                      className="md:order-last"
                      aria-label={`Delete ${b.label}`}
                    >
                      <Trash2 aria-hidden="true" />
                    </ConfirmAction>
                  </div>
                  <form
                    id={formId}
                    action={updateBudgetItem.bind(null, event.id, b.id)}
                    className="flex flex-wrap items-end gap-2"
                  >
                    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                      Planned {sign}
                      <Input name="planned" inputMode="decimal" defaultValue={(b.plannedCents / unitsPer(event.currency)).toString()} className="w-24 text-foreground" />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                      Spent {sign}
                      <Input name="actual" inputMode="decimal" defaultValue={(b.actualCents / unitsPer(event.currency)).toString()} className="w-24 text-foreground" />
                    </label>
                    <label className="flex h-9 items-center gap-2 text-sm">
                      <input type="checkbox" name="paid" defaultChecked={b.paid} className={checkboxClass} />
                      Paid
                    </label>
                    <Button type="submit" variant="outline" size="sm" className="ml-auto">
                      Save
                    </Button>
                  </form>
                </li>
              )
            })}
          </ul>
          <form action={addBudgetItem.bind(null, event.id)} className="flex flex-wrap gap-2 border-t border-border p-3">
            <Input name="label" placeholder="Add a cost, e.g. Balloons" aria-label="Item" required className="basis-full sm:basis-auto sm:min-w-32 sm:flex-1" />
            <Input name="category" placeholder="Decor" aria-label="Category" className="w-28 flex-1 sm:flex-none" />
            <Input name="planned" inputMode="decimal" placeholder={`Planned ${sign}`} aria-label="Planned amount" className="w-28 flex-1 sm:flex-none" />
            <SubmitButton size="default" pendingLabel="…">
              Add
            </SubmitButton>
          </form>
        </div>
      </section>
    </div>
  )
}
