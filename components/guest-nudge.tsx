'use client'

import { MessageCircle, Smartphone } from 'lucide-react'
import { markNudged } from '@/app/actions/planning'
import { CopyButton } from '@/components/share-panel'
import { Button } from '@/components/ui/button'
import { smsHref, whatsappHref } from '@/lib/event-utils'

export function GuestNudge({
  eventId,
  guestId,
  phone,
  country,
  link,
  message,
  replied,
}: {
  eventId: string
  guestId: string
  phone: string | null
  country: string | null
  link: string
  message: string
  replied: boolean
}) {
  const nudge = () => {
    void markNudged(eventId, guestId)
  }
  return (
    <div className="flex flex-wrap items-center gap-1">
      <CopyButton text={link} label="Link" variant="ghost" />
      {!replied && (
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={nudge}
            render={<a href={whatsappHref(phone, message, country)} target="_blank" rel="noreferrer" />}
          >
            <MessageCircle aria-hidden="true" />
            WhatsApp
          </Button>
          <Button variant="outline" size="sm" onClick={nudge} render={<a href={smsHref(phone, message, country)} />}>
            <Smartphone aria-hidden="true" />
            Text
          </Button>
        </>
      )}
    </div>
  )
}
