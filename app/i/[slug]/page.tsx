import type { Metadata, Viewport } from 'next'
import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { CalendarPlus, Camera, ChevronDown, Clock, MapPin, Megaphone, MessageCircle, PartyPopper } from 'lucide-react'
import { Countdown } from '@/components/invite/countdown'
import { EnvelopeIntro } from '@/components/invite/envelope-intro'
import { Comments } from '@/components/invite/comments'
import { FindReply } from '@/components/invite/find-reply'
import { HostChat } from '@/components/invite/host-chat'
import { GiftSection } from '@/components/invite/gift-section'
import { GuestList, shortName } from '@/components/invite/guest-list'
import { PhotoReel } from '@/components/invite/photo-reel'
import { Reveal } from '@/components/invite/reveal'
import { NightSky } from '@/components/invite/night-sky'
import { ThemeLayer } from '@/components/invite/theme-layer'
import { RsvpForm } from '@/components/rsvp-form'
import { db } from '@/lib/db'
import { events, gifts, guests, inviteComments, rsvps } from '@/lib/db/schema'
import { guestCanChat, listChat, MAX_CHAT_LENGTH } from '@/lib/chat'
import { MAX_COMMENT_LENGTH, myCommentKey } from '@/lib/comments'
import { isDemo } from '@/lib/demo'
import {
  accentOf,
  formatDay,
  formatShortDate,
  formatTimeRange,
  isMapsLink,
  isRsvpOpen,
  mapsUrl,
} from '@/lib/event-utils'
import { features } from '@/lib/features'
import { rsvpCookieName } from '@/lib/form'
import { guestEmailOn } from '@/lib/guest-email'
import { NIGHT, coverPosition, coverSrc, isNight, photoSrc, themeOf } from '@/lib/invite'
import { timeAgo } from '@/lib/messages'
import { offerHref, offersOn, sourceFor } from '@/lib/new-party'
import { googleCalendarUrl } from '@/lib/calendar'
import { getOrigin, getSession } from '@/lib/session'
import { textsEnabled, textsOptIn } from '@/lib/sms'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ g?: string }>
}

async function findEvent(slug: string) {
  const [event] = await db.select().from(events).where(eq(events.slug, slug)).limit(1)
  return event?.status === 'archived' ? undefined : event
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const event = await findEvent(slug)
  if (!event) return { title: 'Invite not found' }
  const when = `${formatDay(event.startsAt, event.timezone, event.country)} · ${formatTimeRange(event)}`
  const description = `You're invited! ${when}. Tap to RSVP.`
  // The version param busts WhatsApp's preview cache whenever the host edits the invite.
  const image = {
    url: `/i/${slug}/og?v=${event.updatedAt.getTime().toString(36)}`,
    width: 1200,
    height: 630,
    type: 'image/jpeg',
    alt: `Invitation to ${event.title}`,
  }
  return {
    title: event.title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      type: 'website',
      siteName: 'Seeya',
      url: `/i/${slug}`,
      title: event.title,
      description,
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: event.title, description, images: [image] },
  }
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const { slug } = await params
  const event = await findEvent(slug)
  // Paint the phone's status bar to match the night sky instead of the cream app colour.
  return event && isNight(event.theme) ? { themeColor: '#06051a', colorScheme: 'dark' } : {}
}

export default async function InvitePage({ params, searchParams }: Props) {
  const { slug } = await params
  const { g } = await searchParams
  const event = await findEvent(slug)
  if (!event) notFound()

  const guestToken = typeof g === 'string' ? g.slice(0, 40) : ''
  const [guest] = guestToken
    ? await db
        .select({ id: guests.id, name: guests.name, openedAt: guests.openedAt })
        .from(guests)
        .where(and(eq(guests.eventId, event.id), eq(guests.token, guestToken)))
        .limit(1)
    : []
  if (guest && !guest.openedAt) {
    await db
      .update(guests)
      .set({ openedAt: new Date() })
      .where(and(eq(guests.id, guest.id), isNull(guests.openedAt)))
  }

  const cookieStore = await cookies()
  const editToken = cookieStore.get(rsvpCookieName(event.id))?.value
  const [[existing], goingRows, giftRows, commentRows, myKey, session] = await Promise.all([
    editToken
      ? db
          .select()
          .from(rsvps)
          .where(and(eq(rsvps.eventId, event.id), eq(rsvps.editToken, editToken)))
          .limit(1)
      : Promise.resolve([]),
    db
      .select({ name: rsvps.name, status: rsvps.status, adults: rsvps.adults, kids: rsvps.kids, waitlisted: rsvps.waitlisted })
      .from(rsvps)
      .where(and(eq(rsvps.eventId, event.id), isNull(rsvps.hiddenAt)))
      .orderBy(asc(rsvps.createdAt)),
    event.giftMode === 'wishlist'
      ? db
          .select({ id: gifts.id, title: gifts.title, url: gifts.url, claimedBy: gifts.claimedByRsvpId })
          .from(gifts)
          .where(eq(gifts.eventId, event.id))
          .orderBy(asc(gifts.createdAt))
      : Promise.resolve([]),
    event.comments
      ? db
          .select()
          .from(inviteComments)
          .where(and(eq(inviteComments.eventId, event.id), isNull(inviteComments.hiddenAt)))
          .orderBy(desc(inviteComments.createdAt))
          .limit(100)
      : Promise.resolve([]),
    myCommentKey(),
    getSession(),
  ])
  const replies = goingRows
  const going = replies.filter((r) => r.status === 'going')
  const isHost = session?.user?.id === event.userId
  const guestChips = going
    .filter((r) => !r.waitlisted)
    .map((r) => ({ name: shortName(r.name), party: Math.max(1, r.adults + r.kids), maybe: false }))
  const maybeCount = replies.filter((r) => r.status === 'maybe').length
  const comments = commentRows.map((c) => ({
    id: c.id,
    name: c.name,
    body: c.body,
    byHost: c.byHost,
    mine: !!myKey && c.ownerKey === myKey,
    createdAt: c.createdAt.toISOString(),
  }))
  const emailOn = guestEmailOn(event)
  const chat = existing && guestCanChat(event, existing) ? await listChat(event.id, existing.id) : null
  const newFromHost = chat?.filter((m) => m.fromHost && !m.seen).length ?? 0

  const theme = themeOf(event.theme)
  const night = isNight(theme)
  const accent = night ? NIGHT : accentOf(event.accent)
  // On fireworks night the sky is the cover, unless the host uploaded their own photo.
  const cover = night && event.photos.length === 0 ? null : coverSrc(event)
  const year = new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: event.timezone }).format(event.startsAt)
  const open = isRsvpOpen(event)
  const attending = existing && existing.status !== 'no'
  const showAddress = event.address && (!event.hideAddress || attending)
  const mapsHref = event.address ? mapsUrl(event.address) : null
  const day = formatDay(event.startsAt, event.timezone, event.country)
  const time = formatTimeRange(event)
  const words = event.title.split(/\s+/).filter(Boolean)
  const goingPeople = going.reduce((n, r) => n + r.adults + r.kids, 0)
  const reel = event.photos.map((p) => ({ id: p.id, src: photoSrc(event.slug, p), w: p.w, h: p.h }))
  const origin = await getOrigin()
  const inviteLink = `${origin}/i/${event.slug}`
  const replyPath = existing ? `/r/${existing.editToken}` : null
  const calendar = {
    ics: `/i/${event.slug}/calendar`,
    google: googleCalendarUrl(
      event,
      inviteLink,
      Boolean(showAddress),
      replyPath ? `${origin}${replyPath}` : undefined,
    ),
  }

  return (
    <div
      style={{ '--event': accent.color, '--event-soft': accent.soft } as React.CSSProperties}
      className={night ? 'theme-midnight min-h-dvh' : 'min-h-dvh bg-event-soft'}
    >
      <EnvelopeIntro
        slug={event.slug}
        to={guest?.name ?? existing?.name ?? ''}
        from={event.hostName ?? ''}
        title={event.title}
        when={`${day} · ${time}`}
        photo={cover}
        night={night}
        year={year}
        photoPosition={coverPosition(event)}
        stamp={{
          month: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: event.timezone }).format(event.startsAt),
          day: new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: event.timezone }).format(event.startsAt),
        }}
        color={accent.color}
        skip={Boolean(existing)}
      />

      <main className="mx-auto flex max-w-lg flex-col pb-safe-8">
        <header
          className={
            night
              ? 'relative flex h-[76svh] min-h-[540px] flex-col justify-end overflow-hidden md:mt-4 md:rounded-[2.5rem]'
              : 'relative flex h-[82svh] min-h-[560px] flex-col justify-end overflow-hidden rounded-b-[2.5rem] border-b-2 border-foreground md:mt-4 md:rounded-[2.5rem] md:border-2'
          }
        >
          {cover ? (
            <>
              <img
                src={cover}
                alt=""
                className="animate-ken-burns absolute inset-0 size-full object-cover"
                style={{ objectPosition: coverPosition(event) }}
              />
              <div
                aria-hidden="true"
                className={
                  night
                    ? 'absolute inset-0 bg-gradient-to-b from-[#06051a]/60 via-[#06051a]/20 to-[#06051a]/90'
                    : 'absolute inset-0 bg-gradient-to-b from-foreground/30 via-transparent to-foreground/85'
                }
              />
            </>
          ) : (
            <>
              <NightSky skyline={false} />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#0d0b26]" />
            </>
          )}
          <ThemeLayer theme={theme} color={accent.color} />
          {night && (
            <p
              aria-hidden="true"
              className="year-outline animate-pop-in pointer-events-none absolute inset-x-0 top-[14%] text-center font-display text-[7.5rem] leading-none font-extrabold tracking-tighter sm:text-[10rem]"
              style={{ animationDelay: '150ms' }}
            >
              {year}
            </p>
          )}

          <div className={night ? 'relative flex flex-col items-start gap-4 px-5 pt-safe-4 pb-10' : 'relative flex flex-col items-start gap-4 px-5 pt-safe-4 pb-12'}>
            <p
              className="animate-pop-in rounded-full bg-card px-4 py-1.5 text-sm font-semibold text-foreground sticker-sm"
              style={{ animationDelay: '200ms' }}
            >
              {event.hostName
                ? `${event.hostName} ${/&| and |,/i.test(event.hostName) ? 'invite' : 'invites'} you to`
                : night
                  ? "We'd love you to join us for"
                  : "You're invited to"}
            </p>
            <h1
              className={
                night
                  ? 'animate-slap max-w-full font-display text-6xl leading-[0.92] font-extrabold tracking-tight text-balance drop-shadow-[0_4px_24px_rgba(245,201,92,0.35)] sm:text-7xl'
                  : 'animate-slap max-w-full rounded-2xl bg-event px-4 py-3 font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance text-primary-foreground sticker sm:text-6xl'
              }
              style={{ animationDelay: '350ms' }}
            >
              {words.map((w, i) => (
                <span
                  key={i}
                  className={night ? 'animate-word-rise gold-text inline-block' : 'animate-word-rise inline-block'}
                  style={{ animationDelay: `${550 + i * 110}ms` }}
                >
                  {w}
                  {i < words.length - 1 && '\u00a0'}
                </span>
              ))}
            </h1>
            <div
              className="animate-pop-in flex flex-wrap gap-2 text-sm font-semibold"
              style={{ animationDelay: `${700 + words.length * 110}ms` }}
            >
              <span className="rounded-full bg-card px-3 py-1.5 text-foreground sticker-sm">{day}</span>
              <span className="rounded-full bg-foreground px-3 py-1.5 text-background">{time}</span>
            </div>
            {night && (
              <a
                href="#details"
                className="press animate-pop-in mt-2 flex items-center gap-2 self-stretch justify-center rounded-full bg-primary px-6 py-3.5 font-display text-lg font-extrabold text-primary-foreground shadow-[0_10px_30px_-8px_#f5c95caa]"
                style={{ animationDelay: `${900 + words.length * 110}ms` }}
              >
                See details &amp; RSVP
                <ChevronDown className="animate-nudge-down size-5" aria-hidden="true" />
              </a>
            )}
          </div>

          {!night && (
          <a
            href="#details"
            className="animate-nudge-down absolute bottom-3 left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full bg-card text-foreground sticker-sm"
            aria-label="See the details"
          >
            <ChevronDown className="size-5" aria-hidden="true" />
          </a>
          )}
        </header>

        <div id="details" className="flex scroll-mt-4 flex-col gap-4 px-4 pt-6">
          {newFromHost > 0 && (
            <a href="#chat" className="press flex items-center gap-3 rounded-2xl bg-event p-4 font-bold text-primary-foreground sticker-sm">
              <MessageCircle className="size-5 shrink-0" aria-hidden="true" />
              <span className="flex-1">
                {newFromHost === 1 ? 'New private message' : `${newFromHost} new private messages`} from {event.hostName || 'the host'}
              </span>
              <ChevronDown className="size-5 shrink-0" aria-hidden="true" />
            </a>
          )}
          {event.announcement && (
            <Reveal>
              <aside
                aria-label="Update from the host"
                className="flex flex-col gap-2 rounded-2xl bg-card p-4 leading-relaxed sticker"
              >
                <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase">
                  <span className="relative flex size-2.5">
                    <span className="live-ping absolute inset-0 rounded-full bg-event" />
                    <span className="relative size-2.5 rounded-full bg-event" />
                  </span>
                  Live update
                  {event.announcementAt && (
                    <span className="font-semibold tracking-normal text-muted-foreground normal-case">
                      · {timeAgo(event.announcementAt)}
                    </span>
                  )}
                  <Megaphone className="ml-auto size-4 text-event" aria-hidden="true" />
                </div>
                <p className="text-pretty">{event.announcement}</p>
              </aside>
            </Reveal>
          )}

          <Reveal>
            <Countdown
              startsAt={event.startsAt.toISOString()}
              endsAt={event.endsAt ? event.endsAt.toISOString() : null}
            />
          </Reveal>

          <Reveal>
            <section aria-label="Details" className="overflow-hidden rounded-3xl bg-card sticker">
              <ul className="divide-y divide-border">
                <li className="flex items-start gap-3 p-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-event-soft text-event">
                    <Clock className="size-5" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold">{day}</span>
                    <span className="text-sm text-muted-foreground">{time}</span>
                  </div>
                  <a
                    href={`/i/${event.slug}/calendar`}
                    className="press flex shrink-0 items-center gap-1.5 rounded-full bg-event px-3 py-2 text-sm font-semibold text-primary-foreground sticker-sm"
                  >
                    <CalendarPlus className="size-4" aria-hidden="true" />
                    Save
                  </a>
                </li>
                {(event.locationName || event.address) && (
                  <li className="flex items-start gap-3 p-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-event-soft text-event">
                      <MapPin className="size-5" aria-hidden="true" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="font-semibold">{event.locationName || 'Location'}</span>
                      {showAddress && mapsHref ? (
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-muted-foreground underline-offset-2 hover:underline"
                        >
                          {isMapsLink(event.address!) ? 'Open in Google Maps' : event.address}
                        </a>
                      ) : event.address ? (
                        <span className="text-sm text-muted-foreground">
                          Address unlocks once you RSVP.
                        </span>
                      ) : null}
                    </div>
                    {showAddress && mapsHref && (
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noreferrer"
                        className="press shrink-0 rounded-full bg-event px-3 py-2 text-sm font-semibold text-primary-foreground sticker-sm"
                      >
                        Map
                      </a>
                    )}
                  </li>
                )}
              </ul>
              {event.description && (
                <p className="border-t border-border p-4 leading-relaxed whitespace-pre-line">
                  {event.description}
                </p>
              )}
            </section>
          </Reveal>

          {(reel.length > 0 || event.photoAlbumUrl) && (
            <Reveal>
              <section aria-label="Photos" className="flex flex-col gap-3">
                <h2 className="font-display text-2xl font-extrabold">Photos</h2>
                {reel.length > 0 && <PhotoReel photos={reel} title={event.title} />}
                {event.photoAlbumUrl && (
                  <a
                    href={event.photoAlbumUrl}
                    target="_blank"
                    rel="noreferrer nofollow ugc"
                    className="press flex items-center gap-3 rounded-2xl bg-card p-4 sticker-sm"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-event text-primary-foreground">
                      <Camera className="size-5" aria-hidden="true" />
                    </span>
                    <span className="flex flex-col">
                      <span className="font-bold">Add &amp; see party photos</span>
                      <span className="text-sm text-muted-foreground">Our shared album. Drop yours in after the party!</span>
                    </span>
                  </a>
                )}
              </section>
            </Reveal>
          )}

          {event.giftMode !== 'none' && (
            <Reveal>
              <GiftSection
                slug={event.slug}
                mode={event.giftMode}
                note={event.giftNote}
                fundUrl={event.fundUrl}
                items={giftRows}
                myRsvpId={attending ? existing.id : null}
              />
            </Reveal>
          )}

          {event.showGuests && guestChips.length > 0 ? (
            <Reveal>
              <GuestList going={guestChips} maybe={maybeCount} />
            </Reveal>
          ) : going.length > 0 && (
            <Reveal>
              <p
                key={goingPeople}
                className="animate-pop-in flex items-center justify-center gap-2 rounded-full bg-card px-4 py-3 text-center text-sm font-semibold sticker-sm"
              >
                <PartyPopper className="size-5 text-event" aria-hidden="true" />
                {going.length === 1 ? '1 family is' : `${going.length} families are`} in ·{' '}
                {goingPeople} {goingPeople === 1 ? 'person' : 'people'}
              </p>
            </Reveal>
          )}

          <Reveal>
            {open ? (
              <RsvpForm
                slug={event.slug}
                guestToken={guest ? guestToken : ''}
                defaultName={existing?.name ?? guest?.name ?? ''}
                deadline={event.rsvpDeadline ? formatShortDate(event.rsvpDeadline, event.country) : null}
                questions={event.questions}
                title={event.title}
                when={`${day} · ${time}`}
                calendar={calendar}
                textsOn={textsOptIn}
                canText={textsEnabled}
                emailOn={emailOn}
                offer={isHost || !features.signups ? null : offerHref(event, 'reply')}
                country={event.country}
                existing={
                  existing
                    ? {
                        status: existing.status as 'going' | 'maybe' | 'no',
                        adults: existing.adults,
                        kids: existing.kids,
                        kidsDetails: existing.kidsDetails ?? [],
                        diet: existing.diet ?? '',
                        allergies: existing.allergies ?? '',
                        note: existing.note ?? '',
                        phone: existing.phone ?? '',
                        email: existing.email ?? '',
                        answers: existing.answers,
                        waitlisted: existing.waitlisted,
                        replyPath: `/r/${existing.editToken}`,
                      }
                    : null
                }
              />
            ) : (
              <section className="rounded-2xl bg-card p-5 sticker">
                <h2 className="text-xl font-semibold">Replies are closed</h2>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {existing
                    ? `Your reply: ${existing.status === 'going' ? 'Going' : existing.status === 'maybe' ? 'Maybe' : "Can't make it"}. Reach out to the host if anything changes.`
                    : 'Reach out to the host directly if you still want to come.'}
                </p>
              </section>
            )}
          </Reveal>

          {existing && chat && (
            <Reveal>
              <HostChat
                slug={event.slug}
                host={event.hostName || 'the host'}
                items={chat}
                maxLength={MAX_CHAT_LENGTH}
                emailed={emailOn && Boolean(existing.email) && !existing.emailOptOut}
              />
            </Reveal>
          )}

          {!existing && !isDemo(event.slug) && (
            <details className="rounded-2xl bg-card px-5 py-3 sticker-sm">
              <summary className="cursor-pointer py-1 text-sm font-bold">Already replied? Find my reply</summary>
              <div className="flex flex-col gap-3 pt-2 pb-2">
                {emailOn ? (
                  <FindReply />
                ) : (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Open it on the phone you replied from, or ask the host to send you your reply link.
                  </p>
                )}
              </div>
            </details>
          )}

          {event.comments && (
            <Reveal>
              <Comments
                slug={event.slug}
                items={comments}
                defaultName={existing?.name ?? guest?.name ?? ''}
                canDeleteAll={isHost}
                maxLength={MAX_COMMENT_LENGTH}
              />
            </Reveal>
          )}

          <p className="pt-2 text-center text-xs text-muted-foreground">
            Sent with{' '}
            {offersOn(event) ? (
              <a
                href={`/?from=${sourceFor(event, 'invite')}`}
                data-track="invite_footer"
                className="font-display font-semibold text-foreground underline underline-offset-2"
              >
                seeya
              </a>
            ) : (
              <span className="font-display font-semibold text-foreground">seeya</span>
            )}
            {' · '}
            <a href="/replies" className="underline-offset-2 hover:underline">
              My replies
            </a>
            {' · '}
            <a href={`/i/${slug}/report`} className="underline-offset-2 hover:underline">
              Report
            </a>
          </p>
        </div>
      </main>
    </div>
  )
}
