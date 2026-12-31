'use server'

import { and, eq, isNull, sql } from 'drizzle-orm'
import { cookies, headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { db } from '@/lib/db'
import { events, inviteComments } from '@/lib/db/schema'
import { makeToken, str, UUID } from '@/lib/form'
import { sendPushToUser } from '@/lib/push'
import { allow, currentIpKey, hit, SLOW_DOWN } from '@/lib/rate-limit'
import { getOrigin, getSession, getUserId } from '@/lib/session'
import { track } from '@/lib/insights'
import { commentCookie, commentCookieOptions, commentOwnerKey, MAX_COMMENT_LENGTH, MAX_COMMENTS_PER_EVENT } from '@/lib/comments'

export type CommentState = { ok: boolean; message: string } | null


/** A guest (or the host) leaves a note on the invite. Plain text only; links are never made clickable. */
export async function postComment(slug: string, _prev: CommentState, formData: FormData): Promise<CommentState> {
  if (str(formData, 'website')) {
    const h = await headers()
    after(() => track('honeypot', { headers: h, path: `/i/${slug}`, props: { form: 'comment' } }))
    return { ok: true, message: 'Thanks!' }
  }
  const [event] = await db.select().from(events).where(eq(events.slug, slug)).limit(1)
  if (!event || event.status === 'archived' || !event.comments) return { ok: false, message: 'Comments are off for this invite.' }

  const name = str(formData, 'name', 60)
  const body = str(formData, 'body', MAX_COMMENT_LENGTH + 1).trim()
  if (!name) return { ok: false, message: 'Add your name so the host knows who it is from.' }
  if (!body) return { ok: false, message: 'Write something first.' }
  if (body.length > MAX_COMMENT_LENGTH) return { ok: false, message: `Keep it under ${MAX_COMMENT_LENGTH} characters.` }

  const ip = await currentIpKey()
  if (!(await allow([`comment:${event.id}:${ip}`, 12, 600], [`comment:${ip}`, 40, 3600]))) return { ok: false, message: SLOW_DOWN }

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(inviteComments)
    .where(eq(inviteComments.eventId, event.id))
  if (n >= MAX_COMMENTS_PER_EVENT) return { ok: false, message: 'This invite has stopped taking comments.' }

  const session = await getSession()
  const byHost = session?.user?.id === event.userId
  const jar = await cookies()
  let device = jar.get(commentCookie)?.value
  if (!device) {
    device = makeToken(18)
    jar.set(commentCookie, device, commentCookieOptions(await getOrigin()))
  }
  await db.insert(inviteComments).values({ eventId: event.id, name, body, ownerKey: commentOwnerKey(device), byHost })
  revalidatePath(`/i/${slug}`)
  revalidatePath(`/events/${event.id}`, 'layout')

  if (!byHost && (await hit(`push:comment:${event.id}`, 20, 600)))
    after(() =>
      sendPushToUser(event.userId, {
        title: `${name} commented`,
        body: body.length > 90 ? `${body.slice(0, 87)}...` : body,
        url: `/events/${event.id}`,
        tag: `comment-${event.id}`,
      }),
    )
  return { ok: true, message: 'Posted!' }
}

/** The person who wrote a comment (same browser) or the host can take it down. */
export async function deleteComment(slug: string, commentId: string) {
  if (!UUID.test(commentId)) return
  const [event] = await db.select({ id: events.id, userId: events.userId }).from(events).where(eq(events.slug, slug)).limit(1)
  if (!event) return
  const session = await getSession()
  const isHost = session?.user?.id === event.userId
  const device = (await cookies()).get(commentCookie)?.value
  if (!isHost && !device) return
  await db
    .update(inviteComments)
    .set({ hiddenAt: new Date() })
    .where(
      and(
        eq(inviteComments.id, commentId),
        eq(inviteComments.eventId, event.id),
        isNull(inviteComments.hiddenAt),
        isHost ? undefined : eq(inviteComments.ownerKey, commentOwnerKey(device!)),
      ),
    )
  revalidatePath(`/i/${slug}`)
  revalidatePath(`/events/${event.id}`, 'layout')
}

/** Host-side hide from the dashboard, by event id. */
export async function hideCommentByHost(eventId: string, commentId: string) {
  const userId = await getUserId()
  if (!UUID.test(commentId)) return
  const [event] = await db
    .select({ id: events.id, slug: events.slug })
    .from(events)
    .where(and(eq(events.id, eventId), eq(events.userId, userId)))
    .limit(1)
  if (!event) return
  await db
    .update(inviteComments)
    .set({ hiddenAt: new Date() })
    .where(and(eq(inviteComments.id, commentId), eq(inviteComments.eventId, event.id)))
  revalidatePath(`/i/${event.slug}`)
  revalidatePath(`/events/${eventId}`, 'layout')
}
