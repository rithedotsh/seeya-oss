'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

// Tells /api/t about page views and clicks on anything marked data-track="name".
// No cookies and no IDs. Only rendered when SEEYA_INSIGHTS=1, and silent for anyone
// whose browser sends Global Privacy Control or Do Not Track.
function send(body: Record<string, string | null>) {
  const data = JSON.stringify(body)
  try {
    if (navigator.sendBeacon?.('/api/t', new Blob([data], { type: 'application/json' }))) return
  } catch {}
  fetch('/api/t', { method: 'POST', body: data, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {})
}

function optedOut() {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1'
}

export function InsightsBeacon() {
  const pathname = usePathname()
  const first = useRef(true)
  const last = useRef<string | null>(null)

  useEffect(() => {
    if (optedOut() || last.current === pathname) return
    last.current = pathname
    send({ n: 'page_view', p: pathname, r: first.current ? document.referrer || null : null })
    first.current = false
  }, [pathname])

  useEffect(() => {
    if (optedOut()) return
    function onClick(e: MouseEvent) {
      const el = (e.target as Element | null)?.closest?.('[data-track],a[href]')
      if (!el) return
      const name = el.getAttribute('data-track')
      if (name) return send({ n: 'click', p: location.pathname, t: name })
      const href = (el as HTMLAnchorElement).href
      if (!href?.startsWith('http')) return
      const url = new URL(href)
      if (url.host !== location.host) send({ n: 'click', p: location.pathname, t: `out:${url.hostname.replace(/^www\./, '')}` })
    }
    document.addEventListener('click', onClick, { capture: true, passive: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }, [])

  return null
}
