'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { View } from '@/lib/games/engine'

export type Snapshot = {
  version: number
  room: { code: string; title: string | null }
  joined: boolean
  kicked: boolean
  view: View
}

/**
 * Keeps a screen in step with its room by polling. The server answers { same: true } when
 * nothing moved, so an idle poll costs almost nothing. Faster while drawing, slower when the
 * tab is hidden. Swapping this for a push channel later only touches this file.
 */
export function useRoom(code: string, { tv = false, initial }: { tv?: boolean; initial?: Snapshot | null } = {}) {
  const [snap, setSnap] = useState<Snapshot | null>(initial ?? null)
  const [error, setError] = useState('')
  const [gone, setGone] = useState(false)
  const version = useRef<number>(initial?.version ?? -1)
  const offset = useRef(initial ? initial.view.now - Date.now() : 0)
  const busy = useRef(false)
  const wake = useRef<() => void>(() => {})

  const drawing = useRef(false)

  const accept = useCallback((data: Snapshot) => {
    version.current = data.version
    drawing.current = data.view.kind === 'doodle' && data.view.phase === 'play'
    offset.current = data.view.now - Date.now()
    setSnap(data)
  }, [])

  useEffect(() => {
    let stop = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let failures = 0
    const started = Date.now()

    async function poll() {
      if (stop) return
      if (!busy.current) {
        try {
          const res = await fetch(`/api/play/${code}?v=${version.current}${tv ? '&tv=1' : ''}`, { cache: 'no-store' })
          if (res.status === 404) {
            setGone(true)
            return
          }
          const data = await res.json()
          if (!res.ok) throw new Error(data.error || 'Lost connection')
          if (!data.same) accept(data)
          failures = 0
          setError('')
        } catch {
          failures++
          if (failures > 2) setError('Reconnecting…')
        }
      }
      // Stop after six hours so a forgotten tab doesn't poll forever.
      if (Date.now() - started > 6 * 3600_000) return
      const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
      const wait = hidden ? 5000 : failures ? Math.min(8000, 1000 * 2 ** failures) : drawing.current ? 800 : tv ? 1000 : 1500
      timer = setTimeout(poll, wait)
    }
    wake.current = () => {
      clearTimeout(timer)
      poll()
    }
    poll()
    const onVis = () => document.visibilityState === 'visible' && wake.current()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      stop = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [code, tv, accept])

  /** Sends a move or command, then shows the room as the server has it. Returns an error or ''. */
  const send = useCallback(
    async (body: Record<string, unknown>) => {
      busy.current = true
      try {
        const res = await fetch(`/api/play/${code}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...body, tv }),
        })
        const data = await res.json().catch(() => ({ error: 'Something went wrong. Try again.' }))
        if (!res.ok) return String(data.error || 'Something went wrong. Try again.')
        accept(data)
        return ''
      } catch {
        return 'No connection. Try again.'
      } finally {
        busy.current = false
      }
    },
    [code, tv, accept],
  )

  /** Server time now, corrected for this device's clock. */
  const now = useCallback(() => Date.now() + offset.current, [])

  return { snap, error, gone, send, now }
}
