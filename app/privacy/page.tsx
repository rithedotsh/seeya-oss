import type { Metadata } from 'next'
import { ContactLink, LegalPage } from '@/components/legal/legal-page'

// Read CONTACT_EMAIL when the page is served, so a self-hosted image can set it at run time.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Privacy Policy · seeya' }

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="November 10, 2026">
      <p>
        Seeya helps hosts send party invitations and collect replies. This page explains what we collect from
        guests and hosts, and how we use it.
      </p>
      <section className="flex flex-col gap-2">
        <h2>What we collect</h2>
        <ul>
          <li>From guests: your name, mobile number, whether you can attend, how many adults and kids are coming, kids’ ages, food preferences, allergies, and any note you write.</li>
          <li>From hosts: your account email and the event details you enter.</li>
          <li>A small cookie on your device so the invite remembers your reply.</li>
        </ul>
      </section>
      <section className="flex flex-col gap-2">
        <h2>How we use it</h2>
        <ul>
          <li>Your reply is shared only with the host of the event you replied to.</li>
          <li>Your mobile number is used to recognise your reply and, if text messages are on, to send you a confirmation with a link to change your reply, plus reminders and updates about that event.</li>
          <li>We do not sell your information or use it for advertising.</li>
        </ul>
      </section>
      <section className="flex flex-col gap-2">
        <h2>Text messages</h2>
        <p>
          No mobile information will be shared with third parties or affiliates for marketing or promotional
          purposes. Text messaging opt-in data and consent are not shared with any third parties. Message and
          data rates may apply. Reply STOP to opt out at any time, or HELP for help.
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2>Who processes data for us</h2>
        <p>
          {process.env.LEGAL_PROVIDERS
            ? `We use service providers to run this service: ${process.env.LEGAL_PROVIDERS}. They process data only to provide these services to us.`
            : 'This server is run by its operator, who chooses where its data is stored. Nothing is sent to the Seeya project.'}
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2>Deleting your information</h2>
        <p>
          Ask the host to remove your reply, or email us at <ContactLink /> and we’ll delete it.
        </p>
      </section>
    </LegalPage>
  )
}
