'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Baby, Camera, PenLine, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

function useTabs(id: string) {
  const pathname = usePathname()
  const base = `/events/${id}`
  return [
    { href: base, label: 'Replies', icon: Users },
    { href: `${base}/game`, label: 'Game', icon: Baby },
    { href: `${base}/album`, label: 'Album', icon: Camera },
    { href: `${base}/edit`, label: 'Invite', icon: PenLine },
  ].map((t) => ({ ...t, active: pathname === t.href }))
}

export function EventTabs({ id }: { id: string }) {
  const tabs = useTabs(id)
  return (
    <>
      <nav aria-label="Event sections" className="hidden sm:block">
        <ul className="inline-flex gap-2">
          {tabs.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={t.active ? 'page' : undefined}
                className={cn(
                  'press flex h-10 items-center gap-2 rounded-full border-2 border-foreground px-4 text-sm font-bold',
                  t.active
                    ? 'bg-event text-primary-foreground shadow-[3px_3px_0_0_var(--foreground)]'
                    : 'bg-card hover:bg-secondary',
                )}
              >
                <t.icon className="size-4" aria-hidden="true" />
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav
        aria-label="Event sections"
        className="fixed inset-x-3 bottom-3 z-40 rounded-3xl bg-card pb-safe-0 sticker sm:hidden"
      >
        <ul className="grid grid-cols-4 p-1">
          {tabs.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={t.active ? 'page' : undefined}
                className={cn(
                  'flex h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-bold tracking-tight transition-colors',
                  t.active ? 'bg-event text-primary-foreground' : 'text-muted-foreground',
                )}
              >
                <t.icon className="size-6" strokeWidth={t.active ? 2.5 : 2} aria-hidden="true" />
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
