// OpenAI opens this address to check that whoever lists Seeya in ChatGPT also runs this site. It
// gives out the code in the plugin form when you connect /mcp. The code isn't a secret.
export const dynamic = 'force-dynamic'

export function GET() {
  const code = process.env.OPENAI_APPS_CHALLENGE?.trim()
  return new Response(code || 'Not set up', { status: code ? 200 : 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
}
