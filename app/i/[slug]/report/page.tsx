import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { reportInvite } from '@/app/actions/reports'
import { CONTACT_EMAIL } from '@/components/legal/legal-page'
import { Logo } from '@/components/logo'
import { SubmitButton } from '@/components/submit-button'
import { db } from '@/lib/db'
import { events } from '@/lib/db/schema'
import { REPORT_REASONS } from '@/lib/reports'

export const metadata: Metadata = { title: 'Report an invite · seeya', robots: { index: false, follow: false } }

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ sent?: string }> }

export default async function ReportInvitePage({ params, searchParams }: Props) {
  const { slug } = await params
  const { sent } = await searchParams
  const [event] = await db.select({ title: events.title }).from(events).where(eq(events.slug, slug)).limit(1)
  if (!event) notFound()

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-6 px-5 py-10">
      <Link href="/" aria-label="Seeya home">
        <Logo />
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-extrabold">Report this invite</h1>
        <p className="text-muted-foreground">“{event.title}”</p>
      </div>
      {sent ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-card p-5 sticker">
          <p className="font-semibold">Thanks, we got your report.</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            We look at every report and take down invites that break our rules. If someone is in danger, contact
            local emergency services first.
          </p>
        </div>
      ) : (
        <form action={reportInvite.bind(null, slug)} className="flex flex-col gap-4 rounded-2xl bg-card p-5 sticker">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 font-semibold">What’s wrong with it?</legend>
            {Object.entries(REPORT_REASONS).map(([value, label], i) => (
              <label key={value} className="flex items-center gap-3 text-[15px]">
                <input type="radio" name="reason" value={value} defaultChecked={i === 0} className="size-4" />
                {label}
              </label>
            ))}
          </fieldset>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Anything else we should know? (optional)
            <textarea
              name="details"
              maxLength={1000}
              rows={4}
              className="rounded-lg border bg-background p-3 text-base font-normal"
            />
          </label>
          <SubmitButton pendingLabel="Sending…">Send report</SubmitButton>
          <p className="text-xs text-muted-foreground">
            You can also email{' '}
            <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </form>
      )}
    </main>
  )
}
