import { formatDay } from '@/lib/dates'
import { formatEuros } from './calculations'

export type ReminderLevel = 1 | 2 | 3

export function nextReminderLevel(reminders: { reminder_level: number }[]): ReminderLevel {
  const last = Math.max(0, ...reminders.map((r) => r.reminder_level))
  return Math.min(3, last + 1) as ReminderLevel
}

interface ReminderContext {
  invoice_number: string
  due_date: string
  due: number
  organization: string
  /** The 40 € recovery fee only applies between businesses (art. L.441-10 of the Code de commerce). */
  isBusiness: boolean
}

export function reminderEmail(level: ReminderLevel, context: ReminderContext): { subject: string; body: string } {
  const { invoice_number, organization } = context
  const amount = formatEuros(context.due)
  const dueDate = formatDay(context.due_date)
  const fee = context.isBusiness
    ? '\n\nTout retard de paiement donne lieu à des pénalités et à une indemnité forfaitaire de 40 € pour frais de recouvrement (article L.441-10 du Code de commerce).'
    : ''
  const text = {
    1: {
      subject: `Rappel : facture ${invoice_number}`,
      body: `Sauf erreur de notre part, la facture ${invoice_number} arrivée à échéance le ${dueDate} reste à régler pour ${amount}.\n\nSi votre règlement est déjà parti, merci de ne pas tenir compte de ce message.`,
    },
    2: {
      subject: `Deuxième relance : facture ${invoice_number}`,
      body: `Malgré notre premier rappel, la facture ${invoice_number} arrivée à échéance le ${dueDate} n'est pas réglée. Il reste ${amount} à payer.\n\nMerci de procéder au règlement sous 8 jours, ou de nous signaler toute difficulté.${fee}`,
    },
    3: {
      subject: `Mise en demeure de payer : facture ${invoice_number}`,
      body: `Nos relances concernant la facture ${invoice_number}, arrivée à échéance le ${dueDate}, sont restées sans effet.\n\nNous vous mettons en demeure de régler la somme de ${amount} sous 8 jours à compter de la réception de ce message. À défaut, nous engagerons une procédure de recouvrement.${fee}`,
    },
  }[level]
  return {
    subject: `${text.subject} (${organization})`,
    body: `Bonjour,\n\n${text.body}\n\nLa facture est jointe à cet email.\n\nCordialement,\n${organization}`,
  }
}
