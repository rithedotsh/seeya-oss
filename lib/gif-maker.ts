// Turns album photos into a looping GIF, all in the browser: no server work and no paid service.

export const GIF_SPEEDS = [
  { value: 'slow', label: 'Slow', delay: 1200 },
  { value: 'normal', label: 'Normal', delay: 700 },
  { value: 'fast', label: 'Fast', delay: 350 },
] as const
export type GifSpeed = (typeof GIF_SPEEDS)[number]['value']

export const GIF_SHAPES = [
  { value: 'square', label: 'Square', width: 480, height: 480 },
  { value: 'portrait', label: 'Tall', width: 432, height: 540 },
  { value: 'wide', label: 'Wide', width: 540, height: 304 },
] as const
export type GifShape = (typeof GIF_SHAPES)[number]['value']

export const MAX_GIF_FRAMES = 24

export type GifOptions = { speed: GifSpeed; shape: GifShape; bounce: boolean; caption: string }

/** The order frames play in. Bounce plays forward then back, without repeating the ends. */
export function frameOrder(count: number, bounce: boolean) {
  const forward = Array.from({ length: count }, (_, i) => i)
  if (!bounce || count < 3) return forward
  return [...forward, ...forward.slice(1, -1).reverse()]
}

/** Source rectangle that fills the target shape without stretching (like object-fit: cover). */
export function coverCrop(srcW: number, srcH: number, dstW: number, dstH: number) {
  const scale = Math.max(dstW / srcW, dstH / srcH)
  const w = dstW / scale
  const h = dstH / scale
  return { sx: (srcW - w) / 2, sy: (srcH - h) / 2, sw: w, sh: h }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`Couldn't load ${src}`))
    img.src = src
  })
}

function drawCaption(ctx: CanvasRenderingContext2D, text: string, width: number, height: number) {
  const size = Math.round(width / 14)
  ctx.font = `800 ${size}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(3, size / 6)
  ctx.strokeStyle = '#1d1a16'
  ctx.fillStyle = '#ffffff'
  const y = height - size * 0.6
  ctx.strokeText(text, width / 2, y, width * 0.92)
  ctx.fillText(text, width / 2, y, width * 0.92)
}

export async function makeGif(
  sources: string[],
  options: GifOptions,
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const { GIFEncoder, applyPalette, quantize } = await import('gifenc')
  const shape = GIF_SHAPES.find((s) => s.value === options.shape) ?? GIF_SHAPES[0]
  const delay = (GIF_SPEEDS.find((s) => s.value === options.speed) ?? GIF_SPEEDS[1]).delay
  const { width, height } = shape
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas is not available')

  const caption = options.caption.trim()
  const frames: { index: Uint8Array; palette: number[][] }[] = []
  for (let i = 0; i < sources.length; i++) {
    const img = await loadImage(sources[i])
    const { sx, sy, sw, sh } = coverCrop(img.naturalWidth, img.naturalHeight, width, height)
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height)
    if (caption) drawCaption(ctx, caption, width, height)
    const { data } = ctx.getImageData(0, 0, width, height)
    const palette = quantize(data, 256)
    frames.push({ index: applyPalette(data, palette), palette })
    onProgress?.(i + 1, sources.length)
    // Let the page breathe between frames so the progress bar can paint.
    await new Promise((r) => setTimeout(r, 0))
  }

  const gif = GIFEncoder()
  for (const i of frameOrder(frames.length, options.bounce)) {
    gif.writeFrame(frames[i].index, width, height, { palette: frames[i].palette, delay })
  }
  gif.finish()
  return new Blob([gif.bytes() as BlobPart], { type: 'image/gif' })
}
