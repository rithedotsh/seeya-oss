import type { EventRow } from '@/lib/db/schema'
import { accentOf } from '@/lib/event-utils'
import { NIGHT, THEMES, isNight } from '@/lib/invite'
import type { ArtTheme, ThemeColors } from '@/lib/themes/check'
import { THEME_FILES } from '@/themes'

// Every invite theme, built in or drawn. Import this on the server only: it holds all the
// drawings, which a guest's phone should never have to download.

// tests/themes.test.ts and `pnpm check:themes` check each file, so they're safe to use as they are.
export const ART_THEMES = THEME_FILES as ArtTheme[]
const byId = new Map(ART_THEMES.map((t) => [t.id, t]))

/** The drawn theme with this key, if it is one. */
export function artTheme(key: string): ArtTheme | null {
  return byId.get(key) ?? null
}

export function isTheme(key: string) {
  return Object.hasOwn(THEMES, key) || byId.has(key)
}

export function themeOf(key: string) {
  return isTheme(key) ? key : 'confetti'
}

/** A still picture of a drawn theme, for thumbnails and anywhere a cover photo would go. */
export const themePicture = (id: string) => `/themes/${id}/picture`

// Rainbow party stays the very last choice, even for the birthdays it suits.
const LAST = 'rainbow-party'

/** What the invite editor shows. The picker moves themes that suit the party to the front. */
export const themeChoices = () => {
  const drawn = ART_THEMES.map((t) => ({
    key: t.id,
    label: t.name,
    picture: themePicture(t.id) as string | null,
    bestFor: (t.id === LAST ? [] : t.bestFor) as string[],
  }))
  const builtIn = Object.entries(THEMES).map(([key, t]) => ({ key, label: t.label as string, picture: null, bestFor: [] as string[] }))
  return [...drawn.filter((t) => t.key !== LAST), ...builtIn, ...drawn.filter((t) => t.key === LAST)]
}
export type ThemeChoice = ReturnType<typeof themeChoices>[number]

/** The colors an invite is drawn in. Drawn themes and fireworks night bring their own. */
export function inviteColors(event: Pick<EventRow, 'theme' | 'accent'>) {
  if (isNight(event.theme)) return NIGHT
  const art = artTheme(event.theme)
  return art ? { color: art.colors.main, soft: art.colors.soft } : accentOf(event.accent)
}

/** A drawn theme's colors as the CSS variables every invite component already uses. */
export function themeVars({ page, card, ink, muted, main, onMain, soft, accent }: ThemeColors): React.CSSProperties {
  const line = `color-mix(in srgb, ${ink} 16%, ${card})`
  return {
    '--event': main,
    '--event-soft': soft,
    '--background': page,
    '--foreground': ink,
    '--card': card,
    '--card-foreground': ink,
    '--popover': card,
    '--popover-foreground': ink,
    '--primary': main,
    '--primary-foreground': onMain,
    '--secondary': soft,
    '--secondary-foreground': ink,
    '--muted': soft,
    '--muted-foreground': muted,
    '--accent': soft,
    '--accent-foreground': ink,
    '--border': line,
    '--input': muted,
    '--ring': main,
    '--pop': main,
    '--pop-soft': soft,
    '--aqua': accent,
    color: ink,
  } as React.CSSProperties
}
