'use server'

import { sendDailyReport, sendWeeklyReport } from '@/lib/admin-reports'
import { alertEmailList } from '@/lib/admin-email'
import { insightsEnabled } from '@/lib/insights'
import { isAdmin } from '@/lib/notify'
import { allow } from '@/lib/rate-limit'
import { requireUser } from '@/lib/session'

/** Sends one of each admin email right now, so an admin can check they arrive. */
export async function sendTestEmails(): Promise<string> {
  const user = await requireUser()
  if (!insightsEnabled() || !(await isAdmin(user.id))) return 'Not allowed.'
  if (!(await allow([`admin-test-email:${user.id}`, 3, 3600]))) return 'Sent 3 times this hour already. Try later.'
  const daily = await sendDailyReport(true)
  const weekly = await sendWeeklyReport()
  const sent = daily.samples + (weekly.sent ? 1 : 0)
  const to = alertEmailList().join(', ')
  return sent ? `Sent 4 test emails to ${to}: a new host, a new party, the daily check and the weekly report.` : 'Nothing was sent. Check SMTP_URL and SEEYA_ALERT_EMAILS or SEEYA_ADMIN_EMAILS.'
}
