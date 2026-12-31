'use client'

import { useActionState, useState } from 'react'
import { Gift, Trash2 } from 'lucide-react'
import { addGift, deleteGift, saveGiftSettings, type GiftState } from '@/app/actions/gifts'
import { ConfirmAction } from '@/components/confirm-action'
import { SubmitButton } from '@/components/submit-button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn, isClaimList } from '@/lib/utils'

const MODES = [
  { value: 'none', label: 'Say nothing', hint: 'No gift section on the invite.' },
  { value: 'nogifts', label: 'No gifts, please', hint: 'A kind note so nobody feels awkward.' },
  { value: 'fund', label: 'Gift fund', hint: 'One link for a group gift or contribution.' },
  { value: 'wishlist', label: 'Wishlist', hint: 'Guests claim items so nothing doubles up.' },
  { value: 'bring', label: 'Bring a dish', hint: 'A potluck list. Guests claim what they’ll bring.' },
] as const

type GiftItem = { id: string; title: string; url: string | null; claimedBy: string | null }

export function GiftManager({
  eventId,
  mode: initialMode,
  note,
  fundUrl,
  items,
}: {
  eventId: string
  mode: string
  note: string
  fundUrl: string
  items: GiftItem[]
}) {
  const [mode, setMode] = useState(initialMode)
  const bring = mode === 'bring'
  const [state, action] = useActionState<GiftState, FormData>(
    saveGiftSettings.bind(null, eventId),
    null,
  )

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-card p-5 sticker">
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold">
          <Gift className="size-5 text-event" aria-hidden="true" />
          Gifts and dishes
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          The question every guest wants to ask and nobody does.
        </p>
      </div>

      <form action={action} className="flex flex-col gap-4">
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">Gift preference</legend>
          {MODES.map((m) => (
            <label
              key={m.value}
              className={cn(
                'press flex cursor-pointer flex-col gap-0.5 rounded-xl border-2 border-foreground p-3',
                mode === m.value ? 'bg-event-soft shadow-[3px_3px_0_0_var(--foreground)]' : 'bg-background',
              )}
            >
              <input
                type="radio"
                name="giftMode"
                value={m.value}
                checked={mode === m.value}
                onChange={() => setMode(m.value)}
                className="sr-only"
              />
              <span className="text-sm font-bold">{m.label}</span>
              <span className="text-xs leading-snug text-muted-foreground">{m.hint}</span>
            </label>
          ))}
        </fieldset>

        {mode !== 'none' && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="gift-note">Note to guests</Label>
            <Textarea
              id="gift-note"
              name="giftNote"
              rows={2}
              maxLength={400}
              defaultValue={note}
              placeholder={
                mode === 'nogifts'
                  ? 'Your company is the present. Truly, please come empty-handed.'
                  : bring
                    ? 'Pick one so we don’t end up with six pasta salads.'
                    : 'If you’d like to bring something, here are a few ideas.'
              }
              className="text-base"
            />
          </div>
        )}

        {mode === 'fund' && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="fund-url">Fund link</Label>
            <Input
              id="fund-url"
              name="fundUrl"
              type="url"
              inputMode="url"
              defaultValue={fundUrl}
              placeholder="https://paypal.me/yourname"
              className="h-12 text-base"
            />
          </div>
        )}

        <div className="flex items-center gap-3">
          <SubmitButton className="rounded-full">Save</SubmitButton>
          {state && (
            <p
              role={state.ok ? 'status' : 'alert'}
              className={cn('text-sm font-medium', state.ok ? 'text-muted-foreground' : 'text-destructive')}
            >
              {state.message}
            </p>
          )}
        </div>
      </form>

      {isClaimList(mode) && isClaimList(initialMode) && (
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <h3 className="font-semibold">{bring ? 'What to bring' : 'Wishlist'}</h3>
          {items.length > 0 && (
            <ul className="flex flex-col divide-y divide-border rounded-xl border-2 border-foreground">
              {items.map((g) => (
                <li key={g.id} className="flex items-center gap-3 px-3 py-2">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{g.title}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {g.claimedBy ? `Claimed by ${g.claimedBy}` : 'Up for grabs'}
                    </span>
                  </div>
                  <ConfirmAction
                    action={deleteGift.bind(null, eventId, g.id)}
                    title={`Remove “${g.title}” from the ${bring ? 'list' : 'wishlist'}?`}
                    body={g.claimedBy ? `${g.claimedBy} already claimed this. Removing it drops their claim too.` : "This can't be undone."}
                    confirmLabel={bring ? 'Remove' : 'Remove gift'}
                    variant="ghost"
                    size="icon-lg"
                    className="size-10 text-muted-foreground"
                    aria-label={`Remove ${g.title}`}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </ConfirmAction>
                </li>
              ))}
            </ul>
          )}
          <form action={addGift.bind(null, eventId)} className="flex flex-col gap-2 sm:flex-row">
            <Label htmlFor="gift-title" className="sr-only">
              {bring ? 'Dish' : 'Gift'}
            </Label>
            <Input id="gift-title" name="title" required maxLength={120} placeholder={bring ? 'Green salad' : 'LEGO Botanicals set'} className="h-11 text-base" />
            <Label htmlFor="gift-url" className="sr-only">
              Link (optional)
            </Label>
            <Input id="gift-url" name="url" type="url" maxLength={500} placeholder="Link (optional)" className="h-11 text-base" />
            <SubmitButton pendingLabel="Adding…" className="h-11 rounded-full">
              Add
            </SubmitButton>
          </form>
        </div>
      )}
      {isClaimList(mode) && !isClaimList(initialMode) && (
        <p className="text-sm text-muted-foreground">Save to start adding items.</p>
      )}
    </section>
  )
}
