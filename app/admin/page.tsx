import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AdminNav } from '@/components/admin-nav'
import { AppHeader } from '@/components/app-header'
import { ADMIN_TZ, loadAdminStats, type AdminStats } from '@/lib/admin-stats'
import { CHANNELS } from '@/lib/channels'
import { insightsEnabled } from '@/lib/insights'
import { PARTY_SOURCES, partySource } from '@/lib/new-party'
import { isAdmin } from '@/lib/notify'
import { requireUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } }

const EVENT_LABELS: Record<string, string> = {
  signup: 'Signed up',
  sign_in: 'Signed in',
  sign_in_failed: 'Wrong password',
  event_created: 'Made a party',
  rsvp: 'Guest replied',
  album_upload: 'Album upload',
  baby_upload: 'Baby photo upload',
  honeypot: 'Bot caught by the reply form',
}

const num = (n: number) => new Intl.NumberFormat('en-US').format(n)

function ago(date: Date | string | null) {
  if (!date) return 'never'
  const ms = Date.now() - new Date(date).getTime()
  const min = Math.round(ms / 60_000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const h = Math.round(min / 60)
  if (h < 48) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

export default async function AdminPage() {
  const user = await requireUser()
  // Not an admin, or insights are off: the page doesn't exist.
  if (!insightsEnabled() || !(await isAdmin(user.id))) notFound()
  const s = await loadAdminStats()
  const t = s.totals

  return (
    <div className="min-h-dvh">
      <AppHeader name={user.name || user.email} admin />
      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 pt-6 pb-safe-10">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight">How Seeya is doing</h1>
          <p className="text-sm text-muted-foreground">
            Visits and clicks are counted without cookies or IP addresses. Days are in {ADMIN_TZ}.
          </p>
        </div>
        <AdminNav current="overview" />

        {s.alerts.length > 0 && <Alerts alerts={s.alerts} />}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Totals">
          <Stat label="Hosts" value={t.hosts} sub={`+${t.hosts7} this week · +${t.hosts1} today`} />
          <Stat label="Active hosts" value={t.active7} sub="signed in this week" />
          <Stat label="Parties" value={t.parties} sub={`+${t.parties7} this week`} />
          <Stat label="Guest replies" value={t.replies} sub={`+${t.replies7} this week`} />
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <DayBars title="Sign-ups per day" days={s.signups} />
          <DayBars title="Visitors per day" days={s.visitors} />
          <DayBars title="Parties made per day" days={s.parties} />
          <DayBars title="Guest replies per day" days={s.replies} />
        </section>

        <Funnel f={s.funnel} />
        <GuestHosts g={s.guestHosts} />
        <Found rows={s.found} />

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-extrabold">Newest hosts</h2>
          <div className="overflow-x-auto rounded-2xl bg-card sticker-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b-2 border-foreground/15 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">Host</th>
                  <th className="px-3 py-2 font-semibold">Joined</th>
                  <th className="px-3 py-2 font-semibold">From</th>
                  <th className="px-3 py-2 text-right font-semibold">Parties</th>
                  <th className="px-3 py-2 text-right font-semibold">Replies</th>
                  <th className="px-3 py-2 font-semibold">Last seen</th>
                </tr>
              </thead>
              <tbody>
                {s.recentHosts.map((h) => (
                  <tr key={h.id} className="border-b border-foreground/10 last:border-0">
                    <td className="px-3 py-2">
                      <div className="font-semibold">{h.name || '—'}</div>
                      <div className="text-xs text-muted-foreground">{h.email}</div>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap" title={new Date(h.createdAt).toISOString()}>
                      {ago(h.createdAt)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">{[h.country, h.device].filter(Boolean).join(' · ') || '—'}
                      {partySource(h.source) && (
                        <div className="text-xs text-muted-foreground">{PARTY_SOURCES[partySource(h.source)!].label}</div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{h.parties}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{h.replies}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{ago(h.lastSeen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-extrabold">Traffic this week</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <TopList title="Top pages" rows={s.routes.map((r) => ({ label: r.path, n: r.visitors, hint: `${num(r.views)} views` }))} unit="visitors" />
            <TopList title="Clicks" rows={s.clicks.map((c) => ({ label: c.target, n: c.clicks }))} unit="clicks" />
            <TopList title="Where visitors came from" rows={s.referrers.map((r) => ({ label: r.referrer, n: r.visitors }))} unit="visitors" empty="No outside links yet." />
            <TopList title="Countries" rows={s.countries.map((c) => ({ label: c.country, n: c.visitors }))} unit="visitors" />
            <TopList title="Devices" rows={s.devices.map((d) => ({ label: d.device, n: d.visitors }))} unit="visitors" />
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-extrabold">Latest activity</h2>
          {s.activity.length === 0 ? (
            <Empty text="Nothing yet. Activity shows up here as people sign up, make parties and reply." />
          ) : (
            <ul className="flex flex-col divide-y divide-foreground/10 rounded-2xl bg-card text-sm sticker-sm">
              {s.activity.map((a, i) => (
                <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-3 py-2">
                  <span>
                    <span className={a.name === 'sign_in_failed' || a.name === 'honeypot' ? 'font-semibold text-destructive' : 'font-semibold'}>
                      {EVENT_LABELS[a.name] ?? a.name}
                    </span>
                    {a.email && <span className="text-muted-foreground"> · {a.email}</span>}
                    {a.name === 'rsvp' && typeof a.props?.status === 'string' && (
                      <span className="text-muted-foreground"> · {a.props.status}</span>
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {[a.country, a.device].filter(Boolean).join(' · ')} {ago(a.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-card p-4 sticker-sm">
      <span className="text-xs font-semibold uppercase text-muted-foreground">{label}</span>
      <span className="font-display text-4xl leading-none font-extrabold tabular-nums">{num(value)}</span>
      <span className="text-xs text-muted-foreground">{sub}</span>
    </div>
  )
}

function DayBars({ title, days }: { title: string; days: AdminStats['signups'] }) {
  const max = Math.max(1, ...days.map((d) => d.n))
  const total = days.reduce((a, d) => a + d.n, 0)
  const label = (day: string) =>
    new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))
  return (
    <figure className="flex flex-col gap-3 rounded-2xl bg-card p-4 sticker-sm">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{title}</span>
        <span className="text-xs text-muted-foreground">
          {num(total)} in 30 days · today {num(days.at(-1)?.n ?? 0)}
        </span>
      </figcaption>
      <div className="relative flex h-28 items-end gap-[2px] border-b border-foreground/20" role="img" aria-label={`${title}: ${num(total)} in the last 30 days`}>
        <span className="pointer-events-none absolute top-0 right-0 text-[10px] text-muted-foreground tabular-nums">{num(max)}</span>
        {days.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t-[4px] bg-primary transition-opacity group-hover:opacity-70"
              style={{ height: d.n ? `${Math.max(4, (d.n / max) * 100)}%` : '0%' }}
            />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background group-hover:block">
              {label(d.day)}: {num(d.n)}
            </span>
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>{label(days[0].day)}</span>
        <span>{label(days.at(-1)!.day)}</span>
      </div>
    </figure>
  )
}

function Funnel({ f }: { f: AdminStats['funnel'] }) {
  const steps = [
    { label: 'Visited the site', n: f.visitors },
    { label: 'Opened sign-up', n: f.signupViews },
    { label: 'Signed up', n: f.signups },
    { label: 'Made a party', n: f.madeParty },
    { label: 'Got a guest reply', n: f.gotReply },
  ]
  const max = Math.max(1, ...steps.map((s) => s.n))
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-card p-4 sticker-sm">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold">Last 30 days, step by step</h2>
        <span className="text-xs text-muted-foreground">visitors are counted once a day</span>
      </div>
      <ol className="flex flex-col gap-2">
        {steps.map((s, i) => {
          const prev = i > 0 ? steps[i - 1].n : 0
          return (
            <li key={s.label} className="grid grid-cols-[9rem_1fr_auto] items-center gap-3 text-sm">
              <span>{s.label}</span>
              <span className="h-3 rounded-full bg-muted">
                <span className="block h-3 rounded-full bg-pop" style={{ width: `${(s.n / max) * 100}%` }} />
              </span>
              <span className="w-24 text-right tabular-nums">
                {num(s.n)}
                {i > 0 && prev > 0 && <span className="text-xs text-muted-foreground"> ({Math.round((s.n / prev) * 100)}%)</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function GuestHosts({ g }: { g: AdminStats['guestHosts'] }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-card p-4 sticker-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold">Guests who became hosts</h2>
        <span className="text-xs text-muted-foreground">last 30 days</span>
      </div>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <div className="flex flex-col gap-1">
          <span className="font-display text-5xl leading-none font-extrabold tabular-nums">{g.per100 ?? '–'}</span>
          <span className="text-sm">new hosts for every 100 guest replies</span>
        </div>
        <p className="text-sm text-muted-foreground">
          {num(g.guests)} guest {g.guests === 1 ? 'reply' : 'replies'} · {num(g.signups)} signed up · {num(g.hosted)} made a party
        </p>
      </div>
      {g.sources.length > 0 && (
        <ul className="flex flex-col divide-y divide-foreground/10 text-sm">
          {g.sources.map((s) => (
            <li key={s.from} className="flex justify-between gap-3 py-1.5">
              <span>{PARTY_SOURCES[s.from].label}</span>
              <span className="tabular-nums">
                {num(s.signups)} signed up, {num(s.hosted)} made a party
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Found({ rows }: { rows: AdminStats['found'] }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-card p-4 sticker-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold">Found through search and AI</h2>
        <span className="text-xs text-muted-foreground">last 30 days</span>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nobody yet. New pages usually take a few weeks to show up in search.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-3 font-semibold">From</th>
                <th className="py-2 pr-3 text-right font-semibold">Visitors</th>
                <th className="py-2 pr-3 text-right font-semibold">New hosts</th>
                <th className="py-2 font-semibold">First pages they opened</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.channel} className="border-t border-foreground/10">
                  <td className="py-2 pr-3 font-semibold">
                    {CHANNELS[r.channel].name}
                    {CHANNELS[r.channel].ai && <span className="ml-2 rounded-full bg-pop-soft px-2 py-0.5 text-xs">AI</span>}
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">{num(r.visitors)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{num(r.signups)}</td>
                  <td className="py-2 font-mono text-xs">{r.pages.slice(0, 3).map((p) => `${p.path} (${num(p.visitors)})`).join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Google’s AI answers count as Google, because it doesn’t say which links came from them.</p>
    </section>
  )
}

function TopList({ title, rows, unit, empty }: { title: string; rows: { label: string; n: number; hint?: string }[]; unit: string; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n))
  return (
    <section className="flex flex-col gap-2 rounded-2xl bg-card p-4 sticker-sm">
      <h2 className="font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty ?? 'No data yet.'}</p>
      ) : (
        <ul className="flex flex-col gap-1.5 text-sm">
          {rows.map((r) => (
            <li key={r.label} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-md px-2 py-1" title={r.hint}>
              <span className="absolute inset-y-0 left-0 rounded-md bg-pop-soft" style={{ width: `${(r.n / max) * 100}%` }} aria-hidden="true" />
              <span className="relative truncate font-mono text-xs">{r.label}</span>
              <span className="relative tabular-nums">
                {num(r.n)} <span className="text-xs text-muted-foreground">{unit}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Alerts({ alerts }: { alerts: AdminStats['alerts'] }) {
  return (
    <section id="alerts" className="flex flex-col gap-2 rounded-2xl border-2 border-destructive bg-card p-4">
      <h2 className="font-display text-2xl font-extrabold">Things to check</h2>
      <ul className="flex flex-col gap-2 text-sm">
        {alerts.map((a) => (
          <li key={a.id} className="flex flex-wrap justify-between gap-x-4">
            <span>⚠️ {a.message}</span>
            <span className="text-xs text-muted-foreground">{ago(a.createdAt)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border-2 border-dashed border-foreground/30 p-6 text-center text-sm">{text}</p>
}
