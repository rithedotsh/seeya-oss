// Emails to the people who run this Seeya install: instant notes (new host, new party) and
// the daily and weekly reports. Sent to SEEYA_ALERT_EMAILS, or SEEYA_ADMIN_EMAILS when that
// is empty, through the same SMTP settings as password resets. Only when SEEYA_INSIGHTS=1.
import { emailConfigured, sendEmail } from '@/lib/email'
import { insightsEnabled } from '@/lib/insights'
import { siteUrl } from '@/lib/site-url'

export function alertEmailList() {
  const raw = process.env.SEEYA_ALERT_EMAILS || process.env.SEEYA_ADMIN_EMAILS || ''
  return raw
    .split(',')
    .map((e) => e.trim())
    .filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export type ReportSection = { heading: string; rows: [label: string, value: string][]; note?: string }

export type AdminEmail = {
  subject: string
  intro: string
  sections?: ReportSection[]
  /** Path on this site, e.g. /admin */
  link?: string
}

function render(msg: AdminEmail) {
  const site = siteUrl() || 'http://localhost:3000'
  const url = msg.link ? new URL(msg.link, site).toString() : null
  const text = [
    msg.intro,
    ...(msg.sections ?? []).flatMap((s) => [
      '',
      s.heading.toUpperCase(),
      ...s.rows.map(([l, v]) => `  ${l}: ${v}`),
      ...(s.note ? [`  ${s.note}`] : []),
    ]),
    ...(url ? ['', `Open the dashboard: ${url}`] : []),
    '',
    'Sent by your Seeya install because SEEYA_INSIGHTS=1.',
  ].join('\n')
  const section = (s: ReportSection) => `
<h2 style="font-size:15px;margin:22px 0 8px">${escape(s.heading)}</h2>
<table style="width:100%;border-collapse:collapse;font-size:14px">
${s.rows
  .map(
    ([l, v]) =>
      `<tr><td style="padding:5px 0;border-bottom:1px solid #f0e6d6">${escape(l)}</td><td style="padding:5px 0;border-bottom:1px solid #f0e6d6;text-align:right;font-weight:700">${escape(v)}</td></tr>`,
  )
  .join('\n')}
</table>${s.note ? `<p style="font-size:13px;color:#6b5b4b;margin:6px 0 0">${escape(s.note)}</p>` : ''}`
  const html = `<!doctype html><html><body style="margin:0;background:#fff8e6;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#2a1f14">
<div style="max-width:560px;margin:0 auto;padding:28px 18px">
<p style="font-size:22px;font-weight:800;margin:0 0 16px">seeya! <span style="font-size:13px;font-weight:600;color:#6b5b4b">admin</span></p>
<div style="background:#ffffff;border-radius:20px;padding:22px;border:2px solid #2a1f14">
<p style="font-size:16px;line-height:1.5;margin:0">${escape(msg.intro)}</p>
${(msg.sections ?? []).map(section).join('\n')}
${url ? `<p style="margin:22px 0 0"><a href="${escape(url)}" style="display:inline-block;background:#ff7a2f;color:#ffffff;text-decoration:none;font-weight:700;padding:11px 18px;border-radius:999px">Open the dashboard</a></p>` : ''}
</div>
<p style="font-size:12px;color:#6b5b4b;margin:14px 4px 0">Sent by your Seeya install because SEEYA_INSIGHTS=1.</p>
</div></body></html>`
  return { text, html }
}

/** Emails every alert address. Never throws. Returns how many were sent. */
export async function emailAdmins(msg: AdminEmail) {
  if (!insightsEnabled() || !emailConfigured()) return 0
  const to = alertEmailList()
  if (!to.length) return 0
  try {
    const { text, html } = render(msg)
    await sendEmail({ to: to.join(', '), subject: msg.subject, text, html })
    return to.length
  } catch (error) {
    console.error('admin email failed', (error as Error).message)
    return 0
  }
}
