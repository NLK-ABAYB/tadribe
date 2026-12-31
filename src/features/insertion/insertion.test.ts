import { describe, expect, it } from 'vitest'
import { addMonths, dueMilestone, insertionByFormation } from './insertion'

describe('dueMilestone', () => {
  it('keeps the last day of a shorter month', () => {
    expect(addMonths('2026-11-30', 3)).toBe('2027-02-28')
    expect(addMonths('2026-08-31', 6)).toBe('2027-02-28')
  })

  it('asks for the latest milestone reached, once', () => {
    expect(dueMilestone('2026-06-30', [], '2026-09-29')).toBeNull()
    expect(dueMilestone('2026-06-30', [], '2026-09-30')).toBe(3)
    expect(dueMilestone('2026-06-30', [], '2027-01-15')).toBe(6)
    expect(dueMilestone('2026-06-30', [{ months: 3, situation: 'etudes' }], '2027-01-15')).toBe(6)
    expect(dueMilestone('2026-06-30', [{ months: 6, situation: 'etudes' }], '2027-01-15')).toBeNull()
    expect(dueMilestone('2024-06-30', [], '2027-01-15')).toBeNull()
  })
})

it('counts the last known situation of each person', () => {
  const rows = [
    { formation: 'A', followups: [{ months: 3, situation: 'recherche' }, { months: 6, situation: 'emploi_durable' }] },
    { formation: 'A', followups: [{ months: 3, situation: 'recherche' }, { months: 6, situation: 'sans_reponse' }] },
    { formation: 'A', followups: [{ months: 3, situation: 'sans_reponse' }] },
    { formation: 'B', followups: [] },
  ]
  expect(insertionByFormation(rows)).toEqual([{ formation: 'A', answered: 2, positive: 1, silent: 1, rate: 50 }])
})
