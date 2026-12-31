import Link from 'next/link'
import { AdminTools } from '@/components/admin-test-emails'
import { cn } from '@/lib/utils'

// Tabs across the admin pages, with the occasional tools tucked in a menu on the right.
export function AdminNav({ current }: { current: 'overview' | 'reports' }) {
  const tabs = [
    { key: 'overview', href: '/admin', label: 'Overview' },
    { key: 'reports', href: '/admin/reports', label: 'Reports and blocks' },
  ] as const
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Admin sections">
        <ul className="inline-flex gap-2">
          {tabs.map((t) => (
            <li key={t.key}>
              <Link
                href={t.href}
                aria-current={current === t.key ? 'page' : undefined}
                className={cn(
                  'press flex h-9 items-center rounded-full border-2 border-foreground px-4 text-sm font-bold',
                  current === t.key ? 'bg-foreground text-background' : 'bg-card hover:bg-secondary',
                )}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <AdminTools />
    </div>
  )
}
