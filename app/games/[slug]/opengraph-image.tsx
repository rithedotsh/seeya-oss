import { notFound } from 'next/navigation'
import { GAME_PAGES, gamePageOf } from '@/lib/game-pages'
import { PAGE_IMAGE_SIZE, pageImage } from '@/lib/page-image'

export const size = PAGE_IMAGE_SIZE
export const contentType = 'image/png'
export const alt = 'Seeya party games'
export const dynamicParams = false

export function generateStaticParams() {
  return GAME_PAGES.map((g) => ({ slug: g.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const game = gamePageOf((await params).slug)
  if (!game) notFound()
  return pageImage({ label: game.name, title: game.h1, color: game.color })
}
