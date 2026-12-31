import type { EventRow } from '@/lib/db/schema'

const DEFAULT_LENGTH_MS = 3 * 60 * 60 * 1000

type CalendarEvent = Pick<
  EventRow,
  'id' | 'title' | 'startsAt' | 'endsAt' | 'locationName' | 'address' | 'updatedAt'
>

function stamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function escapeIcs(value: string) {
  // \r too: a bare carriage return can start a new line in some calendar apps.
  return value.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/([,;])/g, '\\$1')
}

function foldLine(line: string) {
  const out: string[] = []
  let rest = line
  while (rest.length > 74) {
    out.push(rest.slice(0, 74))
    rest = ` ${rest.slice(74)}`
  }
  out.push(rest)
  return out.join('\r\n')
}

function endOf(event: CalendarEvent) {
  return event.endsAt ?? new Date(event.startsAt.getTime() + DEFAULT_LENGTH_MS)
}

function detailsOf(link: string, replyLink?: string) {
  const invite = `Your invite and any updates: ${link}`
  return replyLink ? `${invite}\nChange your reply: ${replyLink}` : invite
}

function locationOf(event: CalendarEvent, showAddress: boolean) {
  return [event.locationName, showAddress ? event.address : null].filter(Boolean).join(', ')
}

export function buildIcs(event: CalendarEvent, link: string, showAddress: boolean, replyLink?: string) {
  const location = locationOf(event, showAddress)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//seeya//invites//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@${uidDomain()}`,
    `DTSTAMP:${stamp(event.updatedAt)}`,
    `DTSTART:${stamp(event.startsAt)}`,
    `DTEND:${stamp(endOf(event))}`,
    `SUMMARY:${escapeIcs(event.title)}`,
    `DESCRIPTION:${escapeIcs(detailsOf(link, replyLink))}`,
    `URL:${link}`,
    location ? `LOCATION:${escapeIcs(location)}` : null,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(event.title)}`,
    'TRIGGER:-PT2H',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(`${event.title} is tomorrow`)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter((l): l is string => l !== null)
  return `${lines.map(foldLine).join('\r\n')}\r\n`
}

export function googleCalendarUrl(
  event: CalendarEvent,
  link: string,
  showAddress: boolean,
  replyLink?: string,
) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${stamp(event.startsAt)}/${stamp(endOf(event))}`,
    details: detailsOf(link, replyLink),
  })
  const location = locationOf(event, showAddress)
  if (location) params.set('location', location)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

// Calendar apps match events by UID, so it must stay the same for an install once invites are out.
function uidDomain() {
  try {
    return process.env.SITE_URL ? new URL(process.env.SITE_URL).hostname : 'seeya.events'
  } catch {
    return 'seeya.events'
  }
}
