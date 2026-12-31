import Link from 'next/link'
import { connection } from 'next/server'
import { AuthShell } from '@/components/auth-shell'
import { ForgotPasswordForm } from '@/components/password-reset-forms'
import { emailConfigured } from '@/lib/email'

export const metadata = { title: 'Forgot password' }

export default async function ForgotPasswordPage() {
  // Email settings are read when the server runs, not when it's built.
  await connection()
  if (!emailConfigured())
    return (
      <AuthShell title="Forgot your password?" subtitle="This Seeya can't send email yet.">
        <p className="leading-relaxed">
          Ask whoever runs this site to set up email (SMTP), or to reset your password for you.
        </p>
        <Link href="/sign-in" className="mt-6 block text-center text-sm font-medium underline underline-offset-4">
          Back to sign in
        </Link>
      </AuthShell>
    )
  return (
    <AuthShell title="Forgot your password?" subtitle="We'll email you a link to choose a new one.">
      <ForgotPasswordForm />
    </AuthShell>
  )
}
