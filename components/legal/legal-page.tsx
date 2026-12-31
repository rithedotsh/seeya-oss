import Link from 'next/link'
import { Logo } from '@/components/logo'

// Contact shown on the privacy and terms pages.
// Self-hosting? Set CONTACT_EMAIL to your own address.
export const CONTACT_EMAIL =
  process.env.CONTACT_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'flowstateworks@gmail.com'

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-5 py-10">
      <Link href="/" aria-label="Seeya home">
        <Logo />
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-4xl font-extrabold">{title}</h1>
        <p className="text-sm text-muted-foreground">Last updated {updated}</p>
      </div>
      <div className="flex flex-col gap-5 leading-relaxed [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </main>
  )
}
