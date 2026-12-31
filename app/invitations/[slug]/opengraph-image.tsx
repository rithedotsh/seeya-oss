import { notFound } from 'next/navigation'
import { OCCASIONS, occasionOf } from '@/lib/occasions'
import { PAGE_IMAGE_SIZE, pageImage } from '@/lib/page-image'

export const size = PAGE_IMAGE_SIZE
export const contentType = 'image/png'
export const alt = 'Seeya party invitations'
export const dynamicParams = false

export function generateStaticParams() {
  return OCCASIONS.map((o) => ({ slug: o.slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const occasion = occasionOf((await params).slug)
  if (!occasion) notFound()
  return pageImage({ label: occasion.name, title: occasion.h1, cover: occasion.cover, color: '#1b1650' })
}
