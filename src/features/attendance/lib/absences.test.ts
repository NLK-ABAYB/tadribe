import { describe, expect, it } from 'vitest'
import { absenceDays, absenceEmail, followUps } from './absences'

const absence = (enrollment_id: string, slot_date: string, absence_reason: string | null = null) => ({
  id: enrollment_id + slot_date, enrollment_id, absence_reason, session_slots: { slot_date },
})

describe('followUps', () => {
  it('schedules reminders 1, 3 and 7 days after the first absence', () => {
    const absences = [absence('a', '2026-03-03'), absence('a', '2026-03-02')]
    const sent = (n: number) => Array.from({ length: n }, () => ({ enrollment_id: 'a', sent_on: '2026-03-04' }))
    const next = (n: number, today: string) => {
      const [{ nextOn, isDue }] = followUps(absences, sent(n), today)
      return [nextOn, isDue]
    }
    expect(next(0, '2026-03-02')).toEqual(['2026-03-03', false])
    expect(next(0, '2026-03-03')).toEqual(['2026-03-03', true])
    expect(next(1, '2026-03-04')).toEqual(['2026-03-05', false])
    expect(next(2, '2026-03-09')).toEqual(['2026-03-09', true])
    expect(next(3, '2026-04-01')).toEqual([null, false])
  })

  it('leaves out closed absences and reminders about an earlier one', () => {
    const absences = [absence('a', '2026-01-05', 'Arrêt'), absence('a', '2026-03-02'), absence('b', '2026-03-01', 'Sans réponse')]
    const result = followUps(absences, [{ enrollment_id: 'a', sent_on: '2026-01-06' }], '2026-03-03')
    expect(result).toMatchObject([{ enrollmentId: 'a', remindersDone: 0, isDue: true }])
    expect(result[0].absences).toHaveLength(1)
  })
})

it('names each day once in the message', () => {
  const days = absenceDays([absence('a', '2026-03-03'), absence('a', '2026-03-02'), absence('a', '2026-03-02')])
  expect(days).toEqual(['2026-03-02', '2026-03-03'])
  expect(absenceEmail({ firstName: 'Léa', formation: 'Excel', days, organization: 'OF' }).body).toContain('(02/03/2026, 03/03/2026)')
})
