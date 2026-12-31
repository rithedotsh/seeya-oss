'use server'

import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { after } from 'next/server'
import { db } from '@/lib/db'
import { events, rsvps } from '@/lib/db/schema'
import { emailConfigured } from '@/lib/email'
import { EMAIL, rsvpCookieName, str } from '@/lib/form'
import { guestEmailOn, mayEmailGuest, sendReplyCopy, sendReplyLinks } from '@/lib/guest-email'
import { allow, currentIpKey, SLOW_DOWN } from '@/lib/rate-limit'

export type SendState = { ok: boolean; message: string } | null

/** Emails a guest their own reply. Only works in the browser that holds the reply. */
export async function emailMyReply(slug: string, _prev: SendState, formData: FormData): Promise<SendState> {
  const email = str(formData, 'email', 200).toLowerCase()
  if (!EMAIL.test(email)) return { ok: false, message: 'That email looks incomplete.' }
  const [event] = await db.select().from(events).where(eq(events.slug, slug)).limit(1)
  if (!event || event.status === 'archived' || !guestEmailOn(event))
    return { ok: false, message: 'Email is off for this party. Text or copy the link instead.' }
  const token = (await cookies()).get(rsvpCookieName(event.id))?.value
  const [reply] = token
    ? await db.select().from(rsvps).where(and(eq(rsvps.eventId, event.id), eq(rsvps.editToken, token))).limit(1)
    : []
  if (!reply) return { ok: false, message: "We couldn't find your reply on this device." }
  if (reply.emailOptOut) return { ok: false, message: 'You unsubscribed from emails for this party. Text or copy the link instead.' }
  if (!(await mayEmailGuest(email, await currentIpKey()))) return { ok: false, message: SLOW_DOWN }

  if (reply.email !== email) {
    await db.update(rsvps).set({ email }).where(eq(rsvps.id, reply.id))
    revalidatePath(`/i/${slug}`)
    revalidatePath(`/events/${event.id}`, 'layout')
  }
  const sent = await sendReplyCopy(event, { ...reply, email })
  return sent
    ? { ok: true, message: `Sent to ${email}. Check spam if you don't see it.` }
    : { ok: false, message: "The email didn't go out. Text or copy the link instead." }
}

/** "Find my reply" for someone on a new phone. The answer is the same whether or not we know the address. */
export async function findMyReplies(_prev: SendState, formData: FormData): Promise<SendState> {
  const done = {
    ok: true,
    message: "If that email is on a reply, your link is on its way. Nothing after a few minutes? Check spam, or ask the host to send you your reply link.",
  }
  if (str(formData, 'website')) return done
  const email = str(formData, 'email', 200).toLowerCase()
  if (!EMAIL.test(email)) return { ok: false, message: 'That email looks incomplete.' }
  if (!emailConfigured()) return { ok: false, message: "This site can't send email yet. Ask the host for your reply link." }
  const ip = await currentIpKey()
  if (!(await allow([`find:${ip}`, 10, 3600]))) return { ok: false, message: SLOW_DOWN }
  // Runs after the response, so neither the words nor the timing give away who replied.
  after(async () => {
    if (await mayEmailGuest(email, ip)) await sendReplyLinks(email)
  })
  return done
}
