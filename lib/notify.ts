// Tells the people who run this Seeya install about new sign-ups and anything that looks
// like abuse. Sent as a push notification to the admins' phones (the same notifications hosts
// turn on for replies) and, if SEEYA_ALERT_WEBHOOK is set, to a webhook: an ntfy.sh topic,
// a Discord or Slack incoming webhook, or anything that accepts JSON.
import { pool } from '@/lib/db'
import { insightsEnabled } from '@/lib/insights'
import { sendPushToUser } from '@/lib/push'
import { siteUrl } from '@/lib/site-url'

const adminEmails = () =>
  (process.env.SEEYA_ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

let cache: { ids: string[]; at: number } | null = null

/** The admin accounts, listed by email in SEEYA_ADMIN_EMAILS. With none listed, nobody is an admin. */
export async function adminUserIds() {
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.ids
  const emails = adminEmails()
  let ids: string[] = []
  if (emails.length) {
    const { rows } = await pool.query(`select "id" from "user" where lower("email") = any($1)`, [emails])
    ids = rows.map((r) => r.id as string)
  }
  // An admin who has not signed up yet would otherwise stay locked out for the full 5 minutes.
  cache = { ids, at: ids.length < emails.length ? Date.now() - 4.5 * 60_000 : Date.now() }
  return ids
}

export async function isAdmin(userId: string | null | undefined) {
  if (!userId || !insightsEnabled()) return false
  return (await adminUserIds()).includes(userId)
}

export type AdminMessage = { title: string; body: string; url?: string; tag?: string; priority?: 'high' | 'default' | 'low' }

async function sendWebhook(msg: AdminMessage) {
  const url = process.env.SEEYA_ALERT_WEBHOOK
  if (!url) return
  const site = siteUrl() || 'http://localhost:3000'
  const link = msg.url ? new URL(msg.url, site).toString() : undefined
  try {
    const host = new URL(url).hostname
    if (host === 'ntfy.sh' || host.startsWith('ntfy.')) {
      await fetch(url, {
        method: 'POST',
        body: msg.body,
        headers: {
          Title: msg.title.replace(/[^\x20-\x7e]/g, ''),
          ...(link ? { Click: link } : {}),
          Priority: msg.priority === 'high' ? '4' : msg.priority === 'low' ? '2' : '3',
          Tags: msg.priority === 'high' ? 'warning' : 'tada',
        },
        signal: AbortSignal.timeout(5000),
      })
      return
    }
    const text = `*${msg.title}*\n${msg.body}${link ? `\n${link}` : ''}`
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Slack reads "text", Discord reads "content".
      body: JSON.stringify({ text, content: text.replace(/^\*(.*)\*$/m, '**$1**') }),
      signal: AbortSignal.timeout(5000),
    })
  } catch (error) {
    console.error('notify: webhook failed', (error as Error).message)
  }
}

/** Sends a message to every admin. Never throws. */
export async function notifyAdmins(msg: AdminMessage) {
  if (!insightsEnabled()) return
  try {
    const ids = await adminUserIds()
    await Promise.all([
      ...ids.map((id) => sendPushToUser(id, { title: msg.title, body: msg.body, url: msg.url ?? '/admin', tag: msg.tag })),
      sendWebhook(msg),
    ])
  } catch (error) {
    console.error('notify: failed', (error as Error).message)
  }
}

/**
 * Sends a warning about possible abuse, at most once per kind and key every `quietHours`.
 * Every alert is also kept for the admin dashboard.
 */
export async function alertAdmins(kind: string, key: string, message: string, quietHours = 6) {
  if (!insightsEnabled()) return
  try {
    const { rows } = await pool.query(
      `select 1 from app_alerts where "kind" = $1 and "key" = $2 and "createdAt" > now() - make_interval(hours => $3) limit 1`,
      [kind, key, quietHours],
    )
    if (rows.length) return
    await pool.query(`insert into app_alerts ("kind", "key", "message") values ($1, $2, $3)`, [kind, key.slice(0, 120), message.slice(0, 500)])
    await notifyAdmins({ title: '⚠️ Seeya: check this', body: message, url: '/admin#alerts', tag: `alert-${kind}`, priority: 'high' })
  } catch (error) {
    console.error('notify: alert failed', (error as Error).message)
  }
}
