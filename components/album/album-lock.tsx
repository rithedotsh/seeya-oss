'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function AlbumLock({ token, title }: { token: string; title: string }) {
  const router = useRouter()
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!pin.trim()) return setError('Type the password first.')
    setBusy(true)
    setError('')
    const res = await fetch(`/api/album/${token}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : {}
    if (!res?.ok) {
      setBusy(false)
      return setError(data.error ?? 'No connection. Try again.')
    }
    router.refresh()
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-4 pt-safe-6 pb-safe-10">
      <header className="sprinkles flex flex-col gap-2 rounded-3xl bg-event p-5 text-primary-foreground sticker">
        <span className="flex size-11 items-center justify-center rounded-full bg-card text-foreground sticker-sm">
          <Camera className="size-6" aria-hidden="true" />
        </span>
        <h1 className="font-display text-3xl leading-none font-extrabold text-balance">{title}</h1>
        <p className="text-sm font-bold">Party photos &amp; videos 📸</p>
      </header>
      <form onSubmit={submit} className="flex flex-col gap-4 rounded-3xl bg-card p-5 sticker">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
            <Lock className="size-5" aria-hidden="true" /> What&apos;s the password?
          </h2>
          <p className="text-sm text-muted-foreground">The host shared it with the link. You only need it once on this phone.</p>
        </div>
        <Input
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="Password"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
          aria-label="Album password"
          maxLength={60}
        />
        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? 'Opening…' : 'Open album'}
        </Button>
      </form>
    </main>
  )
}
