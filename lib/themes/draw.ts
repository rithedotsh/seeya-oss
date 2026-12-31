import type { ArtTheme, SceneMotion, Shape } from '@/lib/themes/check'

// Turns a theme file into a small drawing tree. The invite renders it as React elements that
// move, and the link preview and thumbnails write it out as a still SVG.

export type Node = {
  tag: 'g' | 'path' | 'circle' | 'ellipse' | 'rect'
  attrs: Record<string, string | number>
  motion?: SceneMotion
  children?: Node[]
}

export function shapeNode(s: Shape): Node {
  const attrs: Node['attrs'] = { fill: s.fill ?? 'none' }
  if (s.stroke) Object.assign(attrs, { stroke: s.stroke, strokeWidth: s.strokeWidth ?? 2, strokeLinecap: 'round', strokeLinejoin: 'round' })
  if (s.opacity !== undefined) attrs.opacity = s.opacity
  if ('path' in s) return { tag: 'path', attrs: { d: s.path, ...attrs } }
  if ('circle' in s) {
    const [cx, cy, r] = s.circle
    return { tag: 'circle', attrs: { cx, cy, r, ...attrs } }
  }
  if ('ellipse' in s) {
    const [cx, cy, rx, ry] = s.ellipse
    return { tag: 'ellipse', attrs: { cx, cy, rx, ry, ...attrs } }
  }
  const [x, y, width, height] = s.rect
  return { tag: 'rect', attrs: { x, y, width, height, ...(s.round ? { rx: s.round } : {}), ...attrs } }
}

export function sceneNodes(theme: ArtTheme): Node[] {
  return theme.scene.map((item) => {
    if (!('group' in item) && !('use' in item)) return shapeNode(item)
    const shapes = 'group' in item ? item.group : (theme.parts?.[item.use] ?? [])
    const [x, y] = item.at ?? [0, 0]
    const k = item.scale ?? 1
    const transform = `translate(${x} ${y}) rotate(${item.rotate ?? 0}) scale(${item.flip ? -k : k} ${k})`
    const children = shapes.map(shapeNode)
    return {
      tag: 'g',
      attrs: { transform, ...(item.opacity !== undefined ? { opacity: item.opacity } : {}) },
      // The moving part is nested, so its CSS transform doesn't replace where it was placed.
      children: item.motion ? [{ tag: 'g', attrs: {}, motion: item.motion, children }] : children,
    }
  })
}

const NAMES: Record<string, string> = {
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
}
const escape = (v: string | number) =>
  String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

function write(node: Node): string {
  const attrs = Object.entries(node.attrs)
    .map(([k, v]) => ` ${NAMES[k] ?? k}="${escape(v)}"`)
    .join('')
  return `<${node.tag}${attrs}>${(node.children ?? []).map(write).join('')}</${node.tag}>`
}

// Deterministic pseudo-random so server and client agree on where every piece goes.
// Rounded so the browser's own CSS rounding never trips a hydration mismatch.
export function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return Math.round((x - Math.floor(x)) * 1000) / 1000
}
export const r2 = (n: number) => Math.round(n * 100) / 100

/** A still picture of the theme's upper part, where the main drawing is. */
export function themeSvg(theme: ArtTheme, width = 400, height = 440) {
  const top = 70
  const stops = theme.sky
    .map((c, i) => `<stop offset="${r2(i / (theme.sky.length - 1))}" stop-color="${escape(c)}"/>`)
    .join('')
  const pieces = theme.floaters
    .flatMap((f, k) =>
      Array.from({ length: Math.min(f.count, 7) }, (_, i) => {
        const seed = k * 53 + i
        const size = f.size[0] + rand(seed + 2) * (f.size[1] - f.size[0])
        const x = 10 + rand(seed + 13) * 360
        const y = top + 10 + rand(seed + 29) * 300
        const turn = f.motion === 'fall' || f.motion === 'flutter' ? rand(seed + 5) * 360 : 0
        return `<g transform="translate(${r2(x)} ${r2(y)}) scale(${r2(size / 100)}) rotate(${r2(turn)} 50 50)">${f.shapes.map((s) => write(shapeNode(s))).join('')}</g>`
      }),
    )
    .join('')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 ${top} 400 440" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="700" gradientUnits="userSpaceOnUse">${stops}</linearGradient></defs>` +
    `<rect x="-400" y="-400" width="1200" height="1500" fill="url(#sky)"/>` +
    sceneNodes(theme).map(write).join('') +
    pieces +
    `</svg>`
  )
}
