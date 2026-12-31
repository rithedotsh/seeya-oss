'use client'

import { useRef } from 'react'
import { useFormStatus } from 'react-dom'
import { Button } from '@/components/ui/button'

type Props = Omit<React.ComponentProps<typeof Button>, 'action' | 'onClick' | 'type'> & {
  /** A bound server action to run once the host confirms. */
  action?: () => Promise<void>
  /** Or a client-side callback, for deletes that don't go through a form. */
  onConfirm?: () => void
  title: string
  body: string
  confirmLabel: string
  /** Open the dialog from somewhere else, such as a menu item. Leave out children to show no button. */
  dialogRef?: React.RefObject<HTMLDialogElement | null>
}

function ConfirmButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <Button
      type="submit"
      variant="destructive"
      disabled={pending}
      className="bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive dark:hover:bg-destructive/90"
    >
      {pending ? 'Working…' : label}
    </Button>
  )
}

// Wraps a destructive button so nothing is removed until the host confirms in a dialog.
export function ConfirmAction({ action, onConfirm, title, body, confirmLabel, children, dialogRef, ...trigger }: Props) {
  const ownDialog = useRef<HTMLDialogElement>(null)
  const dialog = dialogRef ?? ownDialog
  const close = () => dialog.current?.close()

  return (
    <>
      {children !== undefined && (
        <Button type="button" {...trigger} onClick={() => dialog.current?.showModal()}>
          {children}
        </Button>
      )}
      <dialog
        ref={dialog}
        onClick={(e) => e.target === dialog.current && close()}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-card p-0 text-left text-foreground sticker-sm backdrop:bg-foreground/40"
      >
        <form
          action={async () => {
            if (action) await action()
            else onConfirm?.()
            close()
          }}
          className="flex flex-col gap-4 p-5"
        >
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-lg font-extrabold">{title}</h2>
            <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{body}</p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <ConfirmButton label={confirmLabel} />
          </div>
        </form>
      </dialog>
    </>
  )
}
