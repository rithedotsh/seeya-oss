'use server'

import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect, notFound } from 'next/navigation'
import { after } from 'next/server'
import { itemPaths, removeFiles } from '@/lib/album'
import { db } from '@/lib/db'
import { albumItems, albums, events } from '@/lib/db/schema'
import { str, UUID } from '@/lib/form'
import { allow, currentIpKey } from '@/lib/rate-limit'
import { fileReport, isAdmin, notifyAdmins, REPORT_REASONS, resolveReports, type ReportReason } from '@/lib/reports'
import { requireUser } from '@/lib/session'

// --- Guests report an invite ----------------------------------------------------

export async function reportInvite(slug: string, formData: FormData) {
  const [event] = await db.select({ id: events.id, title: events.title }).from(events).where(eq(events.slug, slug)).limit(1)
  if (!event) notFound()
  const ipKey = await currentIpKey()
  if (await allow([`report:${ipKey}`, 20, 3600])) {
    const raw = str(formData, 'reason', 20)
    const reason: ReportReason = raw in REPORT_REASONS ? (raw as ReportReason) : 'other'
    const n = await fileReport({ kind: 'invite', eventId: event.id, reason, details: str(formData, 'details', 1000), ipKey })
    after(() => notifyAdmins('Invite reported', `“${event.title.slice(0, 60)}”: ${REPORT_REASONS[reason]} (${n})`))
  }
  redirect(`/i/${slug}/report?sent=1`)
}

// --- Site admins ---------------------------------------------------------------------

async function requireAdmin() {
  const user = await requireUser()
  if (!isAdmin(user.email)) notFound()
  return user
}

/** Takes a party offline: the invite stops working and its album closes. Reversible. */
export async function takeDownEvent(eventId: string) {
  await requireAdmin()
  if (!UUID.test(eventId)) return
  await db.update(events).set({ status: 'archived', updatedAt: new Date() }).where(eq(events.id, eventId))
  await db.update(albums).set({ enabled: false }).where(eq(albums.eventId, eventId))
  await resolveReports(eventId, null)
  revalidatePath('/admin/reports')
}

export async function restoreEvent(eventId: string) {
  await requireAdmin()
  if (!UUID.test(eventId)) return
  await db.update(events).set({ status: 'open', updatedAt: new Date() }).where(eq(events.id, eventId))
  await db.update(albums).set({ enabled: true }).where(eq(albums.eventId, eventId))
  revalidatePath('/admin/reports')
}

/** Deletes one reported photo or video and its files. */
export async function removeAlbumItem(eventId: string, itemId: string) {
  await requireAdmin()
  if (!UUID.test(eventId) || !UUID.test(itemId)) return
  const [album] = await db.select({ id: albums.id }).from(albums).where(eq(albums.eventId, eventId)).limit(1)
  if (album) {
    const [item] = await db
      .delete(albumItems)
      .where(and(eq(albumItems.id, itemId), eq(albumItems.albumId, album.id)))
      .returning()
    if (item) await removeFiles(itemPaths(item))
  }
  await resolveReports(eventId, itemId)
  revalidatePath('/admin/reports')
}

export async function dismissReports(eventId: string, targetId: string | null) {
  await requireAdmin()
  if (!UUID.test(eventId) || (targetId && !UUID.test(targetId))) return
  await resolveReports(eventId, targetId)
  revalidatePath('/admin/reports')
}
