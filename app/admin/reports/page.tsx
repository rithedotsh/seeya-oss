import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { inArray } from 'drizzle-orm'
import { dismissReports, removeAlbumItem, restoreEvent, takeDownEvent } from '@/app/actions/reports'
import { AdminNav } from '@/components/admin-nav'
import { AppHeader } from '@/components/app-header'
import { Button } from '@/components/ui/button'
import { db } from '@/lib/db'
import { albumItems, events, user } from '@/lib/db/schema'
import { isAdmin, openReports, REPORT_REASONS } from '@/lib/reports'
import { requireUser } from '@/lib/session'
import { ensureAlbumTables } from '@/lib/album'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Reports · seeya admin', robots: { index: false, follow: false } }

// Site admins (SEEYA_ADMIN_EMAILS) review reported invites and album items here.
// Lives under /admin so it sits beside the insights dashboard at /admin.
export default async function AdminPage() {
  const me = await requireUser()
  if (!isAdmin(me.email)) notFound()

  await ensureAlbumTables()
  const reports = await openReports()
  const eventIds = [...new Set(reports.map((r) => r.eventId))]
  const itemIds = reports.map((r) => r.targetId).filter((id): id is string => !!id)
  const [evs, items] = await Promise.all([
    eventIds.length
      ? db
          .select({ id: events.id, title: events.title, slug: events.slug, status: events.status, userId: events.userId })
          .from(events)
          .where(inArray(events.id, eventIds))
      : [],
    itemIds.length
      ? db
          .select({ id: albumItems.id, kind: albumItems.kind, status: albumItems.status, uploaderName: albumItems.uploaderName })
          .from(albumItems)
          .where(inArray(albumItems.id, itemIds))
      : [],
  ])
  const hosts = evs.length
    ? await db.select({ id: user.id, email: user.email }).from(user).where(inArray(user.id, [...new Set(evs.map((e) => e.userId))]))
    : []
  const eventOf = new Map(evs.map((e) => [e.id, e]))
  const itemOf = new Map(items.map((i) => [i.id, i]))
  const hostOf = new Map(hosts.map((h) => [h.id, h.email]))

  return (
    <div className="min-h-dvh">
      <AppHeader name={me.name || me.email} admin />
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pt-6 pb-safe-10">
        <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight">Reports and blocks</h1>
        <AdminNav current="reports" />
        {reports.length === 0 && <p className="text-muted-foreground">Nothing waiting. 🎉</p>}
        {reports.map((r) => {
          const ev = eventOf.get(r.eventId)
          const item = r.targetId ? itemOf.get(r.targetId) : null
          return (
            <section key={`${r.eventId}-${r.targetId}`} className="flex flex-col gap-3 rounded-2xl bg-card p-5 sticker">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">
                  {r.kind === 'invite' ? 'Invite' : `Album ${item?.kind ?? 'item'}`} · {ev?.title ?? 'Deleted party'}
                </h2>
                <span className="text-sm text-muted-foreground">
                  {r.n} report{r.n === 1 ? '' : 's'} · {new Date(r.last).toLocaleString('en-US')}
                </span>
              </div>
              <p className="text-sm">
                {r.reasons.map((x) => REPORT_REASONS[x as keyof typeof REPORT_REASONS] ?? x).join(' · ')}
              </p>
              {r.details.slice(0, 5).map((d, i) => (
                <p key={i} className="rounded-lg bg-muted p-2 text-sm whitespace-pre-wrap">
                  {d}
                </p>
              ))}
              {ev && (
                <p className="text-sm text-muted-foreground">
                  Host: {hostOf.get(ev.userId) ?? 'unknown'} · Status: {ev.status}
                  {item ? ` · Item: ${item.status}${item.uploaderName ? ` by ${item.uploaderName}` : ''}` : ''} ·{' '}
                  {ev.status !== 'archived' && (
                    <Link className="underline" href={`/i/${ev.slug}`} target="_blank">
                      Open invite
                    </Link>
                  )}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {ev && ev.status !== 'archived' && (
                  <form action={takeDownEvent.bind(null, r.eventId)}>
                    <Button type="submit" variant="destructive" size="sm">
                      Take down party
                    </Button>
                  </form>
                )}
                {ev && ev.status === 'archived' && (
                  <form action={restoreEvent.bind(null, r.eventId)}>
                    <Button type="submit" variant="outline" size="sm">
                      Restore party
                    </Button>
                  </form>
                )}
                {item && r.targetId && (
                  <form action={removeAlbumItem.bind(null, r.eventId, r.targetId)}>
                    <Button type="submit" variant="destructive" size="sm">
                      Delete this {item.kind}
                    </Button>
                  </form>
                )}
                <form action={dismissReports.bind(null, r.eventId, r.targetId)}>
                  <Button type="submit" variant="outline" size="sm">
                    Dismiss
                  </Button>
                </form>
              </div>
            </section>
          )
        })}
      </main>
    </div>
  )
}
