import { describe, expect, it } from 'vitest'
import {
  byMonth, conflictingWeeks, mondayOf, nextKind, readCalendar, regularWeeks, sessionWeeks, weekLabel, weeksFromSlots,
} from './calendar'

describe('calendrier de l’alternance', () => {
  it('trouve le lundi de chaque semaine, dimanche compris', () => {
    expect(mondayOf('2026-09-07')).toBe('2026-09-07')
    expect(mondayOf('2026-09-13')).toBe('2026-09-07')
    expect(mondayOf('2027-01-01')).toBe('2026-12-28')
  })

  it('couvre toute la session, changement d’heure compris', () => {
    const weeks = sessionWeeks('2026-10-14', '2026-11-03')
    expect(weeks).toEqual(['2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02'])
    expect(byMonth(weeks)).toEqual([
      { month: '2026-10', weeks: weeks.slice(0, 3) },
      { month: '2026-11', weeks: ['2026-11-02'] },
    ])
  })

  it('applique un rythme régulier', () => {
    const weeks = sessionWeeks('2026-09-07', '2026-10-09')
    expect(Object.values(regularWeeks(weeks, 1, 3))).toEqual(['centre', 'entreprise', 'entreprise', 'entreprise', 'centre'])
  })

  it('part des séances et signale celles qui tombent en entreprise', () => {
    const weeks = sessionWeeks('2026-09-07', '2026-09-25')
    const calendar = weeksFromSlots(weeks, ['2026-09-09', '2026-09-10'])
    expect(Object.values(calendar)).toEqual(['centre', 'entreprise', 'entreprise'])
    expect(conflictingWeeks(calendar, ['2026-09-09', '2026-09-22', '2026-09-23'])).toEqual(['2026-09-21'])
  })

  it('ignore ce qui n’est pas un calendrier', () => {
    expect(readCalendar(null)).toBeNull()
    expect(readCalendar({ weeks: {} })).toBeNull()
    expect(readCalendar({ weeks: { '2026-09-07': 'centre', '2026-09-14': 'plage' } })).toEqual({
      weeks: { '2026-09-07': 'centre' },
      note: '',
    })
  })

  it('écrit la semaine et passe d’un lieu au suivant', () => {
    expect(weekLabel('2026-09-07')).toBe('07-11/09')
    expect(weekLabel('2026-09-28')).toBe('28/09-02/10')
    expect(nextKind(undefined)).toBe('centre')
    expect(nextKind('conges')).toBe('centre')
  })
})
