// The rules every theme file in /themes has to pass. Theme files are data, never code: shapes,
// hex colors and motions picked from a fixed list. That is what makes a theme from someone
// outside the project safe to merge, so keep this list closed.
//
// This file has no imports, so `pnpm check:themes` can run it without a build.

export const PARTY_KINDS = ['birthday', 'dinner', 'shower', 'holiday', 'games'] as const

/** How something in the scene moves. */
export const SCENE_MOTIONS = ['sway', 'swing', 'bob', 'spin', 'twinkle', 'flicker', 'glide'] as const
/** How floating pieces move across the invite. */
export const FLOAT_MOTIONS = ['fall', 'flutter', 'rise', 'twinkle', 'fly', 'float'] as const

export type SceneMotion = (typeof SCENE_MOTIONS)[number]
export type FloatMotion = (typeof FLOAT_MOTIONS)[number]

type Paint = { fill?: string; stroke?: string; strokeWidth?: number; opacity?: number }
export type Shape = Paint &
  (
    | { path: string }
    | { circle: [number, number, number] }
    | { ellipse: [number, number, number, number] }
    | { rect: [number, number, number, number]; round?: number }
  )
type Place = { at?: [number, number]; scale?: number; rotate?: number; flip?: boolean; motion?: SceneMotion; opacity?: number }
export type SceneItem = Shape | (Place & { group: Shape[] }) | (Place & { use: string })

export type Floater = {
  shapes: Shape[]
  motion: FloatMotion
  count: number
  size: [number, number]
}

export type ThemeColors = {
  /** The page behind the cards. */
  page: string
  /** Cards. */
  card: string
  /** Main text, and the outline around cards and buttons. */
  ink: string
  /** Smaller, quieter text. */
  muted: string
  /** Buttons and the title block. */
  main: string
  /** Text on top of main. */
  onMain: string
  /** A gentle tint for icons and fields. */
  soft: string
  /** A second color for confetti and small details. */
  accent: string
}

export type ArtTheme = {
  id: string
  name: string
  /** One line for the gallery. */
  blurb: string
  /** GitHub username, shown as the credit. */
  author: string
  bestFor: (typeof PARTY_KINDS)[number][]
  dark?: boolean
  colors: ThemeColors
  /** Two to four colors, top to bottom. */
  sky: string[]
  /** Drawings used more than once. */
  parts?: Record<string, Shape[]>
  /** Drawn in order on a 400 by 700 canvas, first at the back. */
  scene: SceneItem[]
  /** Drawn on a 100 by 100 canvas each. */
  floaters: Floater[]
}

export const LIMITS = {
  fileBytes: 40_000,
  /** Shapes drawn in the scene, counting every use of a part. */
  sceneShapes: 400,
  moving: 24,
  floaters: 40,
  floaterShapes: 160,
}

const BUILT_IN = ['confetti', 'balloons', 'sparkle', 'fireworks']
const HEX = /^#[0-9a-f]{6}$/
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/
const GITHUB = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/
const PATH = /^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE\s,.+-]*$/
// Plain words only: no markup, links or lookalike characters in names people will read.
const WORDS = /^[\p{L}\p{N} '’&!?,.:()-]+$/u

export function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Every problem with a theme, in plain words. An empty list means it's good to go. */
export function checkTheme(input: unknown, fileId?: string): string[] {
  const problems: string[] = []
  const bad = (where: string, what: string) => void problems.push(`${where}: ${what}`)
  if (!isObj(input)) return ['The file must hold one theme, written as { ... }.']

  const keys = (o: Obj, allowed: string[], where: string) => {
    for (const k of Object.keys(o))
      if (!allowed.includes(k)) bad(where, `"${k.slice(0, 40)}" isn't something a theme can have. Allowed: ${allowed.join(', ')}.`)
  }
  const num = (v: unknown, min: number, max: number, where: string) => {
    const ok = typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
    if (!ok) bad(where, `must be a number from ${min} to ${max}.`)
    return ok
  }
  const nums = (v: unknown, count: number, min: number, max: number, where: string) => {
    if (!Array.isArray(v) || v.length !== count) return bad(where, `must be a list of ${count} numbers.`)
    v.forEach((n, i) => num(n, min, max, `${where}[${i}]`))
  }
  const hex = (v: unknown, where: string): v is string => {
    const ok = typeof v === 'string' && HEX.test(v)
    if (!ok) bad(where, 'must be a color like "#ff6b2c" (6 digits, lowercase).')
    return ok
  }
  const words = (v: unknown, max: number, where: string) => {
    if (typeof v !== 'string' || !v.trim() || v.length > max) bad(where, `must be 1 to ${max} characters of text.`)
    else if (!WORDS.test(v)) bad(where, 'can only use letters, numbers, spaces and simple punctuation.')
  }

  const shape = (v: unknown, where: string) => {
    if (!isObj(v)) return bad(where, 'must be a shape, like { "circle": [50, 50, 20], "fill": "#ff6b2c" }.')
    const kinds = ['path', 'circle', 'ellipse', 'rect'].filter((k) => k in v)
    if (kinds.length !== 1) return bad(where, 'must have exactly one of path, circle, ellipse or rect.')
    const kind = kinds[0]
    keys(v, [kind, 'fill', 'stroke', 'strokeWidth', 'opacity', ...(kind === 'rect' ? ['round'] : [])], where)
    if (kind === 'path') {
      const d = v.path
      if (typeof d !== 'string' || !PATH.test(d)) bad(`${where}.path`, 'must be SVG path data, like "M10 10 L90 90 Z".')
      else if (d.length > 2000) bad(`${where}.path`, 'is longer than 2000 characters. Simplify it or split it up.')
    } else nums(v[kind], kind === 'circle' ? 3 : 4, -1000, 1000, `${where}.${kind}`)
    // A negative radius or width is an SVG error, so the shape would silently not show.
    const sizes = Array.isArray(v[kind]) ? (v[kind] as unknown[]).slice(2) : []
    if (sizes.some((n) => typeof n === 'number' && n <= 0)) bad(`${where}.${kind}`, 'needs a size above 0.')
    if (!('fill' in v) && !('stroke' in v)) bad(where, 'needs a fill or a stroke color, or nobody will see it.')
    if ('fill' in v) hex(v.fill, `${where}.fill`)
    if ('stroke' in v) hex(v.stroke, `${where}.stroke`)
    if ('strokeWidth' in v) num(v.strokeWidth, 0.1, 60, `${where}.strokeWidth`)
    if ('opacity' in v) num(v.opacity, 0, 1, `${where}.opacity`)
    if ('round' in v) num(v.round, 0, 200, `${where}.round`)
  }
  const shapes = (v: unknown, where: string) => {
    if (!Array.isArray(v) || v.length === 0 || v.length > 80) {
      bad(where, 'must be a list of 1 to 80 shapes.')
      return 0
    }
    v.forEach((s, i) => shape(s, `${where}[${i}]`))
    return v.length
  }

  keys(input, ['id', 'name', 'blurb', 'author', 'bestFor', 'dark', 'colors', 'sky', 'parts', 'scene', 'floaters'], 'theme')
  if (typeof input.id !== 'string' || !ID.test(input.id) || input.id.length > 40)
    bad('id', 'must be lowercase words joined by dashes, like "pirate-cove".')
  else {
    if (BUILT_IN.includes(input.id)) bad('id', `"${input.id}" is already a built-in theme.`)
    if (fileId !== undefined && input.id !== fileId) bad('id', `must match the file name, so "${fileId}".`)
  }
  words(input.name, 30, 'name')
  words(input.blurb, 100, 'blurb')
  if (typeof input.author !== 'string' || !GITHUB.test(input.author)) bad('author', 'must be your GitHub username, without the @.')
  if (
    !Array.isArray(input.bestFor) ||
    input.bestFor.length === 0 ||
    new Set(input.bestFor).size !== input.bestFor.length ||
    input.bestFor.some((k) => !(PARTY_KINDS as readonly unknown[]).includes(k))
  )
    bad('bestFor', `must list one or more of: ${PARTY_KINDS.join(', ')}.`)
  if ('dark' in input && typeof input.dark !== 'boolean') bad('dark', 'must be true or false.')

  const names = ['page', 'card', 'ink', 'muted', 'main', 'onMain', 'soft', 'accent']
  if (!isObj(input.colors)) bad('colors', `must set ${names.join(', ')}.`)
  else {
    const c = input.colors
    keys(c, names, 'colors')
    if (names.map((n) => hex(c[n], `colors.${n}`)).every(Boolean)) {
      const p = c as ThemeColors
      const readable = (text: keyof ThemeColors, on: keyof ThemeColors, min: number) => {
        const got = contrast(p[text], p[on])
        if (got < min)
          bad('colors', `${text} is hard to read on ${on} (contrast ${got.toFixed(1)}, needs ${min}). Make one lighter or darker.`)
      }
      for (const on of ['page', 'card', 'soft'] as const) readable('ink', on, 7)
      for (const on of ['page', 'card'] as const) readable('muted', on, 4.5)
      readable('onMain', 'main', 4.5)
      for (const on of ['card', 'soft'] as const) readable('main', on, 3)
      const dark = luminance(p.page) < 0.2
      if (dark !== (input.dark === true)) bad('dark', dark ? 'set "dark": true, because the page color is dark.' : 'leave it out, because the page color is light.')
    }
  }

  if (!Array.isArray(input.sky) || input.sky.length < 2 || input.sky.length > 4) bad('sky', 'must be a list of 2 to 4 colors, top to bottom.')
  else input.sky.forEach((c, i) => hex(c, `sky[${i}]`))

  const parts = new Map<string, number>()
  if ('parts' in input) {
    if (!isObj(input.parts)) bad('parts', 'must be named drawings, like { "tree": [ ... ] }.')
    else
      for (const [name, list] of Object.entries(input.parts)) {
        if (!ID.test(name)) bad('parts', `"${name.slice(0, 40)}" must be lowercase words joined by dashes.`)
        parts.set(name, shapes(list, `parts.${name}`))
      }
  }

  if (!Array.isArray(input.scene) || input.scene.length === 0) bad('scene', 'must be a list of shapes, groups and parts.')
  else {
    let total = 0
    let moving = 0
    const used = new Set<string>()
    input.scene.forEach((item: unknown, i) => {
      const where = `scene[${i}]`
      if (!isObj(item) || !('group' in item || 'use' in item)) {
        total += 1
        return shape(item, where)
      }
      const kind = 'group' in item ? 'group' : 'use'
      keys(item, [kind, 'at', 'scale', 'rotate', 'flip', 'motion', 'opacity'], where)
      if (kind === 'group') total += shapes(item.group, `${where}.group`)
      else if (typeof item.use !== 'string' || !parts.has(item.use)) bad(`${where}.use`, 'must be the name of something in "parts".')
      else {
        used.add(item.use)
        total += parts.get(item.use) ?? 0
      }
      if ('at' in item) nums(item.at, 2, -400, 1100, `${where}.at`)
      if ('scale' in item) num(item.scale, 0.05, 10, `${where}.scale`)
      if ('rotate' in item) num(item.rotate, -360, 360, `${where}.rotate`)
      if ('opacity' in item) num(item.opacity, 0, 1, `${where}.opacity`)
      if ('flip' in item && typeof item.flip !== 'boolean') bad(`${where}.flip`, 'must be true or false.')
      if ('motion' in item) {
        moving += 1
        if (!(SCENE_MOTIONS as readonly unknown[]).includes(item.motion)) bad(`${where}.motion`, `must be one of: ${SCENE_MOTIONS.join(', ')}.`)
      }
    })
    for (const name of parts.keys()) if (!used.has(name)) bad(`parts.${name}`, 'is never used in the scene. Use it or remove it.')
    if (total > LIMITS.sceneShapes) bad('scene', `draws ${total} shapes. The limit is ${LIMITS.sceneShapes}, so older phones stay smooth.`)
    if (moving > LIMITS.moving) bad('scene', `has ${moving} moving things. The limit is ${LIMITS.moving}.`)
  }

  if (!Array.isArray(input.floaters) || input.floaters.length === 0 || input.floaters.length > 6)
    bad('floaters', 'must be a list of 1 to 6 kinds of floating pieces.')
  else {
    let count = 0
    let drawn = 0
    input.floaters.forEach((f: unknown, i) => {
      const where = `floaters[${i}]`
      if (!isObj(f)) return bad(where, 'must be { "shapes", "motion", "count", "size" }.')
      keys(f, ['shapes', 'motion', 'count', 'size'], where)
      const n = shapes(f.shapes, `${where}.shapes`)
      if (!(FLOAT_MOTIONS as readonly unknown[]).includes(f.motion)) bad(`${where}.motion`, `must be one of: ${FLOAT_MOTIONS.join(', ')}.`)
      if (!Number.isInteger(f.count)) bad(`${where}.count`, 'must be a whole number.')
      else if (num(f.count, 1, LIMITS.floaters, `${where}.count`)) {
        count += f.count as number
        drawn += n * (f.count as number)
      }
      nums(f.size, 2, 4, 160, `${where}.size`)
      if (Array.isArray(f.size) && Number(f.size[0]) > Number(f.size[1])) bad(`${where}.size`, 'must be [smallest, largest].')
    })
    if (count > LIMITS.floaters) bad('floaters', `adds up to ${count} pieces. The limit is ${LIMITS.floaters}.`)
    if (drawn > LIMITS.floaterShapes) bad('floaters', `draws ${drawn} shapes in all. The limit is ${LIMITS.floaterShapes}, so use simpler pieces or fewer of them.`)
  }

  return problems
}
