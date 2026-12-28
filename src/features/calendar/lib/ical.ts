/**
 * RFC 5545 iCalendar generator.
 *
 * Produces a single VCALENDAR with:
 *   - PRODID identifying Tadribe
 *   - a VTIMEZONE for Europe/Paris with the standard CET/CEST rules
 *   - one VEVENT per slot
 *
 * No external dep. Pure function → trivially unit-testable on fixtures.
 */

export interface ICalEvent {
  /** Stable per-slot UID so a re-subscribe replaces, not duplicates. */
  uid: string
  /** ISO datetime string with timezone, e.g. '2025-04-12T09:00:00+02:00'. */
  start: string
  end: string
  summary: string
  description?: string | null
  /** Physical address or 'Distanciel'. */
  location?: string | null
  /** When set, rendered as URL and appended to description. */
  url?: string | null
  /** ISO datetime of last change (DTSTAMP + LAST-MODIFIED). */
  updatedAt?: string | null
}

export interface BuildICalInput {
  calendarName: string
  events: ICalEvent[]
}

/** Escape per RFC 5545 §3.3.11. Order matters: backslash first. */
export function icsEscape(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

/** Fold a long content line to 75 octets as RFC 5545 §3.1 requires. */
export function fold(line: string): string {
  if (line.length <= 75) return line
  const chunks: string[] = []
  let i = 0
  // First slice: 75 chars raw.
  chunks.push(line.slice(i, i + 75))
  i += 75
  // Continuation slices: 74 chars, prefixed with CRLF + single space.
  while (i < line.length) {
    chunks.push(' ' + line.slice(i, i + 74))
    i += 74
  }
  return chunks.join('\r\n')
}

/** ISO datetime → YYYYMMDDTHHMMSS in the TZ of the zone provided. */
export function toLocalDateTime(iso: string): string {
  // Strip timezone offset (keep local wallclock) — we tag the field with
  // TZID=Europe/Paris so clients resolve it against the embedded VTIMEZONE.
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/)
  if (!m) return ''
  return `${m[1]}${m[2]}${m[3]}T${m[4]}${m[5]}${m[6]}`
}

/** ISO datetime → YYYYMMDDTHHMMSSZ (UTC). */
export function toUTCDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    'T' +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    'Z'
  )
}

const EUROPE_PARIS_VTZ = [
  'BEGIN:VTIMEZONE',
  'TZID:Europe/Paris',
  'BEGIN:DAYLIGHT',
  'TZOFFSETFROM:+0100',
  'TZOFFSETTO:+0200',
  'TZNAME:CEST',
  'DTSTART:19700329T020000',
  'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
  'END:DAYLIGHT',
  'BEGIN:STANDARD',
  'TZOFFSETFROM:+0200',
  'TZOFFSETTO:+0100',
  'TZNAME:CET',
  'DTSTART:19701025T030000',
  'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
  'END:STANDARD',
  'END:VTIMEZONE',
]

function buildEvent(evt: ICalEvent): string[] {
  const nowStamp = toUTCDateTime(evt.updatedAt ?? new Date().toISOString())
  const dtStart = toLocalDateTime(evt.start)
  const dtEnd = toLocalDateTime(evt.end)

  const lines: string[] = [
    'BEGIN:VEVENT',
    `UID:${icsEscape(evt.uid)}`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART;TZID=Europe/Paris:${dtStart}`,
    `DTEND;TZID=Europe/Paris:${dtEnd}`,
    `SUMMARY:${icsEscape(evt.summary)}`,
  ]
  const description = buildDescription(evt)
  if (description) lines.push(`DESCRIPTION:${icsEscape(description)}`)
  if (evt.location) lines.push(`LOCATION:${icsEscape(evt.location)}`)
  if (evt.url) lines.push(`URL:${evt.url}`)
  if (evt.updatedAt) lines.push(`LAST-MODIFIED:${toUTCDateTime(evt.updatedAt)}`)
  lines.push('END:VEVENT')
  return lines
}

function buildDescription(evt: ICalEvent): string {
  const parts: string[] = []
  if (evt.description) parts.push(evt.description)
  if (evt.url) parts.push(`Lien visio : ${evt.url}`)
  return parts.join('\n')
}

export function buildICalendar(input: BuildICalInput): string {
  const header = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Tadribe//CRM//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEscape(input.calendarName)}`,
    'X-WR-TIMEZONE:Europe/Paris',
  ]
  const events = input.events.flatMap(buildEvent)
  const footer = ['END:VCALENDAR']
  const raw = [...header, ...EUROPE_PARIS_VTZ, ...events, ...footer]
  // RFC 5545: lines are folded at 75 octets and separated by CRLF.
  return raw.map(fold).join('\r\n') + '\r\n'
}

/** Standard filename for a calendar download. */
export function icsFilename(base: string): string {
  const safe = base
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/[^\w.-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'calendrier'
  return `${safe}.ics`
}
