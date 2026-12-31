'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { FOUND_HEADER } from '@/lib/channels'
import { foundThrough } from '@/components/insights-beacon'
import { SOURCE_HEADER, sourceOfNext } from '@/lib/new-party'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

function describeAuthError(code: string | undefined, isSignUp: boolean) {
  if (code?.startsWith('USER_ALREADY_EXISTS')) {
    return 'You already have an account with this email. Sign in instead.'
  }
  if (code === 'PASSWORD_TOO_SHORT') return 'Use at least 8 characters for your password.'
  if (code === 'PASSWORD_TOO_LONG') return 'That password is too long. Try a shorter one.'
  if (code === 'VERIFICATION_FAILED' || code === 'MISSING_RESPONSE')
    return 'We could not confirm you are a person. Refresh the page and try again.'
  if (code === 'INVALID_EMAIL') return 'That email address does not look right.'
  return isSignUp
    ? 'We could not create that account. Please try again.'
    : 'That email and password combination did not work.'
}

export function AuthForm({ mode, next }: { mode: 'sign-in' | 'sign-up'; next?: string }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const isSignUp = mode === 'sign-up'

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setPending(true)
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const name = String(form.get('name') ?? '').trim()

    const source = sourceOfNext(next)
    const found = foundThrough()
    let result: Awaited<ReturnType<typeof authClient.signIn.email>>
    try {
      result = isSignUp
        ? await authClient.signUp.email(
            { email, password, name: name || email.split('@')[0] },
            { headers: { ...(source && { [SOURCE_HEADER]: source }), ...(found && { [FOUND_HEADER]: found }) } },
          )
        : await authClient.signIn.email({ email, password })
    } catch {
      setPending(false)
      setError('We could not reach the server. Check your connection and try again.')
      return
    }

    setPending(false)
    if (result.error) {
      setError(describeAuthError(result.error.code, isSignUp))
      return
    }
    router.push(next ?? '/events')
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {isSignUp && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" autoComplete="name" placeholder="Alex Kim" />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          minLength={8}
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          required
        />
        {isSignUp ? (
          <p className="text-xs text-muted-foreground">At least 8 characters.</p>
        ) : (
          <Link href="/forgot-password" className="self-end text-xs text-muted-foreground underline underline-offset-4">
            Forgot your password?
          </Link>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="mt-2">
        {pending ? 'One moment…' : isSignUp ? 'Create account' : 'Sign in'}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {isSignUp ? 'Already hosting with us? ' : 'New here? '}
        <Link
          href={`${isSignUp ? '/sign-in' : '/sign-up'}${next ? `?next=${encodeURIComponent(next)}` : ''}`}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {isSignUp ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </form>
  )
}
