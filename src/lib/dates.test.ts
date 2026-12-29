import { describe, expect, it } from 'vitest'
import { addDays, daysBetween } from './dates'

describe('addDays / daysBetween', () => {
  it('crosses month ends, leap days and clock changes', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(addDays('2026-03-30', -2)).toBe('2026-03-28')
  })

  it('is its own inverse', () => {
    expect(addDays('2026-10-20', daysBetween('2026-10-20', '2027-04-02'))).toBe('2027-04-02')
  })
})
