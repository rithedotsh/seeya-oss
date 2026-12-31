'use client'

import { Check, Lightbulb, Plus } from 'lucide-react'
import { setInviteTheme } from '@/app/actions/events'
import { addMenuItem, addTask } from '@/app/actions/planning'
import { SubmitButton } from '@/components/submit-button'
import type { PartyTheme } from '@/lib/party-ideas'

const PATTERNS: Record<PartyTheme['pattern'], (c: string) => React.CSSProperties> = {
  dots: (c) => ({ backgroundImage: `radial-gradient(${c} 22%, transparent 24%)`, backgroundSize: '18px 18px' }),
  stripes: (c) => ({ backgroundImage: `repeating-linear-gradient(45deg, ${c} 0 9px, transparent 9px 18px)` }),
  checks: (c) => ({
    backgroundImage: `conic-gradient(${c} 25%, transparent 0 50%, ${c} 0 75%, transparent 0)`,
    backgroundSize: '26px 26px',
  }),
  waves: (c) => ({
    backgroundImage: `radial-gradient(circle at 50% 100%, transparent 9px, ${c} 10px 13px, transparent 14px)`,
    backgroundSize: '28px 14px',
  }),
}

/** Dark or light text, whichever reads better on the color. */
function textOn(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#1d1a16' : '#ffffff'
}

export type ThemeLike = Omit<PartyTheme, 'id' | 'kind'>

export function MoodBoard({ theme }: { theme: ThemeLike }) {
  const [bg, main, accent, ink] = theme.palette
  const tile = (color: string): React.CSSProperties => ({ backgroundColor: color, color: textOn(color) })
  return (
    <div className="grid grid-cols-4 grid-rows-[auto_4.5rem_4.5rem] gap-1.5 sm:grid-rows-[repeat(2,6rem)]" aria-label={`Mood board for ${theme.name}`}>
      <div style={tile(main)} className="col-span-4 row-span-1 flex min-h-24 flex-col justify-end rounded-xl p-3 sm:col-span-2 sm:row-span-2">
        <span className="font-display text-2xl leading-none font-extrabold sm:text-3xl">{theme.name}</span>
        <span className="mt-1 text-xs leading-snug opacity-90 sm:text-sm">{theme.blurb}</span>
      </div>
      <div style={{ backgroundColor: bg, ...PATTERNS[theme.pattern](accent) }} className="rounded-xl" aria-hidden="true" />
      <div style={tile(accent)} className="flex items-center justify-center rounded-xl p-2 text-center font-display text-base font-extrabold">
        {theme.words[0]}
      </div>
      <div style={tile(ink)} className="flex items-center justify-center rounded-xl p-2 text-center font-display text-base font-extrabold">
        {theme.words[1]}
      </div>
      <div style={{ backgroundColor: main, ...PATTERNS[theme.pattern](bg + '99') }} className="rounded-xl" aria-hidden="true" />
      <div className="col-span-2 flex overflow-hidden rounded-xl sm:col-span-2">
        {theme.palette.map((c) => (
          <div key={c} style={tile(c)} className="flex flex-1 items-end justify-center pb-1.5 font-mono text-[10px] uppercase">
            <span className="hidden sm:inline">{c}</span>
          </div>
        ))}
      </div>
      <div style={tile(bg)} className="col-span-2 flex flex-wrap items-center justify-center gap-x-2 rounded-xl p-2 text-center text-sm font-bold sm:col-span-2">
        <span>{theme.words[2]}</span>
        <span aria-hidden="true">·</span>
        <span>{theme.words[3]}</span>
      </div>
    </div>
  )
}

function AddedMark() {
  return (
    <span className="flex h-7 shrink-0 items-center gap-1 px-2 text-xs font-bold text-muted-foreground">
      <Check className="size-3.5" aria-hidden="true" /> Added
    </span>
  )
}

export type PlanContext = { eventId: string; menuNames: string[]; taskTitles: string[]; decorDue: string; inviteTheme: string }

/** Mood board plus food, decor and activities, each addable to the plan. Used by themes and the AI planner. */
export function ThemeDetails({ theme, ctx }: { theme: ThemeLike; ctx: PlanContext }) {
  const { eventId, decorDue, inviteTheme } = ctx
  const onMenu = new Set(ctx.menuNames.map((n) => n.toLowerCase()))
  const onList = new Set(ctx.taskTitles.map((n) => n.toLowerCase()))
  return (
    <>
      <MoodBoard theme={theme} />

      {theme.invite && (
        <form action={setInviteTheme.bind(null, eventId, theme.invite)} className="flex flex-wrap items-center gap-3 rounded-xl bg-card p-3 text-sm sticker-sm">
          <span className="min-w-0 flex-1 basis-52">There&apos;s an animated invite that goes with this.</span>
          <a href={`/themes/${theme.invite}`} target="_blank" className="font-semibold underline-offset-4 hover:underline">
            Preview
          </a>
          {inviteTheme === theme.invite ? (
            <span className="flex h-7 items-center gap-1 text-xs font-bold text-muted-foreground">
              <Check className="size-3.5" aria-hidden="true" /> On your invite
            </span>
          ) : (
            <SubmitButton variant="outline" size="sm" pendingLabel="…">
              Use on my invite
            </SubmitButton>
          )}
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Food</h3>
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl bg-card text-sm sticker-sm">
            {theme.food.map((f) => (
              <li key={f.name} className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="min-w-0">{f.name}</span>
                {onMenu.has(f.name.toLowerCase()) ? (
                  <AddedMark />
                ) : (
                  <form action={addMenuItem.bind(null, eventId)}>
                    <input type="hidden" name="name" value={f.name} />
                    <input type="hidden" name="unit" value={f.unit} />
                    <input type="hidden" name="perAdult" value={f.perAdult} />
                    <input type="hidden" name="perKid" value={f.perKid} />
                    <input type="hidden" name="source" value={theme.name} />
                    <SubmitButton variant="outline" size="xs" pendingLabel="…" aria-label={`Add ${f.name} to the menu`}>
                      <Plus aria-hidden="true" /> Menu
                    </SubmitButton>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Decor</h3>
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl bg-card text-sm sticker-sm">
            {theme.decor.map((d) => (
              <li key={d} className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="min-w-0">{d}</span>
                {onList.has(d.toLowerCase()) ? (
                  <AddedMark />
                ) : (
                  <form action={addTask.bind(null, eventId)}>
                    <input type="hidden" name="title" value={d} />
                    <input type="hidden" name="dueDate" value={decorDue} />
                    <SubmitButton variant="outline" size="xs" pendingLabel="…" aria-label={`Add “${d}” to the to-do list`}>
                      <Plus aria-hidden="true" /> To do
                    </SubmitButton>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Things to do</h3>
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl bg-card text-sm sticker-sm">
            {theme.activities.map((a) => (
              <li key={a} className="px-3 py-2">
                {a}
              </li>
            ))}
          </ul>
          {theme.tip && (
            <p className="flex gap-2 rounded-xl bg-event-soft p-3 text-sm">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-event" aria-hidden="true" />
              <span>{theme.tip}</span>
            </p>
          )}
        </div>
      </div>
    </>
  )
}

