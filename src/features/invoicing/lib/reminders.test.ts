import { describe, expect, it } from 'vitest'
import { nextReminderLevel, reminderEmail } from './reminders'

describe('nextReminderLevel', () => {
  it('climbs one step at a time and stops at the formal notice', () => {
    expect(nextReminderLevel([])).toBe(1)
    expect(nextReminderLevel([{ reminder_level: 2 }, { reminder_level: 1 }])).toBe(3)
    expect(nextReminderLevel([{ reminder_level: 3 }])).toBe(3)
  })
})

describe('reminderEmail', () => {
  const context = { invoice_number: 'FA-2026-004', due_date: '2026-05-10', due: 1200, organization: 'Atelier' }

  it('names the invoice, its due date and the amount left to pay', () => {
    const { subject, body } = reminderEmail(1, { ...context, isBusiness: true })
    expect(subject).toBe('Rappel : facture FA-2026-004 (Atelier)')
    expect(body).toContain('10/05/2026')
    expect(body).toMatch(/1\s200,00\s€/)
    expect(body).not.toContain('40 €')
  })

  it('claims the recovery fee from businesses only', () => {
    expect(reminderEmail(3, { ...context, isBusiness: true }).body).toContain('40 €')
    expect(reminderEmail(3, { ...context, isBusiness: false }).body).not.toContain('40 €')
  })
})
