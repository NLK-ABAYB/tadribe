import { describe, expect, it } from 'vitest'
import {
  issued,
  revenue,
  revenueByFormation,
  revenueByFunder,
  revenueByMonth,
  salesStats,
  satisfactionBy,
  type StatInvoice,
} from './statistics'

const invoice = (overrides: Partial<StatInvoice>): StatInvoice => ({
  invoice_type: 'facture', status: 'emise', issue_date: '2026-03-10', total_ht: 1000, recipient_name: 'Exemple',
  sessions: null, funding_dossiers: null, invoice_lines: [], ...overrides,
})

const invoices = [
  invoice({
    sessions: { formations: { title: 'Excel' } },
    invoice_lines: [{ total_ht: 700, formations: null }, { total_ht: 300, formations: { title: 'Word' } }],
  }),
  invoice({ invoice_type: 'avoir', issue_date: '2026-04-02', total_ht: 200, sessions: { formations: { title: 'Excel' } } }),
  invoice({ status: 'brouillon' }),
  invoice({ issue_date: '2025-12-31' }),
]

describe('revenue', () => {
  const kept = issued(invoices, 2026)

  it('ignores drafts and other years, and deducts credit notes', () => {
    expect(revenue(kept)).toBe(800)
    expect(revenueByMonth(kept).slice(2, 4)).toEqual([1000, -200])
  })

  it('adds up to the same total whatever the breakdown', () => {
    const byFormation = revenueByFormation(kept)
    expect(byFormation).toEqual([{ label: 'Excel', value: 500 }, { label: 'Word', value: 300 }])
    expect(revenueByFunder(kept)).toEqual([{ label: 'Sans financeur', value: 800 }])
  })
})

it('weights open opportunities and converts only closed ones', () => {
  const base = { created_at: '2026-02-01', amount: 1000, probability: 50 }
  expect(salesStats([
    { ...base, stage: 'negociation' },
    { ...base, stage: 'prospect', probability: null },
    { ...base, stage: 'gagne' },
    { ...base, stage: 'perdu' },
    { ...base, stage: 'gagne', created_at: '2025-02-01' },
  ], 2026)).toEqual({ openCount: 2, openAmount: 2000, forecast: 500, won: 1, closed: 2 })
})

it('averages satisfaction by formation, one vote per respondent', () => {
  const survey = (score: number[]) => ({
    questions: [{ id: 'q', type: 'rating', text: 'x', scale: 5 }],
    evaluation_responses: score.map((q) => ({ answers: { q } })),
    sessions: { end_date: '2026-05-01', formations: { title: 'Excel' }, trainers: null },
  })
  const surveys = [survey([5, 5, 5]), survey([1])]
  expect(satisfactionBy(surveys, 2026, (s) => s.formations?.title ?? null)).toEqual([{ label: 'Excel', value: 4, detail: '4 avis' }])
  expect(satisfactionBy(surveys, 2026, () => null)).toEqual([])
  expect(satisfactionBy(surveys, 2025, (s) => s.formations?.title ?? null)).toEqual([])
})
