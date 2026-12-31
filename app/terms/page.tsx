import type { Metadata } from 'next'
import { CONTACT_EMAIL, LegalPage } from '@/components/legal/legal-page'

// Read CONTACT_EMAIL when the page is served, so a self-hosted image can set it at run time.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Terms · seeya' }

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="November 10, 2026">
      <p>By using Seeya to send or reply to an invitation, you agree to these terms.</p>
      <section className="flex flex-col gap-2">
        <h2>Using Seeya</h2>
        <p>
          Hosts are responsible for the events they create and the people they invite. Guests should only
          reply for themselves and the people coming with them.
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2>Text messaging program</h2>
        <ul>
          <li>Program: Seeya event RSVP texts.</li>
          <li>When you enter your mobile number and send a reply to an invitation, you agree to receive text messages about that event: a confirmation with a link to change your reply, and occasional reminders or updates from the host.</li>
          <li>Message frequency varies, usually 1 to 5 messages per event.</li>
          <li>Message and data rates may apply.</li>
          <li>Reply STOP to cancel at any time. Reply HELP for help, or email <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</li>
          <li>Carriers are not liable for delayed or undelivered messages.</li>
        </ul>
      </section>
      <section className="flex flex-col gap-2">
        <h2>Privacy</h2>
        <p>
          See our <a className="underline" href="/privacy">Privacy Policy</a> for how we handle your information.
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2>Contact</h2>
        <p>
          Questions? Email <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>
    </LegalPage>
  )
}
