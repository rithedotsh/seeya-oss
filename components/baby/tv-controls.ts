'use client'

import { useEffect, useRef } from 'react'

type FsDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void }
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void }

/**
 * Toggles full screen. Returns false when the browser has no full screen for pages,
 * which is the case on iPhone Safari (it only allows it for videos).
 */
export function toggleFullscreen(): boolean {
  const doc = document as FsDoc
  const el = document.documentElement as FsEl
  if (doc.fullscreenElement || doc.webkitFullscreenElement) {
    if (doc.exitFullscreen) doc.exitFullscreen().catch(() => {})
    else doc.webkitExitFullscreen?.()
    return true
  }
  if (el.requestFullscreen) {
    el.requestFullscreen().catch(() => {})
    return true
  }
  if (el.webkitRequestFullscreen) {
    el.webkitRequestFullscreen()
    return true
  }
  return false
}

/** Calls onSwipe(+1) for a left swipe (next) and onSwipe(-1) for a right swipe (back). */
export function useSwipe(onSwipe: (dir: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const cb = useRef(onSwipe)
  cb.current = onSwipe
  useEffect(() => {
    function down(e: TouchEvent) {
      const t = e.touches[0]
      start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
    }
    function up(e: TouchEvent) {
      const s = start.current
      start.current = null
      const t = e.changedTouches[0]
      if (!s || !t) return
      const dx = t.clientX - s.x
      const dy = t.clientY - s.y
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) cb.current(dx < 0 ? 1 : -1)
    }
    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchend', up, { passive: true })
    return () => {
      window.removeEventListener('touchstart', down)
      window.removeEventListener('touchend', up)
    }
  }, [])
}

export const NO_FULLSCREEN_NOTE =
  "This phone's browser can't go full screen. Turn the phone sideways, or cast/AirPlay from a laptop for the TV."
