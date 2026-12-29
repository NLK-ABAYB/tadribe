import { expect, it } from 'vitest'
import { byFunder, toFile } from './funding'

const draft = (deadline_date: string | null, start_date?: string, status: 'brouillon' | 'depose' = 'brouillon') => ({
  status, deadline_date, enrollments: start_date ? { sessions: { start_date } } : null,
})

it('lists drafts due within two weeks, using the session start when no date is set', () => {
  const result = toFile([
    draft('2026-03-20', '2026-06-01'), draft(null, '2026-03-05'), draft('2026-03-01'), draft(null), draft('2026-04-01'),
    draft('2026-03-11', undefined, 'depose'),
  ], '2026-03-10')
  expect(result.map((r) => [r.deadline, r.isLate])).toEqual([
    ['2026-03-01', true], ['2026-03-05', true], ['2026-03-20', false],
  ])
})

it('sums what each funder still owes and leaves out refused files', () => {
  const base = { funder_name: 'Atlas', funding_type: 'opco_plan' as const, submitted_at: null, decision_date: null }
  expect(byFunder([
    { ...base, status: 'accorde', amount_granted: 1000, amount_paid: 400, submitted_at: '2026-01-01', decision_date: '2026-01-11' },
    { ...base, status: 'refuse', amount_granted: 500, amount_paid: 0, submitted_at: '2026-01-01', decision_date: '2026-01-21' },
    { ...base, funder_name: ' ', status: 'paye', amount_granted: 300, amount_paid: 290 },
  ])).toEqual([
    { label: 'Atlas', count: 2, granted: 1000, paid: 400, outstanding: 600, decisionDays: 15 },
    { label: expect.stringMatching(/opco/i), count: 1, granted: 300, paid: 290, outstanding: 0, decisionDays: null },
  ])
})
