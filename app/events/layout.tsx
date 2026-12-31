import { AppHeader } from '@/components/app-header'
import { isAdmin } from '@/lib/notify'
import { requireUser } from '@/lib/session'

export default async function EventsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  return (
    <div className="min-h-dvh">
      <AppHeader name={user.name || user.email} admin={await isAdmin(user.id)} />
      {children}
    </div>
  )
}
