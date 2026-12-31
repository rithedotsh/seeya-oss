import { ART_THEMES, artTheme } from '@/lib/themes'
import { themeSvg } from '@/lib/themes/draw'

export const dynamic = 'force-static'
export const generateStaticParams = () => ART_THEMES.map((t) => ({ id: t.id }))

/** A still picture of a drawn theme, for the invite editor, the gallery and the envelope. */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const theme = artTheme((await ctx.params).id)
  if (!theme) return new Response('Not found', { status: 404 })
  return new Response(themeSvg(theme), {
    headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=604800' },
  })
}
