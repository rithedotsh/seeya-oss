import { after, type NextRequest } from 'next/server'
import { deviceOf, insightsEnabled, track } from '@/lib/insights'

const NAMES = new Set(['page_view', 'click'])
const TARGET = /^[a-z0-9_.:-]{1,60}$/i

// Page views and button clicks from the browser (see components/insights-beacon.tsx).
// Answers 204 either way so it tells a scraper nothing.
export async function POST(request: NextRequest) {
  const done = new Response(null, { status: 204 })
  if (!insightsEnabled()) return done
  if (deviceOf(request.headers.get('user-agent')) === 'bot') return done
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (origin && host && new URL(origin).host !== host) return done

  const text = await request.text().catch(() => '')
  if (text.length > 2000) return done
  let body: { n?: unknown; p?: unknown; r?: unknown; t?: unknown }
  try {
    body = JSON.parse(text)
  } catch {
    return done
  }
  const name = typeof body.n === 'string' ? body.n : ''
  if (!NAMES.has(name)) return done
  const target = typeof body.t === 'string' && TARGET.test(body.t) ? body.t : null
  if (name === 'click' && !target) return done

  after(() =>
    track(name, {
      headers: request.headers,
      path: typeof body.p === 'string' ? body.p.slice(0, 500) : null,
      referrer: typeof body.r === 'string' ? body.r.slice(0, 500) : null,
      props: target ? { target } : undefined,
    }),
  )
  return done
}
