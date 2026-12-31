import { cn } from '@/lib/utils'

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex -rotate-3 items-center rounded-full border-2 border-foreground bg-pop px-3 py-1 font-display text-xl leading-none font-extrabold tracking-tight text-foreground shadow-[2px_2px_0_0_var(--foreground)]',
        className,
      )}
    >
      seeya!
    </span>
  )
}
