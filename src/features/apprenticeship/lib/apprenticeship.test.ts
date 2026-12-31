import { describe, expect, it } from 'vitest'
import { CHECKLIST, checklistItems, isChecklistDone, missingSteps, type Followed } from './apprenticeship'

const all = Object.fromEntries(CHECKLIST.map((i) => [i.key, '2026-09-01']))

const row = (changes: Partial<Followed> = {}): Followed => ({
  apprentice_checklist: all,
  beneficiaries: { birth_date: '2005-01-01', tutor_contact_id: 'c' },
  sessions: { start_date: '2026-09-01' },
  apprenticeship_periods: [{ period_end: '2026-10-31', apprentice_comment_at: 'x', tutor_comment_at: 'x' }],
  apprentice_visits: [{ visit_date: '2026-10-10', summary: 'Tout va bien' }],
  ...changes,
})

describe('checklist', () => {
  it('asks for more when the apprentice starts before turning 18', () => {
    expect(checklistItems('2008-09-02', '2026-09-01').map((i) => i.key)).toContain('mineur')
    expect(checklistItems('2008-09-01', '2026-09-01').map((i) => i.key)).not.toContain('mineur')
    expect(isChecklistDone(row({ beneficiaries: { birth_date: '2010-01-01', tutor_contact_id: null } }))).toBe(false)
  })

  it('ignores unreadable data', () => {
    expect(isChecklistDone(row({ apprentice_checklist: null }))).toBe(false)
  })
})

describe('missingSteps', () => {
  it('is empty when everything is followed', () => {
    expect(missingSteps(row(), '2026-12-01')).toEqual([])
  })

  it('lists what is missing', () => {
    const steps = missingSteps(
      row({ apprentice_checklist: {}, beneficiaries: null, apprenticeship_periods: [], apprentice_visits: [] }),
      '2026-12-01',
    )
    expect(steps).toHaveLength(4)
  })

  it('waits for the end of the period and the day of the visit', () => {
    const waiting = row({
      apprenticeship_periods: [{ period_end: '2026-12-31', apprentice_comment_at: null, tutor_comment_at: null }],
      apprentice_visits: [{ visit_date: '2026-12-20', summary: null }],
    })
    expect(missingSteps(waiting, '2026-12-01')).toEqual([])
    expect(missingSteps(waiting, '2027-01-01')).toHaveLength(3)
  })
})
