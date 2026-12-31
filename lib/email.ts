import nodemailer, { type Transporter } from 'nodemailer'

// Outgoing email (today: password reset links). Any SMTP server works: Resend, Postmark,
// Amazon SES, Mailgun, Gmail with an app password, or your own.
//
//   SMTP_URL=smtps://user:password@smtp.example.com:465
//   or SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD (SMTP_SECURE=1 for port 465)
//   EMAIL_FROM="Seeya <hello@example.com>"

export function emailConfigured() {
  return !!(process.env.SMTP_URL || process.env.SMTP_HOST)
}

let transport: Transporter | null = null
function smtp() {
  if (!transport) {
    if (process.env.SMTP_URL) {
      transport = nodemailer.createTransport(process.env.SMTP_URL)
    } else {
      const port = Number(process.env.SMTP_PORT) || 587
      transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === '1' : port === 465,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? '' } : undefined,
      })
    }
  }
  return transport
}

function fromAddress() {
  return process.env.EMAIL_FROM || process.env.CONTACT_EMAIL || 'seeya@localhost'
}

export async function sendEmail(message: {
  to: string
  subject: string
  text: string
  html?: string
  headers?: Record<string, string>
}) {
  if (!emailConfigured()) {
    // Without SMTP the message can't go anywhere. Say so in the server log, where whoever
    // runs this install can see it, without printing the message (it may hold a secret link).
    console.warn(`Email is not set up (SMTP_URL or SMTP_HOST), so "${message.subject}" was not sent.`)
    return false
  }
  await smtp().sendMail({ from: fromAddress(), ...message })
  return true
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** A short, friendly email with one button. Plain text is always included too. */
export function simpleEmail(opts: {
  greeting: string
  lines: string[]
  button: { label: string; url: string }
  /** More links under the button, when one email covers several parties. */
  links?: { label: string; url: string }[]
  footer: string
  unsubscribeUrl?: string
}) {
  const text = [
    opts.greeting,
    '',
    ...opts.lines,
    '',
    `${opts.button.label}: ${opts.button.url}`,
    ...(opts.links ?? []).map((l) => `${l.label}: ${l.url}`),
    '',
    opts.footer,
    ...(opts.unsubscribeUrl ? [`Unsubscribe: ${opts.unsubscribeUrl}`] : []),
  ].join('\n')
  const html = `<!doctype html><html><body style="margin:0;background:#fff8e6;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#2a1f14">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
<p style="font-size:22px;font-weight:800;margin:0 0 20px">seeya!</p>
<div style="background:#ffffff;border-radius:20px;padding:24px;border:2px solid #2a1f14">
<p style="font-size:16px;margin:0 0 12px">${escape(opts.greeting)}</p>
${opts.lines.map((l) => `<p style="font-size:16px;line-height:1.5;margin:0 0 12px">${escape(l)}</p>`).join('\n')}
<p style="margin:20px 0"><a href="${escape(opts.button.url)}" style="display:inline-block;background:#ff7a2f;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:999px">${escape(opts.button.label)}</a></p>
${(opts.links ?? [])
  .map((l) => `<p style="font-size:16px;line-height:1.5;margin:0 0 12px"><a href="${escape(l.url)}" style="color:#2a1f14;font-weight:700">${escape(l.label)}</a></p>`)
  .join('\n')}
<p style="font-size:13px;line-height:1.5;color:#6b5b4b;margin:0">${escape(opts.footer)}${
    opts.unsubscribeUrl ? ` <a href="${escape(opts.unsubscribeUrl)}" style="color:#6b5b4b">Unsubscribe</a>` : ''
  }</p>
</div></div></body></html>`
  return { text, html }
}
