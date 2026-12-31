import type { ThemeKey } from '@/lib/invite'
import { Fireworks } from '@/components/invite/night-sky'

// Deterministic pseudo-random so server and client render the same pieces.
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

export function ThemeLayer({ theme, color }: { theme: ThemeKey; color: string }) {
  const palette = [color, 'var(--pop)', 'var(--aqua)', '#ffd84d', 'var(--card)']

  if (theme === 'fireworks') return <Fireworks />

  if (theme === 'balloons') {
    return (
      <div aria-hidden="true" className="motion-layer pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 9 }, (_, i) => {
          const size = 38 + rand(i + 1) * 34
          return (
            <span
              key={i}
              className="absolute bottom-0 flex flex-col items-center"
              style={
                {
                  left: `${4 + rand(i + 7) * 88}%`,
                  animation: `balloon-rise ${11 + rand(i + 3) * 9}s ease-in-out ${-rand(i + 5) * 18}s infinite`,
                  '--drift': `${(rand(i + 11) - 0.5) * 60}px`,
                } as React.CSSProperties
              }
            >
              <span
                className="block border-2 border-foreground"
                style={{
                  width: size,
                  height: size * 1.2,
                  borderRadius: '50% 50% 48% 48% / 55% 55% 45% 45%',
                  background: palette[i % 4],
                  boxShadow: 'inset -6px -8px 0 0 rgb(0 0 0 / 0.12), inset 5px 6px 0 0 rgb(255 255 255 / 0.35)',
                }}
              />
              <span className="block h-14 w-px bg-foreground/60" />
            </span>
          )
        })}
      </div>
    )
  }

  if (theme === 'sparkle') {
    return (
      <div aria-hidden="true" className="motion-layer pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 26 }, (_, i) => {
          const size = 6 + rand(i + 2) * 14
          return (
            <span
              key={i}
              className="absolute block"
              style={{
                left: `${rand(i + 13) * 100}%`,
                top: `${rand(i + 29) * 70}%`,
                width: size,
                height: size,
                background: i % 3 === 0 ? '#ffd84d' : 'var(--card)',
                clipPath: 'polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)',
                animation: `twinkle ${1.8 + rand(i + 4) * 2.6}s ease-in-out ${-rand(i + 8) * 3}s infinite`,
              }}
            />
          )
        })}
      </div>
    )
  }

  return (
    <div aria-hidden="true" className="motion-layer pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 34 }, (_, i) => {
        const w = 6 + rand(i + 3) * 8
        const shape = i % 3
        return (
          <span
            key={i}
            className="absolute top-0 block"
            style={
              {
                left: `${rand(i + 17) * 100}%`,
                width: w,
                height: shape === 0 ? w : w * 2.2,
                borderRadius: shape === 0 ? '9999px' : '2px',
                background: palette[i % palette.length],
                animation: `confetti-fall ${6 + rand(i + 9) * 7}s linear ${-rand(i + 21) * 12}s infinite`,
                '--drift': `${(rand(i + 31) - 0.5) * 140}px`,
                '--spin': `${360 + rand(i + 41) * 720}deg`,
              } as React.CSSProperties
            }
          />
        )
      })}
    </div>
  )
}
