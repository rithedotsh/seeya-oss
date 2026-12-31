'use client'

import { useSyncExternalStore, useState } from 'react'
import { Share, X } from 'lucide-react'

const KEY = 'seeya-install-hint-dismissed'

function shouldShow() {
  const ua = navigator.userAgent
  const isIos = /iPhone|iPad|iPod/.test(ua)
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  return isIos && !standalone && localStorage.getItem(KEY) !== '1'
}

const subscribe = () => () => {}

export function InstallHint() {
  const eligible = useSyncExternalStore(subscribe, shouldShow, () => false)
  const [dismissed, setDismissed] = useState(false)
  if (!eligible || dismissed) return null

  return (
    <aside className="flex items-start gap-3 rounded-2xl bg-card p-4 text-sm leading-relaxed sticker">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-pop text-primary-foreground">
        <Share className="size-4" aria-hidden="true" />
      </span>
      <p className="flex-1">
        <span className="font-semibold">Use Seeya like an app.</span> Tap{' '}
        <span className="font-medium">Share</span>, then{' '}
        <span className="font-medium">Add to Home Screen</span>.
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          localStorage.setItem(KEY, '1')
          setDismissed(true)
        }}
        className="-m-2 flex size-10 items-center justify-center text-muted-foreground"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </aside>
  )
}
