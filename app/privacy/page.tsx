import type { Metadata } from 'next'
import { ContactLink, LegalPage } from '@/components/legal/legal-page'
import { insightsEnabled } from '@/lib/insights'

// Read CONTACT_EMAIL when the page is served, so a self-hosted image can set it at run time.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Privacy Policy · seeya' }

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="December 31, 2026">
      <p>
        Seeya helps hosts send party invitations and collect replies. This page explains what we collect from
        guests and hosts, and how we use it.
      </p>
      <section className="flex flex-col gap-2">
        <h2>What we collect</h2>
        <ul>
          <li>From guests: your name, mobile number, email if you add one, whether you can attend, how many adults and kids are coming, kids’ ages, food preferences, allergies, any note you write, and messages you send the host.</li>
          <li>From hosts: your account email and the event details you enter.</li>
          <li>A small cookie on your device so the invite remembers your reply.</li>
        </ul>
      </section>
      {/* Only shown when this install turns on usage insights (SEEYA_INSIGHTS=1). */}
      {insightsEnabled() && (
        <section className="flex flex-col gap-2">
          <h2>How we measure Seeya</h2>
          <p>
            To see whether Seeya is working and to stop abuse, we count page visits, clicks on a few buttons, sign-ups,
            parties and replies. We do this ourselves, without cookies, ads or third-party trackers. We record the
            kind of page (never the private link itself), your country, the type of device and the site
            that sent you, such as Google or ChatGPT. When someone signs up, we also note if they came from an invite, a game,
            a photo album, a search engine or an AI assistant, but not whose invite or what they searched for. Your IP address is
            never stored: we keep only a scrambled code made from it, for 30 days, to spot things like password
            guessing. Visitor counts use a code that changes every day, so you can’t be followed from one day to the
            next. We delete these records after 180 days. If your browser sends Global Privacy Control or Do Not
            Track, we don’t count your visits at all.
          </p>
        </section>
      )}
      <section className="flex flex-col gap-2">
        <h2>How we use it</h2>
        <ul>
          <li>Your reply is shared only with the host of the event you replied to.</li>
          <li>If you add your email when you reply, the host can see it, and Seeya uses it to send you a copy of your reply with your private link, a reminder the day before, and a link when the shared album has photos. We also email you your reply links when you ask for them with “Find my reply”, and let you know when the host sends you a private message. Every email has an unsubscribe link, and the host can turn these emails off.</li>
          <li>If the host shows who’s coming, other guests see your first name and last initial and how many people you’re bringing. Comments you leave on an invite are visible to anyone with the link, and you can delete your own.</li>
          <li>If the host turns on private messages, only you and the host can read what you write to each other. Anyone you give your private reply link to can open that chat too. Messages are deleted when the host deletes the party.</li>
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
        <p>
          The AI party planner is optional and runs on the host&apos;s own AI account. When a host uses it, their
          browser sends the party description they typed straight to Anthropic, and, if they ask for a picture, the
          resulting plan to OpenAI. The keys and the plan stay in the host&apos;s browser. This server never receives
          the keys, and only receives the plan items a host adds to their menu or to-do list.
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2>Seeya in ChatGPT, Claude and other assistants</h2>
        <p>
          If you connect Seeya to an AI assistant, it sends us only what it fills in for a party tool, such as the
          number of guests, the party name, the date and the words on the invite. We use it to answer that request
          and don&apos;t save it. The assistant can&apos;t see your account, parties, guests or photos. If you open an
          invite link it made, those details are in the link, and they&apos;re saved to your account only when you save
          the party. Your assistant&apos;s own privacy policy covers the chat.
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2>How long we keep it</h2>
        <p>
          Parties, replies, messages and comments stay until the host deletes the party. A comment you delete is hidden
          right away and erased with the party. The host can delete a photo or video sooner, and so can the guest who added
          it to the album. Game rooms are deleted two days after they were last used. Host accounts stay until you ask us
          to delete them.
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2>Deleting your information</h2>
        <p>
          To have your reply or account deleted, contact <ContactLink />.
        </p>
      </section>
    </LegalPage>
  )
}
