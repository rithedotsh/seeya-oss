import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactLink } from '@/components/legal/legal-page'
import { Heading } from '@/components/pages/heading'
import { SiteFooter, SiteHeader } from '@/components/pages/site-shell'
import { emailConfigured } from '@/lib/email'

// Read CONTACT_EMAIL and the email settings when the page is served, so a self-hosted image can set them at run time.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Get help with Seeya',
  description: 'Fix common problems with invites, replies and the ChatGPT and Claude connection, or get in touch.',
  alternates: { canonical: '/support' },
}

const link = 'font-semibold underline underline-offset-4'

// Without email set up, a server can't send reply links or password links.
const fixes = (email: boolean): { q: string; a: React.ReactNode }[] => [
  { q: 'I lost the link to my reply', a: email ? <>Enter your email at <Link href="/replies" className={link}>Find my reply</Link> and we’ll send your links. This works if you added an email when you replied. If not, ask the host.</> : <>On the device you replied from, open <Link href="/replies" className={link}>My replies</Link>. On another one, ask the host for your link.</> },
  { q: 'I can’t sign in', a: email ? <>Set a new password from <Link href="/forgot-password" className={link}>Forgot password</Link>.</> : 'Ask the person who runs this server to reset your password.' },
  { q: 'ChatGPT or Claude can’t connect to Seeya', a: <>Check that the address ends in /mcp and choose no sign-in. The steps are on <Link href="/assistants" className={link}>Use it with ChatGPT or Claude</Link>.</> },
  { q: 'My assistant answers without using Seeya', a: 'Check that Seeya is turned on in that chat, then name it: “Use Seeya to make a checklist for a potluck on June 12.”' },
  { q: 'The invite from my assistant isn’t in my account', a: 'Your assistant only prepares a link. Open it, sign in and save, and the invite is yours.' },
]

export default function SupportPage() {
  return (
    <main className="min-h-dvh overflow-x-clip">
      <div className="mx-auto flex max-w-3xl flex-col gap-14 px-5 pt-safe-6 pb-20 md:pt-safe-8">
        <SiteHeader />
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight md:text-6xl">Get help</h1>
          <p className="text-lg leading-relaxed">
            Contact <ContactLink /> with a problem, a question, a security issue, or a request to delete your information.
          </p>
        </div>
        <section aria-labelledby="fixes" className="flex flex-col gap-6">
          <Heading id="fixes" title="Common problems" />
          {fixes(emailConfigured()).map((f) => (
            <div key={f.q} className="flex flex-col gap-1">
              <h3 className="font-display text-xl font-extrabold">{f.q}</h3>
              <p className="text-lg leading-relaxed">{f.a}</p>
            </div>
          ))}
        </section>
      </div>
      <SiteFooter />
    </main>
  )
}
