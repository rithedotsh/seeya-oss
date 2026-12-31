'use client'

import { useCallback } from 'react'
import { seenByHost, sendHostChat } from '@/app/actions/chat'
import { ChatThread } from '@/components/chat-thread'
import type { ChatItem } from '@/lib/chat'

/** The host's side of one guest's private chat. */
export function GuestChat({
  eventId,
  rsvpId,
  name,
  items,
  maxLength,
  readOnly,
}: {
  eventId: string
  rsvpId: string
  name: string
  items: ChatItem[]
  maxLength: number
  readOnly?: string
}) {
  const send = useCallback((formData: FormData) => sendHostChat(eventId, rsvpId, formData), [eventId, rsvpId])
  const seen = useCallback((lastId: string) => seenByHost(eventId, rsvpId, lastId), [eventId, rsvpId])
  return (
    <ChatThread
      initial={items}
      me="host"
      other={name}
      pollUrl={`/events/${eventId}/chat/${rsvpId}/live`}
      send={send}
      onSeen={seen}
      maxLength={maxLength}
      empty={`No messages with ${name} yet.`}
      readOnly={readOnly}
    />
  )
}
