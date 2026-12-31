'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { upload as blobUpload } from '@vercel/blob/client'
import type { AlbumMedia } from '@/lib/album'
import { fileKey, prepareMedia, type Prepared } from '@/lib/album-media'

export type UploadJob = {
  key: string
  file: File
  preview: string | null
  progress: number
  state: 'waiting' | 'uploading' | 'done' | 'failed'
  error?: string
  /** Failed because the connection went away, so it starts again by itself when it's back. */
  offline?: boolean
}

type Plan = {
  id: string
  mode: 'local' | 'blob' | 's3'
  /** S3 only: a signed URL to PUT each file to. */
  urls?: { orig: string; view: string | null; thumb: string | null }
  orig: string
  view: string | null
  thumb: string | null
  contentType: string
}

const PARALLEL = 2
// An upload that makes no progress for this long is cancelled and started again. Phones drop
// connections when the screen locks or the signal changes, and a dropped request can hang forever.
const STALL_MS = 45_000
// Waits between tries, in seconds. Covers about a minute and a half of lost signal (a lift, a
// tunnel, switching from Wi-Fi to mobile data) before a file is shown as failed with Retry.
const BACKOFF = [2, 5, 10, 20, 40]
const TRIES = BACKOFF.length + 1
// While the phone says it's offline, wait this long for it to come back before using up a try.
const OFFLINE_WAIT_MS = 5 * 60_000
// Making the small copies can hang on some formats. After this, upload the original on its own.
const PREPARE_MS = 20_000

class Stalled extends Error {}

/** PUTs a file with progress: to this server (local disk) or to a signed S3 URL. */
function putXhr(
  url: string,
  body: Blob,
  contentType: string | null,
  onProgress: (f: number) => void,
  signal: AbortSignal,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    if (contentType) xhr.setRequestHeader('Content-Type', contentType)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total)
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error('Upload failed')))
    xhr.onerror = () => reject(new Error('Upload failed'))
    xhr.onabort = () => reject(new Stalled('Upload stalled'))
    signal.addEventListener('abort', () => xhr.abort(), { once: true })
    xhr.send(body)
  })
}

async function send(
  token: string,
  plan: Plan,
  pathname: string,
  body: Blob,
  type: string,
  onProgress: (f: number) => void,
  signal: AbortSignal,
) {
  if (plan.mode === 'local')
    return putXhr(`/api/album/${token}/local?id=${plan.id}&path=${encodeURIComponent(pathname)}`, body, null, onProgress, signal)
  if (plan.mode === 's3') {
    const url = pathname === plan.orig ? plan.urls?.orig : pathname === plan.view ? plan.urls?.view : plan.urls?.thumb
    if (!url) throw new Error('Upload not allowed.')
    return putXhr(url, body, type, onProgress, signal)
  }
  await blobUpload(pathname, body, {
    access: 'private',
    handleUploadUrl: `/api/album/${token}/blob`,
    clientPayload: plan.id,
    contentType: type,
    multipart: body.size > 20 * 1024 * 1024,
    onUploadProgress: (e) => onProgress(e.percentage / 100),
    abortSignal: signal,
  })
}

async function postJson(url: string, body: unknown, signal: AbortSignal) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  }).catch(() => null)
  if (signal.aborted) throw new Stalled('Upload stalled')
  const data = res ? await res.json().catch(() => ({})) : {}
  if (!res?.ok) throw new Error(data.error ?? 'No connection. Try again.')
  return data
}

function prepareWithTimeout(file: File): Promise<Prepared> {
  const fallback: Prepared = { kind: 'photo', w: 1200, h: 1200, duration: null, view: null, thumb: null }
  return Promise.race([
    prepareMedia(file),
    new Promise<Prepared>((resolve) => setTimeout(() => resolve(fallback), PREPARE_MS)),
  ])
}

/** Resolves after `ms`, or sooner once the phone is back online. */
function pause(ms: number) {
  return new Promise<void>((resolve) => {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false
    const done = () => {
      clearTimeout(t)
      window.removeEventListener('online', done)
      // Give the new connection a moment to settle.
      setTimeout(resolve, 1000)
    }
    const t = setTimeout(done, offline ? OFFLINE_WAIT_MS : ms)
    if (offline) window.addEventListener('online', done)
  })
}

/** Aborts the signal when touch() hasn't been called for STALL_MS. */
function watchdog() {
  const ctrl = new AbortController()
  let timer = setTimeout(() => ctrl.abort(), STALL_MS)
  return {
    signal: ctrl.signal,
    touch() {
      clearTimeout(timer)
      timer = setTimeout(() => ctrl.abort(), STALL_MS)
    },
    stop() {
      clearTimeout(timer)
    },
  }
}

/** Uploads files two at a time, with progress, and hands each finished item back to the album. */
export function useUploader(token: string, onDone: (item: AlbumMedia) => void) {
  const [jobs, setJobs] = useState<UploadJob[]>([])
  const running = useRef(0)
  const queue = useRef<UploadJob[]>([])
  const nameRef = useRef('')
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  const patch = useCallback((key: string, p: Partial<UploadJob>) => {
    setJobs((list) => list.map((j) => (j.key === key ? { ...j, ...p } : j)))
  }, [])

  const run = useCallback(
    async (job: UploadJob) => {
      patch(job.key, { state: 'uploading', progress: 0.02 })
      let prepared: Prepared
      try {
        prepared = await prepareWithTimeout(job.file)
      } catch {
        prepared = { kind: 'photo', w: 1200, h: 1200, duration: null, view: null, thumb: null }
      }
      if (prepared.thumb) patch(job.key, { preview: URL.createObjectURL(prepared.thumb) })
      // The original is most of the bytes, so it drives the progress bar.
      const extras = (prepared.view?.size ?? 0) + (prepared.thumb?.size ?? 0)
      const total = job.file.size + extras || 1

      for (let attempt = 1; attempt <= TRIES; attempt++) {
        const dog = watchdog()
        try {
          const plan: Plan = await postJson(
            `/api/album/${token}/prepare`,
            {
              fileName: job.file.name,
              contentType: job.file.type,
              bytes: job.file.size,
              name: nameRef.current,
              view: !!prepared.view,
              thumb: !!prepared.thumb,
            },
            dog.signal,
          )
          dog.touch()
          let sentExtras = 0
          if (prepared.thumb && plan.thumb) {
            await send(token, plan, plan.thumb, prepared.thumb, 'image/jpeg', dog.touch, dog.signal)
            sentExtras += prepared.thumb.size
            dog.touch()
          }
          if (prepared.view && plan.view) {
            await send(token, plan, plan.view, prepared.view, 'image/jpeg', dog.touch, dog.signal)
            sentExtras += prepared.view.size
            dog.touch()
          }
          patch(job.key, { progress: Math.max(0.05, sentExtras / total) })
          let last = 0
          await send(
            token,
            plan,
            plan.orig,
            job.file,
            plan.contentType,
            (f) => {
              // Only real progress keeps the watchdog happy.
              if (f > last) dog.touch()
              last = f
              // Moving again, so drop any "trying again" note.
              patch(job.key, { progress: Math.min(0.98, (sentExtras + f * job.file.size) / total), error: undefined })
            },
            dog.signal,
          )
          dog.touch()
          const { item } = await postJson(
            `/api/album/${token}/finish`,
            { id: plan.id, w: prepared.w, h: prepared.h, duration: prepared.duration },
            dog.signal,
          )
          dog.stop()
          patch(job.key, { state: 'done', progress: 1, error: undefined })
          doneRef.current(item)
          return
        } catch (error) {
          dog.stop()
          const stalled = dog.signal.aborted || error instanceof Stalled
          // A refusal from the server (too big, uploads closed) won't change on a retry.
          const retryable = stalled || (error instanceof Error && /connection|failed|network|fetch/i.test(error.message))
          if (attempt < TRIES && retryable) {
            patch(job.key, {
              progress: 0.02,
              error: navigator.onLine === false ? 'No signal. Waiting for it to come back…' : 'Slow connection. Trying again…',
            })
            await pause(BACKOFF[attempt - 1] * 1000)
            continue
          }
          patch(job.key, {
            state: 'failed',
            offline: retryable,
            error: retryable
              ? 'Lost the connection. It carries on when you’re back online, or tap Retry.'
              : error instanceof Error
                ? error.message
                : 'Upload failed',
          })
          return
        }
      }
    },
    [patch, token],
  )

  const pump = useCallback(() => {
    while (running.current < PARALLEL && queue.current.length) {
      const job = queue.current.shift()!
      running.current++
      run(job).finally(() => {
        running.current--
        pump()
      })
    }
  }, [run])

  const add = useCallback(
    (files: File[], name: string) => {
      nameRef.current = name
      const fresh = files.map<UploadJob>((file) => ({
        key: `${Date.now()}-${Math.random()}`,
        file,
        preview: null,
        progress: 0,
        state: 'waiting',
      }))
      queue.current.push(...fresh)
      // Picking a file again replaces its failed try.
      const again = new Set(fresh.map((j) => fileKey(j.file.name, j.file.size)))
      setJobs((list) => [
        ...list.filter((j) => j.state !== 'done' && !(j.state === 'failed' && again.has(fileKey(j.file.name, j.file.size)))),
        ...fresh,
      ])
      pump()
    },
    [pump],
  )

  const jobsRef = useRef(jobs)
  jobsRef.current = jobs

  /** Starts failed uploads again: one by key, all of them, or just the ones that lost signal. */
  const restart = useCallback(
    (pick: (j: UploadJob) => boolean) => {
      const again = jobsRef.current.filter((j) => j.state === 'failed' && pick(j))
      if (!again.length) return
      const keys = new Set(again.map((j) => j.key))
      // Mark them first so a second call before the next render doesn't queue them twice.
      jobsRef.current = jobsRef.current.map((j) => (keys.has(j.key) ? { ...j, state: 'waiting' } : j))
      setJobs((list) =>
        list.map((j) => (keys.has(j.key) ? { ...j, state: 'waiting', error: undefined, offline: false, progress: 0 } : j)),
      )
      queue.current.push(...again)
      pump()
    },
    [pump],
  )
  const retry = useCallback((key: string) => restart((j) => j.key === key), [restart])
  const retryAll = useCallback((onlyOffline = false) => restart((j) => !onlyOffline || !!j.offline), [restart])

  // When the signal comes back, or the guest comes back to the page, pick up where it stopped.
  useEffect(() => {
    const resume = () => document.visibilityState === 'visible' && navigator.onLine !== false && retryAll(true)
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [retryAll])

  const clear = useCallback(() => setJobs((list) => list.filter((j) => j.state === 'uploading' || j.state === 'waiting')), [])

  const busy = jobs.some((j) => j.state === 'uploading' || j.state === 'waiting')

  // Leaving mid-upload loses the rest, so ask first.
  useEffect(() => {
    if (!busy) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  // Phones pause uploads when the screen turns off, so keep it on while files are going up.
  useEffect(() => {
    if (!busy || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let stopped = false
    const take = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (stopped) l.release().catch(() => {})
          else lock = l
        })
        .catch(() => {})
    }
    take()
    // The lock is dropped whenever the page is hidden; take it again on return.
    document.addEventListener('visibilitychange', take)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', take)
      lock?.release().catch(() => {})
    }
  }, [busy])

  return { jobs, add, retry, retryAll, clear, busy }
}
