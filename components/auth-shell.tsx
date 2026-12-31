import Link from 'next/link'
import { Logo } from '@/components/logo'

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <main className="sprinkles flex min-h-dvh flex-col items-center justify-center gap-8 px-4 pt-safe-12 pb-safe-12">
      <Link href="/" aria-label="Seeya home">
        <Logo className="text-2xl" />
      </Link>
      <div className="w-full max-w-sm rounded-3xl bg-card p-6 sticker animate-pop-in sm:p-8">
        <h1 className="font-display text-3xl font-extrabold text-balance">{title}</h1>
        <p className="mt-1 mb-6 leading-relaxed text-muted-foreground">{subtitle}</p>
        {children}
      </div>
    </main>
  )
}
