import { describe, expect, it } from 'vitest'
import { hoursOn, monthWeeks, runsOn } from './planning'

describe('monthWeeks', () => {
  it('starts on Monday and covers the whole month', () => {
    const weeks = monthWeeks(2026, 7)
    expect(weeks[0][0]).toBe('2026-07-27')
    expect(weeks.at(-1)?.at(-1)).toBe('2026-09-06')
    expect(weeks.every((week) => week.length === 7)).toBe(true)
  })
  it('does not add a week when the month fits exactly', () => {
    expect(monthWeeks(2027, 1)).toHaveLength(4)
  })
})

describe('runsOn', () => {
  const session = { start_date: '2026-06-04', end_date: '2026-06-09', session_slots: [] }

  it('uses weekdays when no slot is planned', () => {
    expect(['2026-06-04', '2026-06-05', '2026-06-06', '2026-06-08', '2026-06-10'].map((d) => runsOn(session, d))).toEqual([
      true, true, false, true, false,
    ])
  })
  it('keeps a session that takes place on a Saturday', () => {
    expect(runsOn({ ...session, start_date: '2026-06-06', end_date: '2026-06-06' }, '2026-06-06')).toBe(true)
  })
  it('follows the slots when there are some', () => {
    const slots = [
      { slot_date: '2026-06-09', start_time: '14:00:00', end_time: '17:30:00' },
      { slot_date: '2026-06-09', start_time: '09:00:00', end_time: '12:30:00' },
    ]
    const planned = { ...session, session_slots: slots }
    expect(runsOn(planned, '2026-06-04')).toBe(false)
    expect(runsOn(planned, '2026-06-09')).toBe(true)
    expect(hoursOn(planned, '2026-06-09')).toBe('09:00 à 17:30')
    expect(hoursOn(planned, '2026-06-04')).toBeNull()
  })
})
