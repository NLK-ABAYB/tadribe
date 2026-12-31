import { expect, it } from 'vitest'
import { caseProblem } from './case-problem'

const open = { description: 'd', reported_on: '2026-12-01', handled_on: null, handling: null, closed_on: null, outcome: null }

it('refuses what the database would refuse', () => {
  expect(caseProblem(open)).toBeNull()
  expect(caseProblem({ ...open, handled_on: '2026-12-01' })).toMatch(/à la fois/)
  expect(caseProblem({ ...open, handled_on: '2026-11-30', handling: 'x' })).toMatch(/précéder/)
  expect(caseProblem({ ...open, closed_on: '2026-12-02', outcome: 'poursuite' })).toMatch(/avant de clore/)
  const handled = { ...open, handled_on: '2026-12-01', handling: 'x' }
  expect(caseProblem({ ...handled, outcome: 'poursuite' })).toMatch(/Pour clore/)
  expect(caseProblem({ ...handled, outcome: 'poursuite', closed_on: '2026-12-02' })).toBeNull()
})
