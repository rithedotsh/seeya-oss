import { eq, inArray } from 'drizzle-orm'
import webpush from 'web-push'
import { db } from '@/lib/db'
import { pushSubscriptions } from '@/lib/db/schema'

export type PushPayload = { title: string; body: string; url: string; tag?: string }

export function vapidPublicKey() {
  return process.env.VAPID_PUBLIC_KEY ?? null
}

let configured = false
function configure() {
  const publicKey = process.env.VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  if (!publicKey || !privateKey) return false
  if (!configured) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || (process.env.CONTACT_EMAIL ? `mailto:${process.env.CONTACT_EMAIL}` : 'mailto:hello@seeya.events'), publicKey, privateKey)
    configured = true
  }
  return true
}

export async function sendPushToUser(userId: string, payload: PushPayload) {
  if (!configure()) return
  const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId))
  if (subs.length === 0) return

  const expired: string[] = []
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24 },
        )
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) expired.push(sub.id)
        else console.error('Push send failed', status)
      }
    }),
  )
  if (expired.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, expired))
}
