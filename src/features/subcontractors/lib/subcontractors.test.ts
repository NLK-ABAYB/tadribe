import { describe, expect, it } from 'vitest'
import { isInOrder, missingItems } from './subcontractors'

const complete = {
  has_quality_charter: true,
  contract_start: '2026-01-01',
  contract_end: '2026-12-31',
  last_evaluation_date: '2026-03-01',
}

describe('missingItems', () => {
  it('accepts a contract on its last day, or without an end date', () => {
    expect(isInOrder(complete, '2026-12-31')).toBe(true)
    expect(isInOrder({ ...complete, contract_end: null }, '2030-01-01')).toBe(true)
  })

  it('flags an expired contract', () => {
    expect(missingItems(complete, '2027-01-01')).toEqual(['Contrat expiré'])
  })

  it('lists everything a new subcontractor lacks', () => {
    expect(
      missingItems(
        { has_quality_charter: null, contract_start: null, contract_end: null, last_evaluation_date: null },
        '2026-01-01',
      ),
    ).toHaveLength(3)
  })
})
