import { describe, expect, it } from 'vitest'
import { trainerConflicts } from './availability'

const session = (id: string, trainer_id: string, start_date: string, end_date: string, slotDays: string[] = []) => ({
  id, trainer_id, start_date, end_date,
  session_slots: slotDays.map((slot_date) => ({ slot_date, start_time: '09:00', end_time: '12:00' })),
})
const planned = { start_date: '2026-03-05', end_date: '2026-03-10', session_slots: [] }

describe('trainerConflicts', () => {
  it('reports only the days when both sessions run', () => {
    const conflicts = trainerConflicts(planned, 't', [session('a', 't', '2026-03-01', '2026-03-31', ['2026-03-09', '2026-03-20'])], [])
    expect(conflicts.map((c) => [c.session?.id, c.days])).toEqual([['a', ['2026-03-09']]])
  })

  it('ignores other trainers and the session being edited', () => {
    const sessions = [session('a', 'other', '2026-03-05', '2026-03-06'), session('self', 't', '2026-03-05', '2026-03-06')]
    expect(trainerConflicts({ ...planned, id: 'self' }, 't', sessions, [])).toEqual([])
  })

  it('counts absences on teaching days only, weekends excluded', () => {
    const away = [{ trainer_id: 't', start_date: '2026-03-06', end_date: '2026-03-08' }]
    expect(trainerConflicts(planned, 't', [], away)).toEqual([{ session: null, days: ['2026-03-06'] }])
  })

  it('returns nothing while the dates are missing or reversed', () => {
    expect(trainerConflicts({ ...planned, end_date: '' }, 't', [], [])).toEqual([])
    expect(trainerConflicts({ ...planned, end_date: '2026-03-01' }, 't', [], [])).toEqual([])
  })
})
