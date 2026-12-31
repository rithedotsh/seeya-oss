import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { AuthShell } from '@/components/auth-shell'
import { getSession } from '@/lib/session'

export const metadata = { title: 'Create an account' }

export default async function SignUpPage() {
  const session = await getSession()
  if (session?.user) redirect('/events')
  return (
    <AuthShell
      title="Host a party"
      subtitle="Guests never need an account. This one is just for you, the host."
    >
      <AuthForm mode="sign-up" />
    </AuthShell>
  )
}
