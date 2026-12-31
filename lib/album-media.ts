// Runs in the browser. Makes the small JPEGs the album shows, so phones never
// download a 5 MB original just to fill a grid tile. The original is kept as is.

const VIEW_EDGE = 2048
const THUMB_EDGE = 540

export type Prepared = {
  kind: 'photo' | 'video'
  w: number
  h: number
  duration: number | null
  view: Blob | null
  thumb: Blob | null
}

function toJpeg(source: CanvasImageSource, sw: number, sh: number, edge: number, quality: number) {
  const scale = Math.min(1, edge / Math.max(sw, sh))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(sw * scale))
  canvas.height = Math.max(1, Math.round(sh * scale))
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
}

export function isVideo(file: File) {
  return file.type.startsWith('video/') || /\.(mov|mp4|m4v|webm|3gp)$/i.test(file.name)
}

export function looksHeic(file: File) {
  return /^image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (error) {
    // Only Safari can read iPhone HEIC photos itself. Everywhere else (Chrome on a Mac, Android),
    // decode it here, so everyone sees the photo and not a broken picture. Loaded only when needed.
    if (!looksHeic(file)) throw error
    const { heicTo } = await import('heic-to/next')
    return heicTo({ blob: file, type: 'bitmap' })
  }
}

async function preparePhoto(file: File): Promise<Prepared> {
  try {
    const bitmap = await decode(file)
    const { width: w, height: h } = bitmap
    // Small JPEGs can be shown as they are; everything else gets a lighter copy for the viewer.
    const needsView = !(file.type === 'image/jpeg' && Math.max(w, h) <= VIEW_EDGE && file.size < 1.5 * 1024 * 1024)
    const [view, thumb] = await Promise.all([
      needsView ? toJpeg(bitmap, w, h, VIEW_EDGE, 0.86) : Promise.resolve(null),
      toJpeg(bitmap, w, h, THUMB_EDGE, 0.78),
    ])
    bitmap.close()
    return { kind: 'photo', w, h, duration: null, view, thumb }
  } catch {
    // The browser can't read this file at all. Upload the original only.
    return { kind: 'photo', w: 1200, h: 1200, duration: null, view: null, thumb: null }
  }
}

function prepareVideo(file: File): Promise<Prepared> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    let done = false
    const finish = async (grab: boolean) => {
      if (done) return
      done = true
      clearTimeout(timer)
      const w = video.videoWidth || 1280
      const h = video.videoHeight || 720
      const duration = Number.isFinite(video.duration) ? video.duration : null
      let thumb: Blob | null = null
      if (grab && video.videoWidth) thumb = await toJpeg(video, w, h, 960, 0.8).catch(() => null)
      URL.revokeObjectURL(url)
      video.removeAttribute('src')
      video.load()
      resolve({ kind: 'video', w, h, duration, view: null, thumb })
    }
    // Some phones never fire "seeked" for files they can't decode. Don't hold the upload up.
    const timer = setTimeout(() => finish(!!video.videoWidth), 6000)
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.addEventListener('loadedmetadata', () => {
      const d = Number.isFinite(video.duration) ? video.duration : 1
      video.currentTime = Math.min(0.6, d / 2)
    })
    video.addEventListener('seeked', () => finish(true))
    video.addEventListener('error', () => finish(false))
    video.src = url
    video.load()
  })
}

export function prepareMedia(file: File) {
  return isVideo(file) ? prepareVideo(file) : preparePhoto(file)
}

/** Same file, same key: how the album spots a photo someone already added. Matches the server's file-name cleanup. */
export function fileKey(name: string, bytes: number) {
  const clean = name.replace(/\s+/g, ' ').trim().replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').trim().slice(-120)
  return `${clean.toLowerCase()}:${bytes}`
}

export function formatDuration(sec: number | null) {
  if (!sec || !Number.isFinite(sec)) return ''
  const s = Math.round(sec)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function formatBytes(n: number) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`
  return `${(n / 1024 / 1024 / 1024).toFixed(1)} GB`
}
