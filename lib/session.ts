import { headers } from 'next/headers'
import { redirect, notFound } from 'next/navigation'
import { and, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { events } from '@/lib/db/schema'

export async function getSession() {
  return auth.api.getSession({ headers: await headers() })
}

export async function requireUser() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')
  return session.user
}

export async function getUserId() {
  const session = await getSession()
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

export async function getOwnedEvent(eventId: string, userId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) notFound()
  const [event] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, eventId), eq(events.userId, userId)))
    .limit(1)
  if (!event) notFound()
  return event
}

/**
 * The address to put in links that get shared (invites, album, game, texts).
 * A self-hosted install sets SITE_URL, which wins over request headers: links stay right
 * behind any reverse proxy, and a forged Host header can't change them.
 */
export async function getOrigin() {
  const fixed = process.env.SITE_URL?.trim().replace(/\/+$/, '')
  if (fixed) return fixed
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto =
    h.get('x-forwarded-proto') ?? (process.env.NODE_ENV === 'development' ? 'http' : 'https')
  return `${proto}://${host}`
}
