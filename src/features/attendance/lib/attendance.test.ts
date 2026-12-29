import { describe, expect, it } from 'vitest'
import { halfDaysOf, missingSlots, summarize } from './attendance'

const slot = (id: string, slot_date: string) => ({ id, slot_date, start_time: '09:00:00', end_time: '12:30:00' })
const mark = (enrollment_id: string, session_slot_id: string, is_present: boolean | null) => ({
  enrollment_id,
  session_slot_id,
  is_present,
})

describe('summarize', () => {
  const slots = [slot('s1', '2026-03-02'), slot('s2', '2026-03-03'), slot('s3', '2026-03-04'), slot('s4', '2026-03-10')]

  it('counts only the marks of the learner and hours attended', () => {
    const marks = [mark('a', 's1', true), mark('a', 's2', false), mark('b', 's3', true)]
    expect(summarize('a', slots, marks, '2026-03-05')).toEqual({ present: 1, absent: 1, missing: 1, rate: 50, hours: 3.5 })
  })

  it('has no rate before any mark, and ignores today and later', () => {
    expect(summarize('a', slots, [], '2026-03-02')).toEqual({ present: 0, absent: 0, missing: 0, rate: null, hours: 0 })
  })
})

describe('missingSlots', () => {
  it('fills weekdays without a slot, skipping the weekend', () => {
    // From a Thursday to the next Monday
    const slots = missingSlots('2026-03-05', '2026-03-09', [{ slot_date: '2026-03-06' }])
    expect(slots.map((s) => `${s.slot_date} ${s.period}`)).toEqual([
      '2026-03-05 matin',
      '2026-03-05 apres_midi',
      '2026-03-09 matin',
      '2026-03-09 apres_midi',
    ])
  })
})

it('maps a slot to the half-days of the sheet', () => {
  expect(halfDaysOf({ period: 'journee', start_time: '09:00' })).toEqual({ morning: true, afternoon: true })
  expect(halfDaysOf({ period: 'apres_midi', start_time: '11:00' })).toEqual({ morning: false, afternoon: true })
  expect(halfDaysOf({ period: null, start_time: '09:00:00' })).toEqual({ morning: true, afternoon: false })
})
