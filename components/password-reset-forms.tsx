'use client'

import Link from 'next/link'
import { useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const linkClass = 'font-medium text-foreground underline underline-offset-4'

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setPending(true)
    const email = String(new FormData(e.currentTarget).get('email') ?? '').trim()
    try {
      const result = await authClient.requestPasswordReset({ email, redirectTo: '/reset-password' })
      if (result.error && result.error.status !== 404) {
        setError(result.error.status === 429 ? 'Too many tries. Wait a minute and try again.' : 'Something went wrong. Please try again.')
        return
      }
      // Same message whether or not there's an account, so nobody can use this to check emails.
      setSentTo(email)
    } catch {
      setError('We could not reach the server. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  if (sentTo)
    return (
      <div role="status" className="flex flex-col gap-4">
        <p className="leading-relaxed">
          If <strong>{sentTo}</strong> has a Seeya account, a link to choose a new password is on its way. It works
          for one hour.
        </p>
        <p className="text-sm text-muted-foreground">Nothing after a few minutes? Check your spam folder.</p>
        <Link href="/sign-in" className={`text-center text-sm ${linkClass}`}>
          Back to sign in
        </Link>
      </div>
    )

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="mt-2">
        {pending ? 'One moment…' : 'Email me a link'}
      </Button>
      <Link href="/sign-in" className={`text-center text-sm ${linkClass}`}>
        Back to sign in
      </Link>
    </form>
  )
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const form = new FormData(e.currentTarget)
    const newPassword = String(form.get('password') ?? '')
    if (newPassword !== String(form.get('confirm') ?? '')) {
      setError('The two passwords are different.')
      return
    }
    setPending(true)
    try {
      const result = await authClient.resetPassword({ newPassword, token })
      if (result.error) {
        const code = result.error.code
        setError(
          code === 'PASSWORD_TOO_SHORT'
            ? 'Use at least 8 characters for your password.'
            : code === 'INVALID_TOKEN'
              ? 'This link has expired or was already used. Ask for a new one.'
              : 'Something went wrong. Please try again.',
        )
        return
      }
      setDone(true)
    } catch {
      setError('We could not reach the server. Check your connection and try again.')
    } finally {
      setPending(false)
    }
  }

  if (done)
    return (
      <div role="status" className="flex flex-col gap-4">
        <p className="leading-relaxed">Your password is changed. For safety, you’ve been signed out everywhere else.</p>
        <Button size="lg" render={<Link href="/sign-in" />}>
          Sign in
        </Button>
      </div>
    )

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">New password</Label>
        <Input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required />
        <p className="text-xs text-muted-foreground">At least 8 characters.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm">Type it again</Label>
        <Input id="confirm" name="confirm" type="password" minLength={8} autoComplete="new-password" required />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="mt-2">
        {pending ? 'One moment…' : 'Save new password'}
      </Button>
    </form>
  )
}
