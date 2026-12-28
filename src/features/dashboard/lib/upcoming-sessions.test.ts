import { describe, it, expect } from 'vitest'
import { selectUpcomingSessions } from './upcoming-sessions'

const NOW = new Date(2026, 5, 15, 23, 30)
const session = (start_date: string, end_date: string, status = 'planifiee') => ({ start_date, end_date, status })

describe('selectUpcomingSessions', () => {
  it('sorts soonest first and drops past sessions', () => {
    const result = selectUpcomingSessions(
      [session('2026-07-01', '2026-07-02'), session('2026-06-01', '2026-06-02'), session('2026-06-20', '2026-06-21')],
      NOW,
    )
    expect(result.map((s) => s.start_date)).toEqual(['2026-06-20', '2026-07-01'])
  })
  it('keeps a session that ends today', () => {
    expect(selectUpcomingSessions([session('2026-06-14', '2026-06-15', 'en_cours')], NOW)).toHaveLength(1)
  })
  it('drops cancelled and finished sessions', () => {
    expect(
      selectUpcomingSessions([session('2026-07-01', '2026-07-02', 'annulee'), session('2026-07-01', '2026-07-02', 'terminee')], NOW),
    ).toEqual([])
  })
  it('caps the list', () => {
    expect(selectUpcomingSessions(Array.from({ length: 9 }, () => session('2026-07-01', '2026-07-02')), NOW)).toHaveLength(5)
  })
})
