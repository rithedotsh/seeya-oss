'use server'

import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { pushSubscriptions } from '@/lib/db/schema'
import { sendPushToUser } from '@/lib/push'
import { getUserId } from '@/lib/session'

type SubscriptionInput = { endpoint: string; keys: { p256dh: string; auth: string } }

function isValid(sub: unknown): sub is SubscriptionInput {
  const s = sub as SubscriptionInput
  return (
    typeof s?.endpoint === 'string' &&
    s.endpoint.startsWith('https://') &&
    s.endpoint.length < 1000 &&
    typeof s.keys?.p256dh === 'string' &&
    typeof s.keys?.auth === 'string' &&
    s.keys.p256dh.length < 200 &&
    s.keys.auth.length < 100
  )
}

export async function savePushSubscription(sub: unknown) {
  const userId = await getUserId()
  if (!isValid(sub)) return { ok: false }
  await db
    .insert(pushSubscriptions)
    .values({ userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    })
  await sendPushToUser(userId, {
    title: 'Notifications are on',
    body: "We'll ping you here when guests reply.",
    url: '/events',
    tag: 'seeya-welcome',
  })
  return { ok: true }
}

export async function removePushSubscription(endpoint: string) {
  const userId = await getUserId()
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, userId)))
}
