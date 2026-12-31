import { AppHeader } from '@/components/app-header'
import { requireUser } from '@/lib/session'

export default async function EventsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  return (
    <div className="min-h-dvh">
      <AppHeader name={user.name || user.email} />
      {children}
    </div>
  )
}
