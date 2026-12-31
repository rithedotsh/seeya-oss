'use client'

import { UserPlus } from 'lucide-react'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet } from '@/components/ui/sheet'

export function AddGuestDialog({ action }: { action: (formData: FormData) => Promise<void> }) {
  return (
    <Sheet
      title="Add a guest"
      description="Someone said yes on a call or text? Add them here and they count as coming."
      trigger={(open) => (
        <Button type="button" variant="outline" size="sm" onClick={open}>
          <UserPlus aria-hidden="true" />
          Add a guest
        </Button>
      )}
    >
      {(close) => (
        <form
          action={async (fd) => {
            await action(fd)
            close()
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="add-name">Name</Label>
            <Input id="add-name" name="name" placeholder="Taylor" required maxLength={80} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="add-adults">Adults</Label>
              <Input id="add-adults" name="adults" type="number" inputMode="numeric" min={0} max={20} defaultValue={2} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="add-kids">Kids</Label>
              <Input id="add-kids" name="kids" type="number" inputMode="numeric" min={0} max={20} defaultValue={0} />
            </div>
          </div>
          <SubmitButton pendingLabel="Adding…">Add as coming</SubmitButton>
        </form>
      )}
    </Sheet>
  )
}
