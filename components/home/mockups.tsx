import { BellRing, Camera, Check, ImagePlus, Play } from 'lucide-react'
import { cn } from '@/lib/utils'

// Everything in these mockups is made-up demo content. No real party, guest or photo.

export function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

/** A phone showing a guest's invite with the reply buttons. */
export function InvitePhone({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative w-full max-w-[290px] rounded-[2.6rem] border-2 border-foreground bg-foreground p-2.5 shadow-[6px_6px_0_0_var(--pop)]',
        className,
      )}
    >
      <div className="absolute top-3.5 left-1/2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-foreground" />
      <div className="overflow-hidden rounded-[2.1rem] bg-[#2a1458] text-white">
        <div className="relative px-5 pt-12 pb-6">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, #ffd166 0 2px, transparent 2.5px), radial-gradient(circle at 70% 35%, #ff6b2c 0 2px, transparent 2.5px), radial-gradient(circle at 40% 70%, #3dccc7 0 1.5px, transparent 2px)',
              backgroundSize: '70px 70px',
            }}
          />
          <p className="relative inline-block rounded-full border border-white/30 px-3 py-1 text-[11px] font-semibold">
            You&apos;re invited to
          </p>
          <p className="relative mt-3 font-display text-[2.1rem] leading-[0.95] font-extrabold text-[#ffd166]">
            Maya turns&nbsp;7!
          </p>
          <p className="relative mt-2 text-sm text-white/80">Sat, June 12 · 2:00 PM</p>
          <p className="relative text-sm text-white/80">Pinecrest Park, shelter B</p>
        </div>
        <div className="space-y-3 rounded-t-3xl bg-background px-4 pt-4 pb-5 text-foreground">
          <p className="text-sm font-bold">Can you make it?</p>
          <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
            <span className="rounded-xl border-2 border-foreground bg-aqua py-2">Going</span>
            <span className="rounded-xl border-2 border-foreground/30 bg-card py-2">Maybe</span>
            <span className="rounded-xl border-2 border-foreground/30 bg-card py-2">Can&apos;t</span>
          </div>
          <div className="space-y-2 rounded-2xl bg-card p-3 text-xs">
            <Stepper label="Adults" value={2} />
            <Stepper label="Kids" value={1} />
            <p className="rounded-lg bg-muted px-2 py-1.5 text-muted-foreground">
              Allergies: <span className="font-semibold text-foreground">peanuts</span>
            </p>
          </div>
          <div className="rounded-full bg-foreground py-2.5 text-center text-sm font-bold text-background">
            Send reply
          </div>
        </div>
      </div>
    </div>
  )
}

function Stepper({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="font-semibold">{label}</span>
      <span className="flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-full border-2 border-foreground/40">
          −
        </span>
        <span className="w-3 text-center font-bold">{value}</span>
        <span className="flex size-6 items-center justify-center rounded-full border-2 border-foreground bg-pop">
          +
        </span>
      </span>
    </div>
  )
}

/** The host's view: totals, allergies and who still needs a nudge. */
export function HeadcountCard({ className }: { className?: string }) {
  const waiting = ['Dana & Lee', 'The Okafors', 'Jonah']
  return (
    <div className={cn('w-full max-w-sm rounded-3xl bg-card p-5 sticker', className)}>
      <p className="text-sm font-bold text-muted-foreground">Maya turns 7 · replies</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Stat n={18} label="adults" className="bg-secondary" />
        <Stat n={14} label="kids" className="bg-aqua" />
        <Stat n={3} label="peanut-free" className="bg-pop-soft" />
      </div>
      <div className="mt-4 flex items-center justify-between text-sm font-bold">
        <span>Haven&apos;t replied</span>
        <span className="text-muted-foreground">3 of 24</span>
      </div>
      <ul className="mt-2 space-y-2">
        {waiting.map((name) => (
          <li
            key={name}
            className="flex items-center justify-between rounded-2xl border-2 border-foreground/15 px-3 py-2 text-sm"
          >
            <span className="font-semibold">{name}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-1 text-xs font-bold text-background">
              <BellRing className="size-3" aria-hidden="true" /> Nudge
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Stat({ n, label, className }: { n: number; label: string; className?: string }) {
  return (
    <div className={cn('rounded-2xl border-2 border-foreground px-1 py-2', className)}>
      <p className="font-display text-3xl leading-none font-extrabold">{n}</p>
      <p className="mt-1 text-[11px] font-bold">{label}</p>
    </div>
  )
}

const tiles = [
  { label: 'Cake time', bg: 'from-[#ffd166] to-[#ff6b2c]' },
  { label: 'Bubbles', bg: 'from-[#5ee7df] to-[#3a7bd5]' },
  { label: 'Piñata!', bg: 'from-[#f093fb] to-[#f5576c]' },
  { label: 'Face paint', bg: 'from-[#a8e063] to-[#3dccc7]' },
  { label: '0:12', bg: 'from-[#24143d] to-[#6a3fb5]', video: true },
  { label: 'Group pic', bg: 'from-[#ffecd2] to-[#fcb69f]', dark: true },
]

/** A guest's phone view of the shared album. */
export function AlbumGrid({ className }: { className?: string }) {
  return (
    <div className={cn('w-full max-w-sm overflow-hidden rounded-3xl bg-card sticker', className)}>
      <div className="flex items-center gap-3 bg-pop p-4">
        <span className="flex size-10 items-center justify-center rounded-full border-2 border-foreground bg-card">
          <Camera className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="font-display text-lg leading-tight font-extrabold">Maya&apos;s party album</p>
          <p className="text-xs font-semibold">38 photos · 4 videos · from 11 guests</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1 p-1">
        {tiles.map((t) => (
          <div
            key={t.label}
            className={cn(
              'relative flex aspect-square items-center justify-center rounded-md bg-gradient-to-br text-xs font-extrabold',
              t.bg,
              t.dark ? 'text-foreground' : 'text-white',
            )}
          >
            {t.video ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5">
                <Play className="size-3 fill-current" aria-hidden="true" /> {t.label}
              </span>
            ) : (
              t.label
            )}
          </div>
        ))}
      </div>
      <div className="m-3 flex items-center justify-center gap-2 rounded-full bg-foreground py-2.5 text-sm font-bold text-background">
        <ImagePlus className="size-4" aria-hidden="true" /> Add your photos
      </div>
    </div>
  )
}

/** The album playing as a slideshow on a TV. */
export function TvSlideshow({ className }: { className?: string }) {
  return (
    <div className={cn('w-full max-w-xl', className)}>
      <div className="rounded-2xl border-2 border-foreground bg-foreground p-2 shadow-[6px_6px_0_0_var(--aqua)]">
        <div className="relative aspect-video overflow-hidden rounded-lg bg-gradient-to-br from-[#f093fb] via-[#f5576c] to-[#ffd166]">
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="font-display text-4xl font-extrabold text-white drop-shadow md:text-5xl">
              Piñata!
            </p>
          </div>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold text-white">
            <span className="inline-flex items-center gap-1">
              <Play className="size-3 fill-current" aria-hidden="true" /> Auto 8s
            </span>
            <span>12 / 42</span>
            <span>Full screen</span>
          </div>
        </div>
      </div>
      <div className="mx-auto h-3 w-24 rounded-b-lg border-2 border-t-0 border-foreground bg-foreground" />
    </div>
  )
}

const babies = ['👶🏻', '👶🏽', '👧🏾', '👶🏼', '🧒🏻', '👶🏿']
const babyBg = ['bg-[#ffe4cc]', 'bg-[#ffd6e7]', 'bg-[#e4dcff]', 'bg-[#d4f1ff]', 'bg-[#dcf7d0]', 'bg-[#fff4c2]']

/** Guess Who's the Baby: the TV shows the photos, phones are the controllers. */
export function BabyGame({ className }: { className?: string }) {
  return (
    <div className={cn('relative w-full max-w-md', className)}>
      <div className="rounded-3xl bg-[#24143d] p-4 text-white sticker">
        <p className="text-center font-display text-lg font-extrabold">Guess who&apos;s the baby</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {babies.map((b, i) => (
            <div
              key={i}
              className={cn(
                'flex aspect-square flex-col items-center justify-center rounded-xl text-5xl',
                babyBg[i],
              )}
            >
              <span aria-hidden="true">{b}</span>
              <span className="mt-1 text-[10px] font-bold text-foreground">Baby {i + 1}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="absolute -right-3 -bottom-8 w-36 rotate-6 rounded-2xl bg-card p-3 text-foreground sticker-sm md:-right-8">
        <p className="text-[11px] font-bold text-muted-foreground">Baby 3 is…</p>
        <div className="mt-1.5 space-y-1 text-xs font-bold">
          <p className="rounded-lg border-2 border-foreground/20 px-2 py-1">Uncle Dev</p>
          <p className="flex items-center justify-between rounded-lg border-2 border-foreground bg-aqua px-2 py-1">
            Aunt Rosa <Check className="size-3.5" aria-hidden="true" />
          </p>
          <p className="rounded-lg border-2 border-foreground/20 px-2 py-1">Grandpa Joe</p>
        </div>
      </div>
    </div>
  )
}
