import type { EventRow } from '@/lib/db/schema'
import { formatTime, zoneLabel } from '@/lib/event-utils'

export type MessageKind = 'tomorrow' | 'today' | 'update' | 'thanks'

export const MESSAGE_KINDS: { value: MessageKind; label: string; hint: string }[] = [
  { value: 'tomorrow', label: 'Day before', hint: 'Time, address and a warm see-you-tomorrow.' },
  { value: 'today', label: 'Day of', hint: 'The morning-of ping, so nobody gets lost.' },
  { value: 'update', label: 'Live update', hint: 'Whatever just changed, pushed to everyone.' },
  { value: 'thanks', label: 'Thank you', hint: 'Personal thank-yous, with their gift remembered.' },
]

export function messageTemplates(event: EventRow, link: string): Record<MessageKind, string> {
  const time = `${formatTime(event.startsAt, event.timezone, event.country)} ${zoneLabel(event.startsAt, event.timezone, event.country)}`
  const place = event.address || event.locationName
  const where = place ? ` We're at ${place}.` : ''
  return {
    tomorrow: `{hi} Quick reminder: ${event.title} is tomorrow at ${time}.${where} Can't wait to see you! Details: ${link}`,
    today: `{hi} Today's the day! ${event.title} starts at ${time}.${where} Running late or can't find us? Just reply here. ${link}`,
    update: `{hi} Quick update about ${event.title}: ${event.announcement ?? ''} Details: ${link}`,
    thanks: `{hi} Thank you so much for coming to ${event.title}.{gift} It wouldn't have been the same without you. ${link}`,
  }
}

export function fillMessage(template: string, firstName: string | null, gift: string | null) {
  return template
    .replace('{hi}', firstName ? `Hi ${firstName}!` : 'Hi everyone!')
    .replace('{gift}', gift ? ` And thank you for the ${gift}, it was perfect.` : '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function firstNameOf(name: string) {
  const cleaned = name.replace(/^the\s+/i, '').trim()
  return cleaned.split(/\s+/)[0] || name
}

export function timeAgo(date: Date, now = new Date()) {
  const mins = Math.max(0, Math.round((now.getTime() - date.getTime()) / 60000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.round(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

export function safeUrl(raw: string) {
  if (!raw) return null
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}
