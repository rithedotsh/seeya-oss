'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Download, Flag, Pencil, Play, Share, X } from 'lucide-react'
import type { AlbumMedia } from '@/lib/album'
import { cn } from '@/lib/utils'

type Props = {
  items: AlbumMedia[]
  index: number
  onIndex: (i: number) => void
  onClose: () => void
  onEdit: (item: AlbumMedia) => void
}

const near = (i: number, current: number) => Math.abs(i - current) <= 2

/**
 * Full-screen viewer. Swiping uses the browser's own scroll snapping, so it
 * moves at the phone's native speed. Pinch or double-tap zooms a photo, and
 * dragging down closes the viewer.
 */
export function AlbumViewer({ items, index, onIndex, onClose, onEdit }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const [chrome, setChrome] = useState(true)
  const [zoomed, setZoomed] = useState(false)
  const [drag, setDrag] = useState(0)
  const indexRef = useRef(index)
  indexRef.current = index
  const item = items[index]

  // Jump to the opened photo before the first paint, without animating across the album.
  useLayoutEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = index * el.clientWidth
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the same photo in view when the phone rotates.
  useEffect(() => {
    const onResize = () => {
      const el = scroller.current
      if (el) el.scrollLeft = indexRef.current * el.clientWidth
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const onScroll = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== indexRef.current && i >= 0 && i < items.length) onIndex(i)
  }, [items.length, onIndex])

  const go = useCallback(
    (step: number) => {
      const el = scroller.current
      const next = indexRef.current + step
      if (!el || next < 0 || next >= items.length) return
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
    },
    [items.length],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Escape') onClose()
    }
    // Stops iOS from zooming the whole page when someone pinches a photo.
    const noGesture = (e: Event) => e.preventDefault()
    window.addEventListener('keydown', onKey)
    document.addEventListener('gesturestart', noGesture)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('gesturestart', noGesture)
      document.body.style.overflow = overflow
    }
  }, [go, onClose])

  // Pause a video once it's swiped away.
  useEffect(() => {
    scroller.current?.querySelectorAll('video').forEach((v) => {
      if (Number(v.dataset.index) !== index) v.pause()
    })
    setZoomed(false)
  }, [index])

  if (!item) return null
  const fade = Math.max(0, 1 - drag / 400)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-50 select-none"
      style={{ backgroundColor: `rgba(0,0,0,${fade})` }}
    >
      <div
        ref={scroller}
        onScroll={onScroll}
        className={cn(
          'flex h-full w-full snap-x snap-mandatory overflow-y-hidden overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          zoomed || drag ? 'overflow-x-hidden' : 'overflow-x-auto',
        )}
        style={{ transform: drag ? `translateY(${drag}px) scale(${1 - drag / 2000})` : undefined }}
      >
        {items.map((m, i) => (
          <div
            key={m.id}
            className="relative flex h-full w-full shrink-0 snap-center snap-always items-center justify-center overflow-hidden"
          >
            {near(i, index) &&
              (m.kind === 'video' ? (
                <VideoSlide item={m} index={i} active={i === index} onTap={() => setChrome((c) => !c)} onDrag={setDrag} onClose={onClose} />
              ) : (
                <PhotoSlide
                  item={m}
                  active={i === index}
                  onTap={() => setChrome((c) => !c)}
                  onZoom={setZoomed}
                  onDrag={setDrag}
                  onClose={onClose}
                />
              ))}
          </div>
        ))}
      </div>

      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-black/70 to-transparent px-3 pt-safe-3 pb-8 text-white transition-opacity duration-200',
          chrome && !drag ? 'opacity-100' : 'opacity-0',
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="pointer-events-auto flex size-11 items-center justify-center rounded-full bg-black/30 backdrop-blur"
        >
          <X className="size-6" />
        </button>
        <span className="flex-1 text-center text-sm font-semibold tabular-nums">
          {index + 1} / {items.length}
        </span>
        <SaveButton item={item} />
        {!item.canEdit && !item.pending && <ReportButton key={item.id} item={item} />}
        {item.canEdit && (
          <button
            type="button"
            onClick={() => onEdit(item)}
            aria-label="Edit or remove"
            className="pointer-events-auto flex size-11 items-center justify-center rounded-full bg-black/30 backdrop-blur"
          >
            <Pencil className="size-5" />
          </button>
        )}
      </div>

      {(item.name || item.caption || item.pending) && (
        <div
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-4 pt-12 pb-safe-5 text-white transition-opacity duration-200',
            chrome && !drag ? 'opacity-100' : 'opacity-0',
            item.kind === 'video' && 'pb-safe-20',
          )}
        >
          {item.pending && (
            <span className="mb-1.5 inline-block rounded-full bg-amber-300 px-2.5 py-0.5 text-xs font-bold text-black">
              Waiting for the host to OK it
            </span>
          )}
          {item.caption && <p className="text-[15px] leading-snug font-medium">{item.caption}</p>}
          {item.name && <p className="text-xs text-white/75">Added by {item.name}</p>}
        </div>
      )}

      <button
        type="button"
        onClick={() => go(-1)}
        aria-label="Previous"
        className={cn(
          'absolute top-1/2 left-3 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 sm:flex',
          (index === 0 || !chrome) && 'sm:hidden',
        )}
      >
        <ChevronLeft className="size-7" />
      </button>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label="Next"
        className={cn(
          'absolute top-1/2 right-3 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 sm:flex',
          (index === items.length - 1 || !chrome) && 'sm:hidden',
        )}
      >
        <ChevronRight className="size-7" />
      </button>
    </div>
  )
}

const REASONS: [string, string][] = [
  ['sexual', 'Nudity or sexual'],
  ['child', 'Harm to a child'],
  ['violence', 'Violence or hate'],
  ['spam', 'Spam or scam'],
  ['other', 'Something else'],
]

/** Lets a guest flag something that shouldn't be in the album. The host is told right away. */
function ReportButton({ item }: { item: AlbumMedia }) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const url = `${item.view.split('/m/')[0]}/item/${item.id}/report`
  async function send(reason: string) {
    setState('sending')
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reason }),
    }).catch(() => null)
    setState(res?.ok ? 'done' : 'error')
    setOpen(false)
  }
  const cls = 'pointer-events-auto flex size-11 items-center justify-center rounded-full bg-black/30 backdrop-blur'
  if (state === 'done')
    return (
      <span className={cls} aria-label="Reported. The host has been told.">
        <Check className="size-5" />
      </span>
    )
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Report" className={cls} disabled={state === 'sending'}>
        <Flag className="size-5" />
      </button>
      {open && (
        <div className="pointer-events-auto absolute top-12 right-0 z-10 w-52 rounded-xl bg-white p-1.5 text-sm text-black shadow-xl">
          <p className="px-2.5 pt-1 pb-1.5 text-xs font-semibold text-black/60">Report this to the host</p>
          {REASONS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => send(value)}
              className="block w-full rounded-lg px-2.5 py-2 text-left hover:bg-black/5"
            >
              {label}
            </button>
          ))}
          {state === 'error' && <p className="px-2.5 py-1 text-xs text-red-600">That didn’t go through. Try again.</p>}
        </div>
      )}
    </div>
  )
}

/** On phones, "Save" opens the share sheet so the photo can go straight to the camera roll. */
function SaveButton({ item }: { item: AlbumMedia }) {
  const [busy, setBusy] = useState(false)
  const [canShare, setCanShare] = useState(false)
  useEffect(() => {
    const probe = new File([''], 'x.jpg', { type: 'image/jpeg' })
    setCanShare(
      typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [probe] }) &&
        window.matchMedia('(pointer: coarse)').matches,
    )
  }, [])

  const cls =
    'pointer-events-auto flex size-11 items-center justify-center rounded-full bg-black/30 backdrop-blur disabled:opacity-60'
  if (!canShare)
    return (
      <a href={item.download} download aria-label="Download" className={cls}>
        <Download className="size-5" />
      </a>
    )

  return (
    <button
      type="button"
      aria-label="Save or share"
      disabled={busy}
      className={cls}
      onClick={async () => {
        setBusy(true)
        try {
          const res = await fetch(item.download)
          const blob = await res.blob()
          const name =
            decodeURIComponent(res.headers.get('content-disposition')?.match(/filename\*=UTF-8''(.+)$/)?.[1] ?? '') ||
            (item.kind === 'video' ? 'party-video.mp4' : 'party-photo.jpg')
          const file = new File([blob], name, { type: blob.type })
          if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] })
          else window.location.href = item.download
        } catch {
          // Closing the share sheet lands here too; nothing to report.
        }
        setBusy(false)
      }}
    >
      {busy ? <span className="size-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Share className="size-5" />}
    </button>
  )
}

type Gesture = {
  mode: 'none' | 'pinch' | 'pan' | 'drag' | 'swipe'
  x: number
  y: number
  dist: number
  scale: number
  tx: number
  ty: number
  startY: number
  moved: boolean
}

/** Drag-down-to-close for any slide. Returns touch handlers and whether a drag is running. */
function useDragToClose(onDrag: (y: number) => void, onClose: () => void, enabled: boolean) {
  const g = useRef({ x: 0, y: 0, mode: 'none' as 'none' | 'drag' | 'swipe', dy: 0 })
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1) return void (g.current.mode = 'swipe')
      g.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, mode: 'none', dy: 0 }
    }
    const move = (e: TouchEvent) => {
      const s = g.current
      if (e.touches.length !== 1 || s.mode === 'swipe') return
      const dx = e.touches[0].clientX - s.x
      const dy = e.touches[0].clientY - s.y
      if (s.mode === 'none') {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
        s.mode = dy > 0 && Math.abs(dy) > Math.abs(dx) ? 'drag' : 'swipe'
      }
      if (s.mode === 'drag') {
        e.preventDefault()
        s.dy = Math.max(0, dy)
        onDrag(s.dy)
      }
    }
    const end = () => {
      const s = g.current
      if (s.mode === 'drag') {
        if (s.dy > 110) onClose()
        onDrag(0)
      }
      s.mode = 'none'
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
    }
  }, [enabled, onDrag, onClose])
  return ref
}

function PhotoSlide({
  item,
  active,
  onTap,
  onZoom,
  onDrag,
  onClose,
}: {
  item: AlbumMedia
  active: boolean
  onTap: () => void
  onZoom: (z: boolean) => void
  onDrag: (y: number) => void
  onClose: () => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [view, setView] = useState({ scale: 1, tx: 0, ty: 0 })
  const viewRef = useRef(view)
  viewRef.current = view
  const g = useRef<Gesture>({ mode: 'none', x: 0, y: 0, dist: 0, scale: 1, tx: 0, ty: 0, startY: 0, moved: false })
  const lastTap = useRef(0)
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tapRef = useRef(onTap)
  tapRef.current = onTap
  const dragRef = useRef({ onDrag, onClose })
  dragRef.current = { onDrag, onClose }

  const apply = useCallback(
    (next: { scale: number; tx: number; ty: number }) => {
      const el = wrap.current
      const scale = Math.min(5, Math.max(1, next.scale))
      // Keep the photo from being dragged off screen.
      const maxX = el ? (el.clientWidth * (scale - 1)) / 2 : 0
      const maxY = el ? (el.clientHeight * (scale - 1)) / 2 : 0
      const v = scale === 1 ? { scale: 1, tx: 0, ty: 0 } : { scale, tx: Math.max(-maxX, Math.min(maxX, next.tx)), ty: Math.max(-maxY, Math.min(maxY, next.ty)) }
      setView(v)
      onZoom(v.scale > 1.01)
    },
    [onZoom],
  )

  useEffect(() => {
    if (!active) setView({ scale: 1, tx: 0, ty: 0 })
  }, [active])

  const zoomAt = useCallback(
    (clientX: number, clientY: number) => {
      const el = wrap.current
      if (!el) return
      if (viewRef.current.scale > 1.01) return apply({ scale: 1, tx: 0, ty: 0 })
      const r = el.getBoundingClientRect()
      const s = 2.5
      apply({ scale: s, tx: (r.width / 2 - (clientX - r.left)) * (s - 1), ty: (r.height / 2 - (clientY - r.top)) * (s - 1) })
    },
    [apply],
  )

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const start = (e: TouchEvent) => {
      const v = viewRef.current
      const s = g.current
      s.moved = false
      if (e.touches.length === 2) {
        Object.assign(s, { mode: 'pinch', dist: dist(e.touches), scale: v.scale, tx: v.tx, ty: v.ty })
      } else if (e.touches.length === 1) {
        Object.assign(s, {
          mode: v.scale > 1.01 ? 'pan' : 'none',
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          startY: e.touches[0].clientY,
          tx: v.tx,
          ty: v.ty,
        })
      }
    }
    const move = (e: TouchEvent) => {
      const s = g.current
      if (s.mode === 'pinch' && e.touches.length === 2) {
        e.preventDefault()
        s.moved = true
        const ratio = dist(e.touches) / s.dist
        apply({ scale: s.scale * ratio, tx: s.tx * ratio, ty: s.ty * ratio })
        return
      }
      if (e.touches.length !== 1) return
      const dx = e.touches[0].clientX - s.x
      const dy = e.touches[0].clientY - s.y
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) s.moved = true
      if (s.mode === 'pan') {
        e.preventDefault()
        apply({ scale: viewRef.current.scale, tx: s.tx + dx, ty: s.ty + dy })
        return
      }
      if (s.mode === 'none' && s.moved) s.mode = dy > 0 && Math.abs(dy) > Math.abs(dx) ? 'drag' : 'swipe'
      if (s.mode === 'drag') {
        e.preventDefault()
        dragRef.current.onDrag(Math.max(0, dy))
      }
    }
    const end = (e: TouchEvent) => {
      const s = g.current
      if (s.mode === 'drag') {
        const dy = (e.changedTouches[0]?.clientY ?? s.startY) - s.startY
        if (dy > 110) dragRef.current.onClose()
        dragRef.current.onDrag(0)
      }
      if (s.mode === 'pinch' && e.touches.length === 1) {
        // One finger lifted mid-pinch: carry on as a pan from here.
        const v = viewRef.current
        Object.assign(s, { mode: v.scale > 1.01 ? 'pan' : 'none', x: e.touches[0].clientX, y: e.touches[0].clientY, tx: v.tx, ty: v.ty })
        return
      }
      if (e.touches.length === 0 && !s.moved && s.mode !== 'pinch') {
        const now = Date.now()
        const t = e.changedTouches[0]
        if (now - lastTap.current < 300) {
          if (tapTimer.current) clearTimeout(tapTimer.current)
          lastTap.current = 0
          zoomAt(t.clientX, t.clientY)
        } else {
          lastTap.current = now
          tapTimer.current = setTimeout(() => tapRef.current(), 300)
        }
        e.preventDefault()
      }
      if (e.touches.length === 0) s.mode = 'none'
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end, { passive: false })
    el.addEventListener('touchcancel', end, { passive: false })
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
    }
  }, [apply, zoomAt])

  const zoomed = view.scale > 1.01
  return (
    <div
      ref={wrap}
      className="flex h-full w-full items-center justify-center"
      onClick={(e) => {
        // Mouse clicks only; touches are handled above.
        if ((e.nativeEvent as PointerEvent).pointerType === 'touch') return
        if (e.detail === 1) tapTimer.current = setTimeout(() => tapRef.current(), 250)
      }}
      onDoubleClick={(e) => {
        if (tapTimer.current) clearTimeout(tapTimer.current)
        zoomAt(e.clientX, e.clientY)
      }}
    >
      {/* The small grid copy shows straight away while the sharp one loads on top. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.view}
        alt={item.caption || `Photo from ${item.name || 'a guest'}`}
        draggable={false}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={cn('max-h-full max-w-full object-contain', !zoomed && 'transition-transform duration-200')}
        style={{
          transform: `translate3d(${view.tx}px, ${view.ty}px, 0) scale(${view.scale})`,
          backgroundImage: !loaded && item.thumb ? `url(${item.thumb})` : undefined,
          backgroundSize: 'contain',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center',
          aspectRatio: `${item.w} / ${item.h}`,
          width: item.w >= item.h ? '100%' : undefined,
          height: item.h > item.w ? '100%' : undefined,
        }}
      />
      {!loaded && (
        <span className="absolute size-8 animate-spin rounded-full border-3 border-white/70 border-t-transparent" aria-hidden="true" />
      )}
    </div>
  )
}

function VideoSlide({
  item,
  index,
  active,
  onTap,
  onDrag,
  onClose,
}: {
  item: AlbumMedia
  index: number
  active: boolean
  onTap: () => void
  onDrag: (y: number) => void
  onClose: () => void
}) {
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const dragArea = useDragToClose(onDrag, onClose, !started)

  useEffect(() => {
    if (!active) setStarted(false)
  }, [active])

  if (!started)
    return (
      <div ref={dragArea} className="relative flex h-full w-full items-center justify-center" onClick={onTap}>
        {item.thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumb}
            alt=""
            draggable={false}
            className="max-h-full max-w-full object-contain"
            style={{ aspectRatio: `${item.w} / ${item.h}`, width: item.w >= item.h ? '100%' : undefined, height: item.h > item.w ? '100%' : undefined }}
          />
        ) : (
          <div className="aspect-video w-full bg-white/10" />
        )}
        <button
          type="button"
          aria-label="Play video"
          onClick={(e) => {
            e.stopPropagation()
            setStarted(true)
          }}
          className="absolute flex size-20 items-center justify-center rounded-full bg-white/90 text-black shadow-lg active:scale-95"
        >
          <Play className="ml-1 size-9 fill-current" />
        </button>
      </div>
    )

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4 pt-safe-16 pb-safe-4">
      <video
        ref={video}
        data-index={index}
        src={item.view}
        poster={item.thumb || undefined}
        controls
        autoPlay
        playsInline
        preload="auto"
        onError={() => setFailed(true)}
        className="max-h-full w-full rounded-lg bg-black object-contain"
      />
      {failed && (
        <p className="max-w-xs text-center text-sm text-white/85">
          This video won&apos;t play in this browser. Tap the download button up top to watch it.
        </p>
      )}
    </div>
  )
}
