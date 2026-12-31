// Fireworks night: a starry sky with a rooftop skyline, drawn in CSS so there is no stock image.

// Deterministic pseudo-random so server and client render the same pieces.
// Rounded so the browser's own CSS rounding never trips a hydration mismatch.
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return Math.round((x - Math.floor(x)) * 1000) / 1000
}
const r2 = (n: number) => Math.round(n * 100) / 100

export function NightSky({ skyline = true }: { skyline?: boolean }) {
  return (
    <div aria-hidden="true" className="night-sky pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 70 }, (_, i) => {
        const size = r2(1 + rand(i + 3) * 2.2)
        return (
          <span
            key={i}
            className="night-star absolute rounded-full bg-white"
            style={{
              left: `${r2(rand(i + 11) * 100)}%`,
              top: `${r2(rand(i + 37) * 78)}%`,
              width: size,
              height: size,
              opacity: r2(0.35 + rand(i + 5) * 0.65),
              animationDuration: `${r2(2 + rand(i + 9) * 4)}s`,
              animationDelay: `${r2(-rand(i + 17) * 6)}s`,
            }}
          />
        )
      })}
      {skyline && (
        <svg
          viewBox="0 0 400 60"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[11%] w-full opacity-90"
          fill="#0d0b26"
        >
          <path d="M0 60V38h14v-8h10v8h8V22h6v-6h4v6h6v16h12V30h18v8h6V18h4l4-6 4 6h4v20h10V28h16v10h8V24h8v-8h6v8h8v14h12V34l10-8 10 8v4h10V20h4v-6h4v6h4v18h14V30h20v8h8V26h12v12h6V16h6l4-8 4 8h6v22h10V32h14v6h10V24h8v14h12V28h16v10h8V20h6v-6h4v6h6v18h10V60Z" />
        </svg>
      )}
    </div>
  )
}

const GOLD = '#f5c95c'
const MAGENTA = '#ff3d9a'
const TEAL = '#2ee6d6'
const VIOLET = '#b98cff'
const CORAL = '#ff8a3d'
const CREAM = '#fff3c4'

// Each burst has an outer colour and an inner ring colour, so the sky reads as a party, not just gold.
const BURSTS = [
  { x: 22, y: 22, color: GOLD, inner: MAGENTA, r: 70, delay: 0 },
  { x: 76, y: 14, color: MAGENTA, inner: CREAM, r: 84, delay: 0.6 },
  { x: 50, y: 36, color: TEAL, inner: GOLD, r: 62, delay: 1.3 },
  { x: 88, y: 42, color: CORAL, inner: TEAL, r: 52, delay: 1.9 },
  { x: 10, y: 48, color: VIOLET, inner: CREAM, r: 58, delay: 2.5 },
  { x: 38, y: 10, color: TEAL, inner: MAGENTA, r: 74, delay: 3.1 },
  { x: 64, y: 40, color: MAGENTA, inner: GOLD, r: 56, delay: 3.6 },
  { x: 60, y: 26, color: GOLD, inner: TEAL, r: 50, delay: 4.2 },
]
const SPARKS = 18
const CYCLE = 4.8

export function Fireworks({ dense = true }: { dense?: boolean }) {
  const bursts = dense ? BURSTS : BURSTS.slice(0, 3)
  return (
    <div aria-hidden="true" className="motion-layer pointer-events-none absolute inset-0 overflow-hidden">
      {bursts.map((b, i) => (
        <span
          key={i}
          className="absolute"
          style={
            {
              left: `${b.x}%`,
              top: `${b.y}%`,
              '--fw': b.color,
              '--fw2': b.inner,
              '--cycle': `${CYCLE}s`,
              '--delay': `${b.delay}s`,
            } as React.CSSProperties
          }
        >
          <span className="fw-trail absolute block" />
          <span className="fw-glow absolute block" style={{ '--r': `${b.r * 1.3}px` } as React.CSSProperties} />
          {Array.from({ length: SPARKS }, (_, s) => (
            <span
              key={s}
              className="fw-spark absolute block"
              style={
                {
                  '--a': `${r2((360 / SPARKS) * s + i * 7)}deg`,
                  '--r': `${r2(b.r * (0.82 + rand(i * 31 + s) * 0.3))}px`,
                } as React.CSSProperties
              }
            />
          ))}
          {Array.from({ length: SPARKS / 2 }, (_, s) => (
            <span
              key={`in-${s}`}
              className="fw-dot absolute block"
              style={
                {
                  '--a': `${(720 / SPARKS) * s + 10}deg`,
                  '--r': `${b.r * 0.45}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      ))}
    </div>
  )
}
