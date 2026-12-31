import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** A same-site path to go to after signing in, or undefined if `raw` isn't one. */
export function safeNext(raw: unknown) {
  return typeof raw === 'string' && /^\/(?![/\\])[\w\-/?=&.]*$/.test(raw) && raw.length < 200 ? raw : undefined
}
