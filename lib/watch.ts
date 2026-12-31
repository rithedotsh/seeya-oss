// What Seeya records about key moments, and the simple rules that warn the admin when
// something looks like abuse. Everything here is a no-op unless SEEYA_INSIGHTS=1.
// This only watches and tells; blocking and rate limits live with each feature.
import { createHmac } from 'node:crypto'
import { pool } from '@/lib/db'
import { insightsEnabled, recentCount, track, type TrackInput } from '@/lib/insights'
import { alertAdmins, notifyAdmins } from '@/lib/notify'

// A few of the most common throwaway-email services. Not a block list, just a hint in the alert.
const DISPOSABLE = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.info', 'sharklasers.com', '10minutemail.com',
  'temp-mail.org', 'tempmail.com', 'tempmail.dev', 'yopmail.com', 'trashmail.com', 'getnada.com',
  'dispostable.com', 'maildrop.cc', 'throwawaymail.com', 'fakeinbox.com', 'mailnesia.com', 'mintemail.com',
  'emailondeck.com', 'mohmal.com', 'tempail.com', 'burnermail.io', 'spamgourmet.com', 'mail.tm', 'tmpmail.org',
])

export const emailDomain = (email: string) => email.split('@')[1]?.toLowerCase() ?? ''
export const isDisposable = (email: string) => DISPOSABLE.has(emailDomain(email))

const secret = () => process.env.BETTER_AUTH_SECRET || 'seeya-insights'
const emailKey = (email: string) =>
  createHmac('sha256', secret()).update(`email:${email.trim().toLowerCase()}`).digest('base64url').slice(0, 16)

const where = (country: string | null, device: string) =>
  [country && `from ${country}`, device === 'bot' ? 'by a script or bot' : device !== 'unknown' && `on ${device}`].filter(Boolean).join(' ')

export async function onSignup(user: { id: string; name: string; email: string }, input: TrackInput) {
  if (!insightsEnabled()) return
  const disposable = isDisposable(user.email)
  const info = await track('signup', { ...input, userId: user.id, path: '/sign-up', props: { domain: emailDomain(user.email), disposable } })
  const fromSameNetwork = info?.ipKey ? await recentCount('signup', 'ipKey', info.ipKey, 60) : 0
  if (fromSameNetwork >= 3) {
    // Stop pinging for each one and send a single warning instead.
    await alertAdmins('signup-burst', info!.ipKey!, `${fromSameNetwork} new accounts from the same network in the last hour. Could be one person making throwaway accounts.`)
    return
  }
  const { rows } = await pool.query(
    `select count(*)::int as n, count(*) filter (where "createdAt" > (now() at time zone 'UTC') - interval '1 hour')::int as hour from "user"`,
  )
  const total = rows[0]?.n ?? 0
  if ((rows[0]?.hour ?? 0) > 15) {
    await alertAdmins('signup-wave', 'all', `${rows[0].hour} sign-ups in the last hour. Big news, or a bot. Individual sign-up pings are paused for now.`, 1)
    return
  }
  await notifyAdmins({
    title: '🎉 New Seeya host',
    body: `${user.name || 'Someone'} (@${emailDomain(user.email)}) just signed up${info ? ` ${where(info.country, info.device)}` : ''}. That's host #${total}.${disposable ? ' Uses a throwaway email.' : ''}`,
    url: '/admin',
    tag: `signup-${user.id}`,
  })
}

export async function onSignIn(userId: string, input: TrackInput) {
  await track('sign_in', { ...input, userId, path: '/sign-in' })
}

export async function onSignInFailed(email: string, input: TrackInput) {
  if (!insightsEnabled()) return
  const target = email ? emailKey(email) : null
  const info = await track('sign_in_failed', { ...input, path: '/sign-in', props: { target } })
  if (info?.ipKey) {
    const n = await recentCount('sign_in_failed', 'ipKey', info.ipKey, 15)
    if (n >= 10) await alertAdmins('password-guessing', info.ipKey, `${n} wrong passwords from one network in 15 minutes${info.country ? ` (${info.country})` : ''}. Someone may be guessing passwords.`)
  }
  if (target) {
    const { rows } = await pool.query(
      `select count(*)::int as n, count(distinct "ipKey")::int as nets from app_events
       where "name" = 'sign_in_failed' and "props"->>'target' = $1 and "createdAt" > now() - interval '1 hour'`,
      [target],
    )
    const { n, nets } = rows[0] ?? { n: 0, nets: 0 }
    if (n >= 8 && nets >= 3)
      await alertAdmins('account-targeted', target, `One account had ${n} wrong passwords from ${nets} different networks in the last hour. Someone may be trying to break into it.`)
  }
}

export async function onEventCreated(userId: string, eventId: string, input: TrackInput) {
  if (!insightsEnabled()) return
  await track('event_created', { ...input, userId, eventId, path: '/events' })
  const n = await recentCount('event_created', 'userId', userId, 60)
  if (n >= 10) {
    const { rows } = await pool.query(`select "email" from "user" where "id" = $1`, [userId])
    await alertAdmins('event-burst', userId, `${rows[0]?.email ?? 'One account'} made ${n} parties in the last hour. Could be spam invites.`)
  }
}

export async function onRsvp(eventId: string, input: TrackInput & { status: string; isNew: boolean }) {
  if (!insightsEnabled()) return
  const info = await track('rsvp', { ...input, eventId, path: '/i/x', props: { status: input.status, new: input.isNew } })
  if (info?.ipKey) {
    const n = await recentCount('rsvp', 'ipKey', info.ipKey, 10)
    if (n >= 25) await alertAdmins('rsvp-flood', info.ipKey, `${n} replies from one network in 10 minutes. Someone may be spamming an invite.`)
  }
}

export async function onUpload(kind: 'album_upload' | 'baby_upload', eventId: string | null, input: TrackInput & { bytes?: number }) {
  if (!insightsEnabled()) return
  const info = await track(kind, { ...input, eventId, props: { mb: input.bytes ? Math.round(input.bytes / 100_000) / 10 : null } })
  if (info?.ipKey) {
    const n = await recentCount(kind, 'ipKey', info.ipKey, 60)
    if (n >= 300) await alertAdmins('upload-flood', info.ipKey, `${n} uploads from one network in the last hour. Worth a look in case someone is filling up storage.`)
  }
}
