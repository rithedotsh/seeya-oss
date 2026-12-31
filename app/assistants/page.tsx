import type { Metadata } from 'next'
import Link from 'next/link'
import { CopyText } from '@/components/pages/copy-text'
import { Heading } from '@/components/pages/heading'
import { SiteFooter, SiteHeader } from '@/components/pages/site-shell'
import { ASSISTANT_TOOLS } from '@/lib/assistant-tools'
import { requestSiteUrl } from '@/lib/request-site-url'

export const metadata: Metadata = {
  title: 'Plan a party with ChatGPT or Claude',
  description: 'Connect Seeya to your AI assistant to work out food, write the invitation, make a checklist and open an invite with everything filled in.',
  alternates: { canonical: '/assistants' },
}

const PROMPTS = [
  'How many pizzas do I need for 12 adults and 8 kids?',
  'Write a funny potluck invitation for Saturday at 5 at our place.',
  'My kid turns 6 on June 12. Make a checklist and set up a Seeya invite for 2 PM.',
]

export default async function AssistantsPage() {
  const address = `${await requestSiteUrl()}/mcp`
  return (
    <main className="min-h-dvh overflow-x-clip">
      <div className="mx-auto flex max-w-3xl flex-col gap-14 px-5 pt-safe-6 pb-20 md:pt-safe-8">
        <SiteHeader />
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-6xl">Plan a party with your AI assistant</h1>
          <p className="text-lg leading-relaxed">
            Tell ChatGPT or Claude about your party. With Seeya connected, it can hand you an invite that’s already filled in.
          </p>
        </div>

        <section aria-labelledby="connect" className="flex flex-col gap-5">
          <Heading id="connect" title="Connect it">
            In your assistant’s settings, add a custom connector or MCP server and paste this address. It needs no sign-in. Some plans don’t allow this.
          </Heading>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-pop-soft p-5 sticker">
            <code className="text-lg font-bold break-all">{address}</code>
            <CopyText text={address} label="address" />
          </div>
        </section>

        <section aria-labelledby="ask" className="flex flex-col gap-5">
          <Heading id="ask" title="Then ask" />
          <ul className="flex flex-col gap-3">
            {PROMPTS.map((p) => (
              <li key={p} className="rounded-2xl border-2 border-foreground bg-card px-5 py-4 text-lg">
                {p}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="does" className="flex flex-col gap-5">
          <Heading id="does" title="What it can do" />
          <dl className="flex flex-col gap-4">
            {ASSISTANT_TOOLS.map((t) => (
              <div key={t.name}>
                <dt className="font-display text-xl font-extrabold">{t.title}</dt>
                <dd className="text-lg">{t.what}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="private" className="flex flex-col gap-3">
          <Heading id="private" title="What it can’t do" />
          <p className="text-lg leading-relaxed">
            It can’t see your account, your parties, your guests or their photos, and it can’t send anything. An invite is only
            made when you open the link, sign in and save. Seeya doesn’t store what your assistant sends to these tools. Your
            assistant’s own privacy rules still apply to the chat.
          </p>
          <p className="text-lg">
            Something not working? <Link href="/support" className="font-semibold underline underline-offset-4">Get help</Link>.
          </p>
        </section>
      </div>
      <SiteFooter />
    </main>
  )
}
