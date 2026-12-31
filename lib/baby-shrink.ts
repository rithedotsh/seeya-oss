const MAX_EDGE = 1600

// Re-encodes the photo in the browser: smaller uploads, and the JPEG drops EXIF (dates, GPS).
export async function shrinkPhoto(file: File): Promise<{ blob: Blob; w: number; h: number }> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
    const w = Math.round(bitmap.width * scale)
    const h = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85))
    if (blob) return { blob, w, h }
  } catch {
    // Fall through and upload the original when the browser can't decode it.
  }
  return { blob: file, w: 1200, h: 1200 }
}
