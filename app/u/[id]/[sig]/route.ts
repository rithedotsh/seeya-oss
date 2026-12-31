import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { rsvps } from '@/lib/db/schema'
import { UUID } from '@/lib/form'
import { validUnsubscribe } from '@/lib/guest-email'

// Unsubscribe link in guest emails. GET from the link, POST from the mail app's one-click button.
async function unsubscribe(params: Promise<{ id: string; sig: string }>) {
  const { id, sig } = await params
  if (!UUID.test(id) || !validUnsubscribe(id, sig)) return page('This unsubscribe link is not valid.', 404)
  await db.update(rsvps).set({ emailOptOut: true }).where(eq(rsvps.id, id))
  return page("You're unsubscribed. Seeya won't email you about this party again.", 200)
}

function page(message: string, status: number) {
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Seeya</title></head>
<body style="margin:0;background:#fff8e6;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#2a1f14">
<div style="max-width:420px;margin:15vh auto;padding:24px;background:#fff;border:2px solid #2a1f14;border-radius:20px">
<p style="font-size:22px;font-weight:800;margin:0 0 12px">seeya!</p><p style="font-size:16px;line-height:1.5;margin:0">${message}</p>
</div></body></html>`
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

export async function GET(_request: Request, ctx: { params: Promise<{ id: string; sig: string }> }) {
  return unsubscribe(ctx.params)
}

export async function POST(_request: Request, ctx: { params: Promise<{ id: string; sig: string }> }) {
  return unsubscribe(ctx.params)
}
