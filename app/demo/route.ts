import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { events } from '@/lib/db/schema'
import { DEMO_SLUG } from '@/lib/demo'
import { resetDemo } from '@/lib/demo-seed'

// /demo: the public demo party. Creates it on the first visit, then opens the invite.
export async function GET() {
  const [demo] = await db.select({ id: events.id }).from(events).where(eq(events.slug, DEMO_SLUG)).limit(1)
  if (!demo) await resetDemo()
  return new Response(null, { status: 307, headers: { Location: `/i/${DEMO_SLUG}` } })
}
