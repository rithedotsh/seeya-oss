import { createMcpHandler } from '@modelcontextprotocol/server'
import { assistantServer } from '@/lib/assistant-tools'
import { requestSiteUrl } from '@/lib/request-site-url'

// Lets AI assistants use Seeya's party tools. No sign-in, because the tools only calculate and write
// links (lib/assistant-tools.ts). Nothing people type here is stored or logged.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id',
}
const MAX_BYTES = 50_000

const handler = createMcpHandler(async () => assistantServer(await requestSiteUrl()), { responseMode: 'json' })

export async function POST(request: Request) {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) return new Response('Too large', { status: 413, headers: CORS })
  const answer = await handler.fetch(request)
  const headers = new Headers(answer.headers)
  for (const [k, v] of Object.entries(CORS)) headers.set(k, v)
  return new Response(answer.body, { status: answer.status, headers })
}

// People who open this address in a browser want the explanation. The path has no host, because behind
// Docker or a proxy request.url is the server's inside address.
export function GET(request: Request) {
  if (request.headers.get('accept')?.includes('text/html')) return new Response(null, { status: 307, headers: { Location: '/assistants' } })
  return new Response(null, { status: 405, headers: { ...CORS, Allow: 'POST, OPTIONS' } })
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS })
