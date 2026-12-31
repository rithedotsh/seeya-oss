'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowRight, Loader2 } from 'lucide-react'

export function JoinCode({ initial }: { initial: string }) {
  const router = useRouter()
  const clean = (t: string) => t.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4)
  const [code, setCode] = useState(clean(initial))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="flex flex-col gap-3 rounded-3xl bg-card p-5 sticker"
      onSubmit={async (e) => {
        e.preventDefault()
        if (code.length !== 4) return setErr('The code has four letters.')
        setBusy(true)
        const res = await fetch(`/api/play/${code}?v=-1`, { cache: 'no-store' }).catch(() => null)
        if (!res?.ok) {
          setBusy(false)
          return setErr(res?.status === 404 ? 'No game with that code. Check the TV.' : 'No connection. Try again.')
        }
        router.push(`/play/${code}`)
      }}
    >
      <label htmlFor="code" className="sr-only">
        Room code
      </label>
      <input
        id="code"
        value={code}
        onChange={(e) => {
          setErr('')
          setCode(clean(e.target.value))
        }}
        autoFocus
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        inputMode="text"
        placeholder="ABCD"
        className="h-20 rounded-2xl border-2 border-foreground bg-background text-center font-mono text-5xl font-extrabold tracking-[0.4em] uppercase outline-none placeholder:opacity-25 focus-visible:ring-3 focus-visible:ring-ring/60"
      />
      {err && (
        <p role="alert" className="text-center text-sm font-bold text-destructive">
          {err}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="press flex h-14 items-center justify-center gap-2 rounded-full border-2 border-foreground bg-primary text-lg font-extrabold text-primary-foreground shadow-[3px_3px_0_0_var(--pop)] disabled:opacity-50"
      >
        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : null} Let&apos;s play <ArrowRight className="size-5" aria-hidden="true" />
      </button>
    </form>
  )
}
