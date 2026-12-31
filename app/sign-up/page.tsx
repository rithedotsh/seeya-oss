import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { AuthShell } from '@/components/auth-shell'
import { getSession } from '@/lib/session'
import { safeNext } from '@/lib/utils'

export const metadata = { title: 'Create an account', alternates: { canonical: '/sign-up' } }

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next)
  const session = await getSession()
  if (session?.user) redirect(next ?? '/events')
  return (
    <AuthShell
      title="Host a party"
      subtitle="Guests never need an account. This one is just for you, the host."
    >
      <AuthForm mode="sign-up" next={next} />
    </AuthShell>
  )
}
