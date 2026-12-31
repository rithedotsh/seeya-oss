'use client'

import { useActionState } from 'react'
import { setCustomLink, type LinkState } from '@/app/actions/events'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export function CustomLinkForm({ eventId, slug, origin }: { eventId: string; slug: string; origin: string }) {
  const [state, action, pending] = useActionState<LinkState, FormData>(setCustomLink.bind(null, eventId), null)
  const host = origin.replace(/^https?:\/\//, '')
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="slug" className="text-sm font-medium">
        Invite link
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center rounded-md border border-input bg-background pl-3 text-sm">
          <span className="shrink-0 text-muted-foreground">{host}/i/</span>
          <Input
            id="slug"
            name="slug"
            defaultValue={slug}
            placeholder="sams-30th"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 border-0 pl-0.5 shadow-none focus-visible:ring-0"
          />
        </div>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? 'Saving…' : 'Save link'}
        </Button>
      </div>
      <p className={cn('text-sm', state && !state.ok ? 'text-destructive' : 'text-muted-foreground')}>
        {state?.message ?? 'Make it easy to read, like sams-30th. Changing it stops the old link working.'}
      </p>
    </form>
  )
}
