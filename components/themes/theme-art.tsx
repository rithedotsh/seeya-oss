import { createElement } from 'react'
import './themes.css'
import type { ArtTheme } from '@/lib/themes/check'
import { type Node, r2, rand, sceneNodes, shapeNode } from '@/lib/themes/draw'

function draw(node: Node, key: number, path = 0): React.ReactElement {
  const seed = path * 31 + key
  return createElement(
    node.tag,
    {
      key,
      ...node.attrs,
      ...(node.motion
        ? { className: `art-${node.motion}`, style: { animationDelay: `${r2(-rand(seed + 3) * 8)}s` } }
        : {}),
    },
    ...(node.children ?? []).map((c, i) => draw(c, i, seed)),
  )
}

/** The theme's drawing, filling its parent. It stands in for a cover photo. */
export function ThemeScene({ theme }: { theme: ArtTheme }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ background: `linear-gradient(180deg, ${theme.sky.join(', ')})` }}
    >
      <svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        {sceneNodes(theme).map((n, i) => draw(n, i))}
      </svg>
    </div>
  )
}

const SECONDS: Record<ArtTheme['floaters'][number]['motion'], [number, number]> = {
  fall: [8, 8],
  flutter: [10, 9],
  rise: [11, 9],
  twinkle: [2.2, 2.8],
  fly: [16, 14],
  float: [5, 5],
}

/** The pieces that drift over the drawing, or over the host's own cover photo. */
export function ThemeFloaters({ theme }: { theme: ArtTheme }) {
  return (
    <div aria-hidden="true" className="motion-layer art-layer pointer-events-none absolute inset-0 overflow-hidden">
      {theme.floaters.flatMap((f, k) =>
        Array.from({ length: f.count }, (_, i) => {
          const seed = k * 53 + i
          const size = r2(f.size[0] + rand(seed + 2) * (f.size[1] - f.size[0]))
          const [base, extra] = SECONDS[f.motion]
          const seconds = r2(base + rand(seed + 9) * extra)
          // Spread evenly with a nudge, so a few pieces never bunch up in one corner.
          const across = r2(((i + 0.15 + rand(seed + 17) * 0.7) / f.count) * 100)
          const down = r2(4 + rand(seed + 29) * 56)
          const still = f.motion === 'twinkle' || f.motion === 'float' || f.motion === 'fly'
          return (
            <span
              key={`${k}-${i}`}
              className={`art-piece art-piece-${f.motion}`}
              style={
                {
                  left: f.motion === 'fly' ? 0 : `calc(${across}% - ${r2(size / 2)}px)`,
                  top: still ? `${down}%` : 0,
                  width: size,
                  height: size,
                  animationDuration: `${seconds}s`,
                  animationDelay: `${r2(-rand(seed + 21) * seconds)}s`,
                  '--drift': `${r2((rand(seed + 31) - 0.5) * 110)}px`,
                  '--spin': `${r2(180 + rand(seed + 41) * 420)}deg`,
                } as React.CSSProperties
              }
            >
              <svg viewBox="0 0 100 100" className="block size-full overflow-visible">
                {f.shapes.map((s, j) => draw(shapeNode(s), j))}
              </svg>
            </span>
          )
        }),
      )}
    </div>
  )
}
