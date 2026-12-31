import { and, asc, eq, ne } from 'drizzle-orm'
import QRCode from 'qrcode'
import { Check, Download, ExternalLink, MessageCircle, Trash2 } from 'lucide-react'
import { approveItems, deleteAlbumItem, resetAlbumLink, setAlbumFlag } from '@/app/actions/album'
import { GifMaker } from '@/components/album/gif-maker'
import { PinForm } from '@/components/album/pin-form'
import { SlideshowPicker } from '@/components/album/slideshow-picker'
import { ConfirmAction } from '@/components/confirm-action'
import { CopyButton } from '@/components/share-panel'
import { Button } from '@/components/ui/button'
import { CopyMenuItem, Menu, MenuLink } from '@/components/ui/menu'
import { getOrCreateAlbum, slideshowIds, zipParts } from '@/lib/album'
import { formatBytes } from '@/lib/album-media'
import { db } from '@/lib/db'
import { albumItems } from '@/lib/db/schema'
import { whatsappHref } from '@/lib/event-utils'
import { getOrigin, getOwnedEvent, requireUser } from '@/lib/session'

export const metadata = { title: 'Party album' }

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-4 sticker">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {hint && <p className="text-sm leading-relaxed text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function Toggle({
  on,
  action,
  label,
  onText,
  offText,
}: {
  on: boolean
  action: () => Promise<void>
  label: string
  onText: string
  offText: string
}) {
  return (
    <form action={action} className="flex items-center justify-between gap-3 py-2">
      <div className="flex flex-col">
        <span className="font-medium">{label}</span>
        <span className="text-sm text-muted-foreground">{on ? onText : offText}</span>
      </div>
      <button
        type="submit"
        role="switch"
        aria-checked={on}
        aria-label={label}
        className={`relative h-8 w-14 shrink-0 rounded-full border-2 border-foreground transition-colors ${on ? 'bg-event' : 'bg-muted'}`}
      >
        <span
          className={`absolute top-0.5 size-6 rounded-full border-2 border-foreground bg-card transition-all ${on ? 'left-[1.6rem]' : 'left-0.5'}`}
        />
      </button>
    </form>
  )
}

export default async function AlbumHostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser()
  const event = await getOwnedEvent(id, user.id)
  const album = await getOrCreateAlbum(event.id, user.id)
  const [items, origin, picked] = await Promise.all([
    db
      .select()
      .from(albumItems)
      .where(and(eq(albumItems.albumId, album.id), ne(albumItems.status, 'uploading')))
      .orderBy(asc(albumItems.createdAt)),
    getOrigin(),
    slideshowIds(album.id),
  ])
  const link = `${origin}/a/${album.token}`
  const qr = await QRCode.toDataURL(link, { margin: 1, width: 360 })
  const message = `Hey! Here's the album for ${event.title} 📸 Add the pics and videos you take, and see everyone else's.\n\n${link}\nPassword: ${album.pin}`
  const pending = items.filter((i) => i.status === 'pending')
  const photos = items.filter((i) => i.kind === 'photo').length
  const videos = items.length - photos
  const totalBytes = items.reduce((n, i) => n + i.bytes, 0)
  const parts = zipParts(items)
  const flag = (f: 'enabled' | 'uploadsOpen' | 'approval', v: boolean) => setAlbumFlag.bind(null, event.id, f, v)
  const thumb = (i: (typeof items)[number]) =>
    `/api/album/${album.token}/m/${i.id}/${i.thumbPath ? 'thumb' : i.viewPath ? 'view' : 'orig'}`

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Section
          title="Album link"
          hint="Share the link and the password together. Guests add photos and videos from their phone. No app or sign-in."
        >
          <div className="truncate rounded-lg bg-muted px-3 py-2 font-mono text-xs">{link}</div>
          <div className="flex flex-wrap items-center gap-2">
            <CopyButton text={message} label="Copy link and password" variant="default" />
            <Button variant="outline" size="sm" render={<a href={`/a/${album.token}`} target="_blank" rel="noreferrer" />}>
              <ExternalLink aria-hidden="true" /> Open album
            </Button>
            <Menu label="More ways to share the album">
              <MenuLink newTab href={whatsappHref(null, message, null)}>
                <MessageCircle aria-hidden="true" /> Send on WhatsApp
              </MenuLink>
              <CopyMenuItem text={link}>Copy just the link</CopyMenuItem>
            </Menu>
          </div>
          <PinForm eventId={event.id} pin={album.pin} />
          <details className="text-sm">
            <summary className="cursor-pointer font-medium">QR code to put up at the party</summary>
            <div className="mt-3 flex flex-col items-start gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR code that opens the album" width={176} height={176} className="size-44 max-w-full rounded-lg" />
              <a href={qr} download="album-qr.png" className="underline underline-offset-4">
                Download PNG
              </a>
            </div>
          </details>
        </Section>

        <Section title="Settings">
          <div className="flex flex-col divide-y divide-foreground/10">
            <Toggle
              on={album.enabled}
              action={flag('enabled', !album.enabled)}
              label="Album link on"
              onText="Anyone with the link and password can get in."
              offText="Off. The link shows a closed note. You can still open it."
            />
            <Toggle
              on={album.uploadsOpen}
              action={flag('uploadsOpen', !album.uploadsOpen)}
              label="Guests can add photos"
              onText="Guests can upload photos and videos."
              offText="Closed. Guests can still look and download."
            />
            <Toggle
              on={album.approval}
              action={flag('approval', !album.approval)}
              label="OK new uploads first"
              onText="New guest uploads wait for you before others see them."
              offText="Off. New uploads show up for everyone right away."
            />
          </div>
          <ConfirmAction
            variant="ghost"
            size="sm"
            className="self-start"
            action={resetAlbumLink.bind(null, event.id)}
            title="Make a new link?"
            body="The old link stops working and everyone has to open the new one and type the password again. Photos stay."
            confirmLabel="Make new link"
          >
            Make a new link
          </ConfirmAction>
        </Section>
      </div>

      {(album.approval || pending.length > 0) && (
        <Section
          title={`Waiting for your OK (${pending.length})`}
          hint="Only you and the person who added them can see these until you OK them."
        >
          {pending.length ? (
            <>
              <form action={approveItems.bind(null, event.id, 'all')}>
                <Button type="submit" size="sm">
                  <Check aria-hidden="true" /> OK all {pending.length}
                </Button>
              </form>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                {pending.map((i) => (
                  <li key={i.id} className="flex flex-col overflow-hidden rounded-xl bg-card sticker-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb(i)} alt="" loading="lazy" className="aspect-square w-full bg-muted object-cover" />
                    <div className="flex flex-col gap-1 p-1.5">
                      <span className="truncate text-xs text-muted-foreground">
                        {i.kind === 'video' ? 'Video' : 'Photo'} · {i.uploaderName || 'Guest'}
                      </span>
                      <div className="flex gap-1">
                        <form action={approveItems.bind(null, event.id, [i.id])} className="flex-1">
                          <Button type="submit" size="sm" className="w-full">
                            OK
                          </Button>
                        </form>
                        <ConfirmAction
                          variant="ghost"
                          size="sm"
                          aria-label="Remove"
                          action={deleteAlbumItem.bind(null, event.id, i.id)}
                          title="Remove this upload?"
                          body="It's deleted for good."
                          confirmLabel="Remove"
                        >
                          <Trash2 aria-hidden="true" />
                        </ConfirmAction>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Nothing waiting.</p>
          )}
        </Section>
      )}

      <Section
        title="TV slideshow"
        hint="A photos-only slideshow for the TV, to run before, between or after the games. Pick favorites from the album or add new ones."
      >
        <SlideshowPicker
          eventId={event.id}
          token={album.token}
          hostName={user.name ?? ''}
          photos={items.filter((i) => i.kind === 'photo').map((i) => ({ id: i.id, thumb: thumb(i), name: i.fileName, bytes: i.bytes }))}
          picked={picked}
        />
      </Section>

      <Section
        title="Make a GIF"
        hint="Turn a few album photos into a looping GIF for the group chat or a status. It's made on this device, so nothing extra gets uploaded."
      >
        <GifMaker
          defaultCaption={event.title}
          photos={items
            // Browsers can't draw HEIC originals, so those need their resized JPEG copy.
            .filter((i) => i.kind === 'photo' && (i.viewPath || /^image\/(jpeg|png|webp|gif)$/.test(i.contentType)))
            .map((i) => ({
              id: i.id,
              thumb: thumb(i),
              view: `/api/album/${album.token}/m/${i.id}/${i.viewPath ? 'view' : 'orig'}`,
            }))}
        />
      </Section>

      <Section
        title="Download everything"
        hint="Every original photo and video, full quality, in a zip. To fix or remove a single one, open the album and tap it."
      >
        <p className="text-sm font-medium">
          {photos} {photos === 1 ? 'photo' : 'photos'} · {videos} {videos === 1 ? 'video' : 'videos'}
          {items.length > 0 && ` · ${formatBytes(totalBytes)}`}
        </p>
        {items.length ? (
          <div className="flex flex-wrap gap-2">
            {parts.map((p, i) => (
              <Button
                key={i}
                size="sm"
                variant={i === 0 ? 'default' : 'outline'}
                render={<a href={`/events/${event.id}/album/download${parts.length > 1 ? `?part=${i + 1}` : ''}`} />}
              >
                <Download aria-hidden="true" />
                {parts.length > 1 ? `Part ${i + 1} of ${parts.length} (${formatBytes(p.reduce((n, x) => n + x.bytes, 0))})` : 'Download zip'}
              </Button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nothing yet. Photos show up here as guests add them.</p>
        )}
        {parts.length > 1 && (
          <p className="text-xs text-muted-foreground">Big albums come in parts so each download finishes. Best on a computer with Wi-Fi.</p>
        )}
      </Section>
    </div>
  )
}
