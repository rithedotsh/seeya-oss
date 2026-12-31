import Link from 'next/link'
import { AuthShell } from '@/components/auth-shell'
import { ResetPasswordForm } from '@/components/password-reset-forms'

export const metadata = { title: 'Choose a new password', robots: { index: false } }

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>
}) {
  const { token, error } = await searchParams
  if (!token || error)
    return (
      <AuthShell title="This link has expired" subtitle="Reset links work once, for one hour.">
        <Link href="/forgot-password" className="block text-center font-medium underline underline-offset-4">
          Send me a new link
        </Link>
      </AuthShell>
    )
  return (
    <AuthShell title="Choose a new password" subtitle="Then sign in with it.">
      <ResetPasswordForm token={token} />
    </AuthShell>
  )
}
