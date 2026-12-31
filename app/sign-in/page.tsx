import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { AuthShell } from '@/components/auth-shell'
import { getSession } from '@/lib/session'
import { safeNext } from '@/lib/utils'

export const metadata = { title: 'Sign in', alternates: { canonical: '/sign-in' } }

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  const session = await getSession()
  if (session?.user) redirect(next ?? '/events')
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see who is coming.">
      <AuthForm mode="sign-in" next={next} />
    </AuthShell>
  )
}
