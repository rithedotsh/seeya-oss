'use server'

import { and, eq, isNull } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import {
  chatIsFull,
  chatOn,
  guestCanChat,
  listChat,
  markChatSeen,
  MAX_CHAT_LENGTH,
  type ChatItem,
} from '@/lib/chat'
import { db } from '@/lib/db'
import { chatMessages, events, rsvps } from '@/lib/db/schema'
import { rsvpCookieName, str, UUID } from '@/lib/form'
import { guestEmailOn, mayEmailGuest, sendChatNote } from '@/lib/guest-email'
import { sendPushToUser } from '@/lib/push'
import { allow, currentIpKey, hit, SLOW_DOWN } from '@/lib/rate-limit'
import { getOwnedEvent, getUserId } from '@/lib/session'

export type ChatResult = { ok: boolean; message: string; items?: ChatItem[] }

const FULL = 'This chat is full. Please call or text instead.'

function readBody(formData: FormData) {
  const body = str(formData, 'body', MAX_CHAT_LENGTH + 1)
  if (!body) return { error: 'Write something first.' }
  if (body.length > MAX_CHAT_LENGTH) return { error: `Keep it under ${MAX_CHAT_LENGTH} characters.` }
  return { body }
}

/** The party and this browser's own reply to it. Only the reply's private token opens a chat. */
async function guestSide(slug: string) {
  const [event] = await db.select().from(events).where(eq(events.slug, String(slug))).limit(1)
  if (!event) return null
  const token = (await cookies()).get(rsvpCookieName(event.id))?.value
  if (!token) return null
  const [reply] = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.eventId, event.id), eq(rsvps.editToken, token)))
    .limit(1)
  return reply && guestCanChat(event, reply) ? { event, reply } : null
}

/** One of the host's own parties and a reply to it. */
async function hostSide(eventId: string, rsvpId: string) {
  const event = await getOwnedEvent(String(eventId), await getUserId())
  if (!UUID.test(String(rsvpId))) return null
  const [reply] = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.id, rsvpId), eq(rsvps.eventId, event.id)))
    .limit(1)
  return reply ? { event, reply } : null
}

export async function sendGuestChat(slug: string, formData: FormData): Promise<ChatResult> {
  const side = await guestSide(slug)
  if (!side) return { ok: false, message: 'Messages are off for this invite.' }
  const { event, reply } = side
  const read = readBody(formData)
  if ('error' in read) return { ok: false, message: read.error! }
  const ip = await currentIpKey()
  if (!(await allow([`chat:${reply.id}`, 20, 600], [`chat:ip:${ip}`, 80, 3600]))) return { ok: false, message: SLOW_DOWN }
  if (await chatIsFull(reply.id)) return { ok: false, message: FULL }

  await db.insert(chatMessages).values({ eventId: event.id, rsvpId: reply.id, fromHost: false, body: read.body! })
  revalidatePath(`/events/${event.id}`, 'layout')
  if (await hit(`push:chat:${reply.id}`, 10, 600)) {
    const body = read.body!
    after(() =>
      sendPushToUser(event.userId, {
        title: `${reply.name} messaged you`,
        body: body.length > 90 ? `${body.slice(0, 87)}...` : body,
        url: `/events/${event.id}/chat/${reply.id}`,
        tag: `chat-${reply.id}`,
      }),
    )
  }
  return { ok: true, message: 'Sent', items: await listChat(event.id, reply.id) }
}

export async function sendHostChat(eventId: string, rsvpId: string, formData: FormData): Promise<ChatResult> {
  const side = await hostSide(eventId, rsvpId)
  if (!side || side.reply.hiddenAt || !chatOn(side.event))
    return { ok: false, message: 'Messages are off here, so this was not sent.' }
  const { event, reply } = side
  const read = readBody(formData)
  if ('error' in read) return { ok: false, message: read.error! }
  if (!(await allow([`chat:host:${event.userId}`, 200, 3600]))) return { ok: false, message: SLOW_DOWN }
  if (await chatIsFull(reply.id)) return { ok: false, message: FULL }

  // One email per batch: none if the guest already has something waiting.
  const [waiting] = await db
    .select({ id: chatMessages.id })
    .from(chatMessages)
    .where(and(eq(chatMessages.rsvpId, reply.id), eq(chatMessages.fromHost, true), isNull(chatMessages.seenAt)))
    .limit(1)
  await db.insert(chatMessages).values({ eventId: event.id, rsvpId: reply.id, fromHost: true, body: read.body! })
  revalidatePath(`/events/${event.id}`, 'layout')

  const email = reply.email?.toLowerCase()
  if (!waiting && email && !reply.emailOptOut && guestEmailOn(event) && (await mayEmailGuest(email, await currentIpKey())))
    after(() => sendChatNote(event, { ...reply, email }))
  return { ok: true, message: 'Sent', items: await listChat(event.id, reply.id) }
}

/** The guest has seen the chat down to this message. */
export async function seenByGuest(slug: string, lastId: string) {
  const side = await guestSide(slug)
  if (side && UUID.test(String(lastId))) await markChatSeen(side.reply.id, 'guest', lastId)
}

/** The host has seen the chat down to this message. */
export async function seenByHost(eventId: string, rsvpId: string, lastId: string) {
  const side = await hostSide(eventId, rsvpId)
  if (!side || !UUID.test(String(lastId))) return
  if (await markChatSeen(side.reply.id, 'host', lastId)) revalidatePath(`/events/${side.event.id}`, 'layout')
}
