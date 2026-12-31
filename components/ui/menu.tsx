'use client'

import { Menu as MenuPrimitive } from '@base-ui/react/menu'
import { useState } from 'react'
import { Check, Copy, MoreHorizontal } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// A small "more" menu: keeps rarely used actions one tap away instead of on screen.

export function Menu({
  label,
  children,
  trigger,
  className,
  align = 'end',
}: {
  /** Accessible name, and the visible text when `trigger` is 'text'. */
  label: string
  children: React.ReactNode
  /** 'icon' shows a ⋯ button; 'text' shows the label with a ⋯ after it. */
  trigger?: 'icon' | 'text'
  className?: string
  align?: 'start' | 'end'
}) {
  return (
    <MenuPrimitive.Root modal={false}>
      <MenuPrimitive.Trigger
        aria-label={trigger === 'text' ? undefined : label}
        className={cn(
          trigger === 'text'
            ? buttonVariants({ variant: 'outline', size: 'sm' })
            : buttonVariants({ variant: 'ghost', size: 'icon-lg' }),
          className,
        )}
      >
        {trigger === 'text' && label}
        <MoreHorizontal aria-hidden="true" />
      </MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner sideOffset={6} align={align} className="z-50 outline-none">
          <MenuPrimitive.Popup className="flex min-w-48 origin-[var(--transform-origin)] flex-col rounded-2xl bg-card p-1.5 text-sm text-foreground outline-none sticker-sm transition-[transform,opacity] data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
            {children}
          </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  )
}

const itemClass =
  'flex h-10 cursor-default items-center gap-2.5 rounded-xl px-3 font-semibold outline-none select-none data-[highlighted]:bg-secondary [&_svg]:size-4 [&_svg]:shrink-0'

export function MenuItem({
  children,
  onClick,
  destructive,
  closeOnClick,
}: {
  children: React.ReactNode
  onClick?: () => void
  destructive?: boolean
  closeOnClick?: boolean
}) {
  return (
    <MenuPrimitive.Item
      onClick={onClick}
      closeOnClick={closeOnClick}
      className={cn(itemClass, destructive && 'text-destructive')}
    >
      {children}
    </MenuPrimitive.Item>
  )
}

export function MenuLink({
  href,
  children,
  newTab,
  download,
}: {
  href: string
  children: React.ReactNode
  newTab?: boolean
  download?: boolean | string
}) {
  return (
    <MenuPrimitive.LinkItem
      href={href}
      className={itemClass}
      {...(newTab ? { target: '_blank', rel: 'noreferrer' } : {})}
      {...(download ? { download: download === true ? '' : download } : {})}
    >
      {children}
    </MenuPrimitive.LinkItem>
  )
}

export function MenuSeparator() {
  return <MenuPrimitive.Separator className="mx-2 my-1 h-px bg-foreground/10" />
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-3 pt-1.5 pb-1 text-xs font-semibold text-muted-foreground">{children}</div>
}

/** A menu item that copies text and says so in the item until the menu closes. */
export function CopyMenuItem({ text, children }: { text: string; children: React.ReactNode }) {
  const [copied, setCopied] = useState(false)
  return (
    <MenuItem
      closeOnClick={false}
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      }}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied' : children}</span>
    </MenuItem>
  )
}
