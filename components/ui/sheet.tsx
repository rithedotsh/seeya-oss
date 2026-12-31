'use client'

import { useId } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// A native <dialog> with a trigger button. Used for things a host opens now and then (share,
// add a guest) so they don't sit on the page all the time.
export function Sheet({
  trigger,
  title,
  description,
  children,
  className,
}: {
  /** Renders the button; call open() from its onClick. */
  trigger: (open: () => void) => React.ReactNode
  title: string
  description?: string
  /** The body; gets close() so a form can shut the sheet when it's done. */
  children: (close: () => void) => React.ReactNode
  className?: string
}) {
  // Found by id rather than a ref so open() and close() can be handed to render props.
  const id = useId()
  const el = () => document.getElementById(id) as HTMLDialogElement | null
  const close = () => el()?.close()
  return (
    <>
      {trigger(() => el()?.showModal())}
      <dialog
        id={id}
        onClick={(e) => e.target === e.currentTarget && close()}
        className={cn(
          'm-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl bg-card p-0 text-left text-foreground sticker-sm backdrop:bg-foreground/40',
          className,
        )}
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-display text-xl font-extrabold">{title}</h2>
              {description && <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>}
            </div>
            <Button type="button" variant="ghost" size="icon-lg" aria-label="Close" onClick={close} className="-mt-1 -mr-2">
              <X aria-hidden="true" />
            </Button>
          </div>
          {children(close)}
        </div>
      </dialog>
    </>
  )
}
