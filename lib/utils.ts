import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** A same-site path to go to after signing in, or undefined if `raw` isn't one. */
export function safeNext(raw: unknown) {
  // Encoded text is only allowed after the "?", where it can't change which site or page opens.
  // The length leaves room for a new party's name and words (lib/new-party.ts).
  return typeof raw === 'string' && raw.length < 7000 && /^\/(?![/\\])[\w\-/.]*(\?[\w\-/?=&.%+*]*)?$/.test(raw) ? raw : undefined
}

/** Gift modes where guests claim items from a list: gifts, or dishes and supplies to bring. */
export function isClaimList(mode: string) {
  return mode === 'wishlist' || mode === 'bring'
}
