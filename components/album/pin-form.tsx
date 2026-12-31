'use client'

import { useActionState } from 'react'
import { savePin, type PinState } from '@/app/actions/album'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function PinForm({ eventId, pin }: { eventId: string; pin: string }) {
  const [state, action, pending] = useActionState<PinState, FormData>(savePin.bind(null, eventId), null)
  return (
    <form action={action} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Password guests type
        <div className="flex max-w-sm gap-2">
          <Input name="pin" defaultValue={pin} key={pin} minLength={4} maxLength={40} autoComplete="off" className="h-10 font-mono" />
          <Button type="submit" size="sm" variant="outline" disabled={pending} className="h-10">
            {pending ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </label>
      {state && (
        <p className={state.ok ? 'text-sm font-medium' : 'text-sm font-medium text-destructive'} role="status">
          {state.message}
        </p>
      )}
      <p className="text-xs text-muted-foreground">Not case-sensitive. Changing it signs everyone out until they type the new one.</p>
    </form>
  )
}
