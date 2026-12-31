'use client'

import { useRef, useState } from 'react'
import { Check, ImagePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { shrinkPhoto } from '@/lib/baby-shrink'

export function BabyUploadForm({ token }: { token: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState<string | null>(null)

  function pick(f: File | null) {
    setError('')
    setFile(f)
    if (preview) URL.revokeObjectURL(preview)
    setPreview(f ? URL.createObjectURL(f) : null)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Add your name first.')
    if (!file) return setError('Choose your baby photo.')
    setBusy(true)
    setError('')
    const { blob, w, h } = await shrinkPhoto(file)
    const body = new FormData()
    body.append('name', name)
    body.append('file', blob, 'baby.jpg')
    body.append('w', String(w))
    body.append('h', String(h))
    const res = await fetch(`/api/baby/${token}`, { method: 'POST', body }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : {}
    setBusy(false)
    if (!res?.ok) return setError(data.error ?? 'Upload failed. Check your connection and try again.')
    setSent(name.trim())
    pick(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  if (sent)
    return (
      <div className="flex flex-col items-center gap-3 text-center animate-pop-in">
        <span className="flex size-14 items-center justify-center rounded-full bg-pop text-primary-foreground sticker-sm">
          <Check className="size-7" aria-hidden="true" />
        </span>
        <h2 className="font-display text-2xl font-extrabold">Got it!</h2>
        <p className="text-sm text-muted-foreground">
          {sent}&apos;s photo is safe with the host. Keep it a secret until the party!
        </p>
        <Button
          onClick={() => {
            setSent(null)
            setName('')
          }}
        >
          Add another adult
        </Button>
      </div>
    )

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="baby-name">Whose photo is this?</Label>
        <Input
          id="baby-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Their name, as friends know them"
          maxLength={60}
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Baby photo</span>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-foreground/40 bg-card p-4 text-center hover:bg-secondary">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Your chosen photo" className="max-h-72 rounded-xl object-contain" />
          ) : (
            <>
              <ImagePlus className="size-8" aria-hidden="true" />
              <span className="font-bold">Tap to choose a photo</span>
              <span className="text-xs text-muted-foreground">Under 5 years old is ideal</span>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => pick(e.target.files?.[0] ?? null)}
          />
        </label>
        {preview && <span className="text-center text-xs text-muted-foreground">Tap the photo to change it</span>}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? 'Uploading…' : 'Upload photo'}
      </Button>
    </form>
  )
}
