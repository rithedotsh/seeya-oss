import type { EventPhoto, EventRow } from '@/lib/db/schema'

export const MAX_PHOTOS = 10
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024

export const THEMES = {
  confetti: { label: 'Confetti rain' },
  balloons: { label: 'Balloon float' },
  sparkle: { label: 'Twinkle lights' },
  fireworks: { label: 'Fireworks night' },
} as const
export type ThemeKey = keyof typeof THEMES

/** Fireworks night turns the whole invite dark: a night sky instead of a cover image, gold on midnight. */
export const NIGHT = { color: '#f5c95c', soft: '#0d0b26' } as const

export function isNight(theme: string) {
  return theme === 'fireworks'
}

export function themeOf(key: string): ThemeKey {
  return (key in THEMES ? key : 'confetti') as ThemeKey
}

const DEFAULT_COVERS: Record<string, string> = {
  birthday: '/covers/birthday.png',
  dinner: '/covers/dinner.png',
  shower: '/covers/shower.png',
  holiday: '/covers/holiday.png',
  games: '/covers/games.png',
}

export function photoSrc(slug: string, photo: EventPhoto) {
  return `/i/${slug}/photo/${photo.id}`
}

/** CSS object-position for the cover, so wide crops keep the part the host chose. */
export function coverPosition(event: Pick<EventRow, 'photos'>) {
  const y = event.photos[0]?.focusY
  return `50% ${typeof y === 'number' ? y : 50}%`
}

export function coverSrc(event: Pick<EventRow, 'slug' | 'kind' | 'photos'>) {
  const first = event.photos[0]
  if (first) return photoSrc(event.slug, first)
  return DEFAULT_COVERS[event.kind] ?? '/party.png'
}
