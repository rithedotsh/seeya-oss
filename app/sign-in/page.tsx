import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { AuthShell } from '@/components/auth-shell'
import { getSession } from '@/lib/session'

export const metadata = { title: 'Sign in' }

export default async function SignInPage() {
  const session = await getSession()
  if (session?.user) redirect('/events')
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see who is coming.">
      <AuthForm mode="sign-in" />
    </AuthShell>
  )
}
