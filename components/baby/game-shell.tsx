import { Baby } from 'lucide-react'

// Shared frame for the two guest pages (upload and play).
export function GameShell({
  title,
  subtitle,
  accent,
  children,
}: {
  title: string
  subtitle: string
  accent: string
  children: React.ReactNode
}) {
  return (
    <main
      style={{ '--event': accent } as React.CSSProperties}
      className="mx-auto flex min-h-dvh max-w-xl flex-col gap-5 px-4 pt-safe-6 pb-safe-10"
    >
      <header className="sprinkles flex flex-col gap-2 rounded-3xl bg-event p-5 text-primary-foreground sticker">
        <span className="flex size-11 items-center justify-center rounded-full bg-card text-foreground sticker-sm">
          <Baby className="size-6" aria-hidden="true" />
        </span>
        <h1 className="font-display text-3xl leading-none font-extrabold text-balance">Guess who&apos;s the baby? 👶</h1>
        <p className="text-sm font-bold">{title}</p>
        <p className="text-sm leading-relaxed whitespace-pre-line">{subtitle}</p>
      </header>
      <section className="rounded-3xl bg-card p-5 sticker">{children}</section>
    </main>
  )
}
