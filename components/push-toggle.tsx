'use client'

import { useEffect, useState } from 'react'
import { Bell, BellOff } from 'lucide-react'
import { removePushSubscription, savePushSubscription } from '@/app/actions/push'

type Status = 'loading' | 'unsupported' | 'ios-install' | 'denied' | 'off' | 'on' | 'working'

function toUint8(base64: string) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

function detect(): Promise<Status> {
  if (typeof window === 'undefined') return Promise.resolve('loading')
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  if (!supported) {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
    const standalone = window.matchMedia('(display-mode: standalone)').matches
    return Promise.resolve(ios && !standalone ? 'ios-install' : 'unsupported')
  }
  if (Notification.permission === 'denied') return Promise.resolve('denied')
  return navigator.serviceWorker
    .getRegistration('/')
    .then((reg) => reg?.pushManager.getSubscription())
    .then((sub) => (sub ? 'on' : 'off'))
}

export function PushToggle({ publicKey }: { publicKey: string | null }) {
  const [status, setStatus] = useState<Status>('loading')

  useEffect(() => {
    let alive = true
    detect().then((s) => alive && setStatus(s))
    return () => {
      alive = false
    }
  }, [])

  if (!publicKey || status === 'loading' || status === 'unsupported') return null

  const enable = async () => {
    setStatus('working')
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setStatus(permission === 'denied' ? 'denied' : 'off')
        return
      }
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
      await navigator.serviceWorker.ready
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toUint8(publicKey) }))
      const res = await savePushSubscription(sub.toJSON())
      setStatus(res.ok ? 'on' : 'off')
    } catch {
      setStatus('off')
    }
  }

  const disable = async () => {
    setStatus('working')
    const reg = await navigator.serviceWorker.getRegistration('/')
    const sub = await reg?.pushManager.getSubscription()
    if (sub) {
      await removePushSubscription(sub.endpoint)
      await sub.unsubscribe()
    }
    setStatus('off')
  }

  if (status === 'ios-install') {
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-sm leading-relaxed sticker-sm">
        <Bell className="size-4 shrink-0" aria-hidden="true" />
        To get reply alerts on iPhone, add seeya to your Home Screen first (Share, then Add to Home Screen).
      </p>
    )
  }

  if (status === 'denied') {
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-sm leading-relaxed sticker-sm">
        <BellOff className="size-4 shrink-0" aria-hidden="true" />
        Notifications are blocked for seeya. Turn them on in your browser settings to get reply alerts.
      </p>
    )
  }

  const on = status === 'on'
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary px-4 py-3 sticker-sm">
      <div className="flex items-center gap-2">
        <Bell className="size-4 shrink-0" aria-hidden="true" />
        <p className="text-sm leading-relaxed">
          {on ? 'Reply alerts are on for this device.' : 'Get a ping on this device when someone replies.'}
        </p>
      </div>
      <button
        type="button"
        onClick={on ? disable : enable}
        disabled={status === 'working'}
        aria-pressed={on}
        className="press h-9 rounded-full bg-foreground px-4 text-sm font-bold text-background disabled:opacity-60"
      >
        {status === 'working' ? 'One sec…' : on ? 'Turn off' : 'Turn on'}
      </button>
    </div>
  )
}
