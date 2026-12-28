import { describe, expect, it } from 'vitest'
import { complaintStatusPatch, isOverdue, nextReference } from './registers'

describe('nextReference', () => {
  it('starts at 001 and restarts every year', () => {
    expect(nextReference('REC', 2026, [])).toBe('REC-2026-001')
    expect(nextReference('REC', 2026, ['REC-2025-014'])).toBe('REC-2026-001')
  })
  it('follows the highest number, even past 999 or with gaps', () => {
    expect(nextReference('REC', 2026, ['REC-2026-002', 'REC-2026-010'])).toBe('REC-2026-011')
    expect(nextReference('REC', 2026, ['REC-2026-999', 'REC-2026-1000'])).toBe('REC-2026-1001')
  })
})

describe('complaintStatusPatch', () => {
  const now = '2026-05-10T10:00:00Z'
  const fresh = { acknowledged_at: null, resolved_at: null }

  it('records acknowledgement and resolution', () => {
    expect(complaintStatusPatch(fresh, 'en_cours', now)).toMatchObject({ acknowledged_at: now, resolved_at: null })
    expect(complaintStatusPatch(fresh, 'resolu', now)).toMatchObject({ acknowledged_at: now, resolved_at: now, closed_at: null })
  })
  it('keeps the original dates when closing', () => {
    const resolved = { acknowledged_at: '2026-05-01', resolved_at: '2026-05-03' }
    expect(complaintStatusPatch(resolved, 'clos', now)).toEqual({
      status: 'clos',
      acknowledged_at: '2026-05-01',
      resolved_at: '2026-05-03',
      closed_at: now,
    })
  })
  it('clears the resolution when a complaint is reopened', () => {
    const resolved = { acknowledged_at: '2026-05-01', resolved_at: '2026-05-03' }
    expect(complaintStatusPatch(resolved, 'en_cours', now)).toMatchObject({ resolved_at: null, closed_at: null })
  })
})

describe('isOverdue', () => {
  it('only flags open actions past their due date', () => {
    expect(isOverdue({ due_date: '2026-05-01', status: 'en_cours' }, '2026-05-02')).toBe(true)
    expect(isOverdue({ due_date: '2026-05-02', status: 'en_cours' }, '2026-05-02')).toBe(false)
    expect(isOverdue({ due_date: '2026-05-01', status: 'realise' }, '2026-05-02')).toBe(false)
    expect(isOverdue({ due_date: null, status: 'planifie' }, '2026-05-02')).toBe(false)
  })
})
