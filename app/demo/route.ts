import { DEMO_SLUG } from '@/lib/demo'
import { demoNeedsSeed, resetDemo } from '@/lib/demo-seed'

// /demo: the public demo party. Creates it on the first visit (or after the sample data
// changes), then opens the invite.
export async function GET() {
  if (await demoNeedsSeed()) await resetDemo()
  return new Response(null, { status: 307, headers: { Location: `/i/${DEMO_SLUG}` } })
}
