import { cn } from '@/lib/utils'

type Status = 'going' | 'maybe' | 'no'

const STAMP: Record<Status | 'waitlist', { text: string; stub: string; tone: string; stubBg: string }> = {
  going: { text: 'IN!', stub: 'GOING', tone: 'text-event', stubBg: 'bg-event text-primary-foreground' },
  maybe: { text: 'PENCILLED IN', stub: 'MAYBE', tone: 'text-foreground', stubBg: 'bg-secondary text-foreground' },
  no: { text: 'NEXT TIME', stub: 'MISSED YOU', tone: 'text-muted-foreground', stubBg: 'bg-muted text-muted-foreground' },
  waitlist: { text: 'WAITLIST', stub: 'ON HOLD', tone: 'text-foreground', stubBg: 'bg-secondary text-foreground' },
}

export function ReplyTicket({
  status,
  waitlisted,
  title,
  when,
  name,
  party,
  animate,
}: {
  status: Status
  waitlisted: boolean
  title: string
  when: string
  name: string
  party: number
  animate: boolean
}) {
  const key = waitlisted && status !== 'no' ? 'waitlist' : status
  const s = STAMP[key]
  const motion = animate
    ? key === 'going'
      ? 'ticket-go'
      : key === 'no'
        ? 'ticket-no'
        : 'ticket-maybe'
    : ''

  return (
    <div className={cn('ticket flex w-full', motion)} data-animate={animate || undefined}>
      <div className="ticket-main relative flex min-w-0 flex-1 flex-col gap-1 overflow-hidden rounded-l-2xl border-2 border-r-0 border-foreground bg-card p-5 text-left">
        <span aria-hidden="true" className="absolute -top-3 -right-3 size-6 rounded-full border-2 border-foreground bg-event-soft" />
        <span aria-hidden="true" className="absolute -right-3 -bottom-3 size-6 rounded-full border-2 border-foreground bg-event-soft" />
        <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
          {status === 'no' ? 'Admit 0 · saving you a seat' : `Admit ${party}`}
        </p>
        <p className="font-display text-2xl leading-tight font-extrabold text-balance">{title}</p>
        <p className="relative self-start text-sm text-muted-foreground">
          {when}
          {key === 'maybe' && (
            <svg
              aria-hidden="true"
              viewBox="0 0 200 40"
              preserveAspectRatio="none"
              className={cn('pencil-circle absolute -inset-x-2 -inset-y-1.5 h-[calc(100%+0.75rem)] w-[calc(100%+1rem)] text-foreground/70', animate && 'pencil-draw')}
            >
              <path
                d="M8 22 C 10 6, 120 2, 188 10 C 200 14, 196 32, 150 36 C 90 40, 14 38, 6 24 C 3 16, 30 6, 60 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                pathLength={1}
              />
            </svg>
          )}
        </p>
        <p className="mt-3 truncate font-semibold">{name}</p>

        <div aria-hidden="true" className="ticket-stamp-spot pointer-events-none absolute inset-0 flex items-center justify-end pr-3">
          <span
            className={cn(
              'ticket-stamp rounded-lg border-4 border-current px-2.5 py-1 font-display text-2xl font-extrabold tracking-tight whitespace-nowrap opacity-90 mix-blend-multiply',
              s.tone,
            )}
          >
            {s.text}
          </span>
        </div>
      </div>

      <div
        className={cn(
          'ticket-stub relative flex w-14 shrink-0 items-center justify-center rounded-r-2xl border-2 border-foreground',
          s.stubBg,
        )}
      >
        <span aria-hidden="true" className="absolute inset-y-3 -left-0.5 border-l-2 border-dashed border-foreground" />
        <span className="rotate-180 font-display text-sm font-extrabold tracking-[0.2em] [writing-mode:vertical-rl]">
          {s.stub}
        </span>
      </div>
    </div>
  )
}
