import Link from 'next/link'
import { Logo } from '@/components/logo'
import { SignOutButton } from '@/components/sign-out-button'

export function AppHeader({ name }: { name: string }) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-foreground bg-background/90 pt-safe-0 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/events" aria-label="All events">
          <Logo className="text-lg" />
        </Link>
        <div className="flex items-center gap-3 text-sm font-semibold">
          <span className="hidden sm:inline">Hi, {name.split(' ')[0]}</span>
          <SignOutButton />
        </div>
      </div>
    </header>
  )
}
