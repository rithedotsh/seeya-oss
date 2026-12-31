import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { chatMessages, events, rsvps, type ChatMessageRow, type EventRow, type RsvpRow } from '@/lib/db/schema'
import { isDemo } from '@/lib/demo'

// Private chat between one guest and the host. A conversation belongs to a reply, so the reply's
// private link (or the cookie it sets) is the only thing that opens the guest's side.

export const MAX_CHAT_LENGTH = 1000
// Plenty for a party; this only stops scripted floods.
export const MAX_CHAT_MESSAGES = 400
/** The newest messages shown in a conversation. */
const SHOWN = 200

export type ChatItem = { id: string; fromHost: boolean; body: string; seen: boolean; createdAt: string }

/** Is the chat on for this party? The public demo has no host to answer, so it never is. */
export function chatOn(event: Pick<EventRow, 'slug' | 'guestChat' | 'status'>) {
  return event.guestChat && event.status !== 'archived' && !isDemo(event.slug)
}

/** Can this guest write to the host? Hiding a reply also stops its messages. */
export function guestCanChat(
  event: Pick<EventRow, 'slug' | 'guestChat' | 'status'>,
  reply: Pick<RsvpRow, 'hiddenAt'> | null | undefined,
) {
  return !!reply && !reply.hiddenAt && chatOn(event)
}

export function toChatItem(m: ChatMessageRow): ChatItem {
  return { id: m.id, fromHost: m.fromHost, body: m.body, seen: !!m.seenAt, createdAt: m.createdAt.toISOString() }
}

export async function listChat(eventId: string, rsvpId: string) {
  const rows = await db
    .select()
    .from(chatMessages)
    .where(and(eq(chatMessages.eventId, eventId), eq(chatMessages.rsvpId, rsvpId)))
    .orderBy(desc(chatMessages.createdAt), desc(chatMessages.id))
    .limit(SHOWN)
  return rows.reverse().map(toChatItem)
}

export async function chatIsFull(rsvpId: string) {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(chatMessages)
    .where(eq(chatMessages.rsvpId, rsvpId))
  return n >= MAX_CHAT_MESSAGES
}

/** Marks what the other side wrote, up to the last message on screen, as read. */
export async function markChatSeen(rsvpId: string, reader: 'guest' | 'host', lastId: string) {
  const done = await db
    .update(chatMessages)
    .set({ seenAt: new Date() })
    .where(
      and(
        eq(chatMessages.rsvpId, rsvpId),
        eq(chatMessages.fromHost, reader === 'guest'),
        isNull(chatMessages.seenAt),
        sql`${chatMessages.createdAt} <= (select m."createdAt" from chat_messages m where m."id" = ${lastId} and m."rsvpId" = ${rsvpId})`,
      ),
    )
    .returning({ id: chatMessages.id })
  return done.length
}

/** Unread guest messages per reply, for the host. Hidden replies don't count. */
export async function unreadForHost(eventId: string) {
  const rows = await db
    .select({ rsvpId: chatMessages.rsvpId, n: sql<number>`count(*)::int` })
    .from(chatMessages)
    .innerJoin(rsvps, eq(rsvps.id, chatMessages.rsvpId))
    .where(
      and(
        eq(chatMessages.eventId, eventId),
        eq(chatMessages.fromHost, false),
        isNull(chatMessages.seenAt),
        isNull(rsvps.hiddenAt),
      ),
    )
    .groupBy(chatMessages.rsvpId)
  return Object.fromEntries(rows.map((r) => [r.rsvpId, r.n])) as Record<string, number>
}

/** Unread guest messages per party, across everything this host runs. */
export async function unreadByEvent(userId: string) {
  const rows = await db
    .select({ eventId: chatMessages.eventId, n: sql<number>`count(*)::int` })
    .from(chatMessages)
    .innerJoin(events, eq(events.id, chatMessages.eventId))
    .innerJoin(rsvps, eq(rsvps.id, chatMessages.rsvpId))
    .where(
      and(
        eq(events.userId, userId),
        eq(chatMessages.fromHost, false),
        isNull(chatMessages.seenAt),
        isNull(rsvps.hiddenAt),
      ),
    )
    .groupBy(chatMessages.eventId)
  return new Map(rows.map((r) => [r.eventId, r.n]))
}

/** Which of these replies have something new from the host. */
export async function unreadForGuest(rsvpIds: string[]) {
  if (rsvpIds.length === 0) return new Set<string>()
  const rows = await db
    .selectDistinct({ rsvpId: chatMessages.rsvpId })
    .from(chatMessages)
    .where(and(inArray(chatMessages.rsvpId, rsvpIds), eq(chatMessages.fromHost, true), isNull(chatMessages.seenAt)))
  return new Set(rows.map((r) => r.rsvpId))
}

/** Every conversation of a party with its latest message, newest first. */
export async function listConversations(eventId: string) {
  const latest = db
    .selectDistinctOn([chatMessages.rsvpId])
    .from(chatMessages)
    .where(eq(chatMessages.eventId, eventId))
    .orderBy(asc(chatMessages.rsvpId), desc(chatMessages.createdAt))
    .as('latest')
  return db
    .select({
      rsvpId: rsvps.id,
      name: rsvps.name,
      hiddenAt: rsvps.hiddenAt,
      body: latest.body,
      fromHost: latest.fromHost,
      createdAt: latest.createdAt,
    })
    .from(latest)
    .innerJoin(rsvps, eq(rsvps.id, latest.rsvpId))
    .orderBy(desc(latest.createdAt))
}
