import { describe, it, expect } from 'vitest'
import {
  icsEscape,
  fold,
  toLocalDateTime,
  toUTCDateTime,
  buildICalendar,
  icsFilename,
} from './ical'

describe('icsEscape', () => {
  it('escapes backslash first, then separators and newlines', () => {
    expect(icsEscape('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne')
  })
  it('passes through plain text unchanged', () => {
    expect(icsEscape('Hello World')).toBe('Hello World')
  })
  it('turns CRLF into literal \\n', () => {
    expect(icsEscape('a\r\nb')).toBe('a\\nb')
  })
})

describe('fold', () => {
  it('leaves short lines untouched', () => {
    expect(fold('short line')).toBe('short line')
  })
  it('folds at 75 chars with CRLF + space continuation', () => {
    const line = 'A'.repeat(200)
    const folded = fold(line)
    expect(folded.startsWith('A'.repeat(75))).toBe(true)
    expect(folded).toContain('\r\n ')
    // Every continuation line starts with a single space — no double-space.
    expect(folded).not.toContain('\r\n  ')
  })
  it('preserves total A count across folding', () => {
    const line = 'A'.repeat(200)
    const folded = fold(line)
    const count = folded.split('').filter((c) => c === 'A').length
    expect(count).toBe(200)
  })
})

describe('toLocalDateTime', () => {
  it('strips timezone offset and formats YYYYMMDDTHHMMSS', () => {
    expect(toLocalDateTime('2025-04-12T09:00:00+02:00')).toBe('20250412T090000')
  })
  it('handles Z-suffixed ISO (treats as wall clock for TZID output)', () => {
    expect(toLocalDateTime('2025-04-12T09:00:00Z')).toBe('20250412T090000')
  })
  it('returns empty string on malformed input', () => {
    expect(toLocalDateTime('not-a-date')).toBe('')
  })
})

describe('toUTCDateTime', () => {
  it('converts a local-offset ISO to UTC with Z suffix', () => {
    expect(toUTCDateTime('2025-04-12T09:00:00+02:00')).toBe('20250412T070000Z')
  })
  it('passes through a Z ISO unchanged', () => {
    expect(toUTCDateTime('2025-04-12T09:00:00Z')).toBe('20250412T090000Z')
  })
})

describe('buildICalendar', () => {
  const baseEvent = {
    uid: 'slot-abc-def',
    start: '2025-04-12T09:00:00+02:00',
    end: '2025-04-12T12:00:00+02:00',
    summary: 'Formation Agile',
    description: 'Jour 1 — matin',
    location: 'Paris 11e',
    updatedAt: '2025-04-01T10:00:00Z',
  }

  it('wraps the output in VCALENDAR with VTIMEZONE Europe/Paris', () => {
    const out = buildICalendar({ calendarName: 'Mon planning', events: [baseEvent] })
    expect(out.startsWith('BEGIN:VCALENDAR')).toBe(true)
    expect(out).toContain('BEGIN:VTIMEZONE')
    expect(out).toContain('TZID:Europe/Paris')
    expect(out).toContain('END:VCALENDAR')
  })

  it('emits DTSTART and DTEND tagged with TZID=Europe/Paris', () => {
    const out = buildICalendar({ calendarName: 'c', events: [baseEvent] })
    expect(out).toContain('DTSTART;TZID=Europe/Paris:20250412T090000')
    expect(out).toContain('DTEND;TZID=Europe/Paris:20250412T120000')
  })

  it('emits exactly one VEVENT per event', () => {
    const events = [baseEvent, { ...baseEvent, uid: 'slot-xyz', summary: 'Jour 2' }]
    const out = buildICalendar({ calendarName: 'c', events })
    const beginCount = (out.match(/BEGIN:VEVENT/g) ?? []).length
    const endCount = (out.match(/END:VEVENT/g) ?? []).length
    expect(beginCount).toBe(2)
    expect(endCount).toBe(2)
  })

  it('escapes commas/semicolons in SUMMARY and LOCATION', () => {
    const out = buildICalendar({
      calendarName: 'c',
      events: [{ ...baseEvent, summary: 'Agile, pratiques; Scrum', location: 'Paris, 11e' }],
    })
    expect(out).toContain('SUMMARY:Agile\\, pratiques\\; Scrum')
    expect(out).toContain('LOCATION:Paris\\, 11e')
  })

  it('appends the visio URL to the DESCRIPTION when url is set', () => {
    const out = buildICalendar({
      calendarName: 'c',
      events: [{ ...baseEvent, url: 'https://meet.example.com/abc', description: 'Visio obligatoire' }],
    })
    expect(out).toContain('URL:https://meet.example.com/abc')
    expect(out).toMatch(/DESCRIPTION:Visio obligatoire\\nLien visio : https:\/\/meet\.example\.com\/abc/)
  })

  it('omits LOCATION / URL / DESCRIPTION cleanly when absent', () => {
    const out = buildICalendar({
      calendarName: 'c',
      events: [
        { uid: 'u', start: baseEvent.start, end: baseEvent.end, summary: 'Light event' },
      ],
    })
    expect(out).not.toContain('LOCATION:')
    expect(out).not.toContain('URL:')
    expect(out).not.toContain('DESCRIPTION:')
  })

  it('ends every line with CRLF including the final closing one', () => {
    const out = buildICalendar({ calendarName: 'c', events: [baseEvent] })
    expect(out.endsWith('\r\n')).toBe(true)
    // No bare LF should remain inside the body outside of escaped sequences
    const bareLF = out.replace(/\r\n/g, '').match(/\n/g)
    expect(bareLF).toBeNull()
  })

  it('folds a very long summary into multiple 75-char lines', () => {
    const summary = 'Formation ' + 'A'.repeat(300)
    const out = buildICalendar({ calendarName: 'c', events: [{ ...baseEvent, summary }] })
    // After folding, we expect a continuation marker " " at start of a wrapped line.
    expect(out).toMatch(/\r\n [A-Z]/)
  })

  it('writes DTSTAMP from updatedAt in UTC', () => {
    const out = buildICalendar({ calendarName: 'c', events: [baseEvent] })
    expect(out).toContain('DTSTAMP:20250401T100000Z')
    expect(out).toContain('LAST-MODIFIED:20250401T100000Z')
  })

  it('uses PRODID identifying Tadribe', () => {
    const out = buildICalendar({ calendarName: 'c', events: [] })
    expect(out).toContain('PRODID:-//Tadribe//CRM//FR')
  })
})

describe('icsFilename', () => {
  it('appends .ics to a safe identifier', () => {
    expect(icsFilename('Formation Agile')).toBe('Formation_Agile.ics')
  })
  it('strips diacritics and non-ASCII', () => {
    expect(icsFilename('Sécurité & qualité')).toBe('Securite_qualite.ics')
  })
  it('falls back to a default when the slug ends up empty', () => {
    expect(icsFilename('!!!')).toBe('calendrier.ics')
  })
  it('truncates long names', () => {
    expect(icsFilename('x'.repeat(200)).length).toBeLessThanOrEqual(80 + '.ics'.length)
  })
})
