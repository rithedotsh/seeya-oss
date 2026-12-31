'use client'

import { useActionState } from 'react'
import { Mail } from 'lucide-react'
import { findMyReplies, type SendState } from '@/app/actions/replies'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/** Emails someone the links to their own replies, for a new phone or a lost link. */
export function FindReply() {
  const [state, action, pending] = useActionState<SendState, FormData>(findMyReplies, null)
  if (state?.ok)
    return (
      <p role="status" className="text-sm leading-relaxed font-medium">
        {state.message}
      </p>
    )
  return (
    <form action={action} className="flex flex-col gap-2">
      <Label htmlFor="find-email">The email you used when you replied</Label>
      <div aria-hidden="true" className="hidden">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="flex gap-2">
        <Input
          id="find-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          maxLength={200}
          placeholder="you@example.com"
          className="h-11 min-w-0 flex-1 text-base"
        />
        <button
          type="submit"
          disabled={pending}
          data-track="find_reply"
          className="press flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-bold text-background disabled:opacity-50"
        >
          <Mail className="size-4" aria-hidden="true" />
          {pending ? 'Sending…' : 'Send link'}
        </button>
      </div>
      {state && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        Only left a phone number? Ask the host. They can send you your link from their guest list.
      </p>
    </form>
  )
}
