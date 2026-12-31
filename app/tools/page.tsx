import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter, SiteHeader } from '@/components/pages/site-shell'
import { TOOLS } from '@/lib/tools'

export const metadata: Metadata = {
  title: 'Free party planning tools',
  description: 'Work out how much food to buy, get invitation wording to copy, and make a party to-do list with dates. Free, with no account and no ads.',
  alternates: { canonical: '/tools' },
}

export default function ToolsPage() {
  return (
    <main className="min-h-dvh overflow-x-clip">
      <div className="mx-auto flex max-w-5xl flex-col gap-12 px-5 pt-safe-6 pb-20 md:pt-safe-8">
        <SiteHeader />
        <div className="flex flex-col gap-3">
          <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight md:text-6xl">Free party tools</h1>
          <p className="text-lg">No account needed. What you type stays on your device unless you turn it into an invite.</p>
        </div>
        <ul className="grid gap-5 md:grid-cols-3">
          {TOOLS.map((t) => (
            <li key={t.slug}>
              <Link href={`/tools/${t.slug}`} className="press flex h-full flex-col gap-2 rounded-3xl bg-card p-6 sticker">
                <span className="text-5xl" aria-hidden="true">
                  {t.emoji}
                </span>
                <span className="font-display text-2xl leading-tight font-extrabold">{t.name}</span>
                <span className="leading-relaxed">{t.lead}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <SiteFooter />
    </main>
  )
}
