import { formatEuros } from '@/features/invoicing/lib/calculations'
import { addDays, daysBetween, formatDay } from '@/lib/dates'
import type { Json } from '@/types/supabase'

export interface Installment {
  due_on: string
  amount: number
}

/** Code du travail, L.6353-6 : part maximale du prix payable avant le début de la formation. */
const DEPOSIT_RATE = 0.3

const cents = (amount: number) => Math.round(amount * 100)
const later = (a: string, b: string) => (a > b ? a : b)

export function readInstallments(raw: Json): Installment[] {
  return Array.isArray(raw) ? (raw as unknown as Installment[]) : []
}

interface Terms {
  total: number
  /** Session. */
  start: string
  end: string
  /** Premier jour où un paiement peut être demandé, après le délai de rétractation. */
  earliest: string
}

/** Un acompte de 30 %, puis le solde à parts égales jusqu'à la fin de la session. */
export function proposeInstallments({ total, start, end, earliest }: Terms, count: number): Installment[] {
  const from = later(start, earliest)
  const to = later(end, from)
  if (count <= 1) return [{ due_on: to, amount: total }]
  const deposit = Math.floor(cents(total) * DEPOSIT_RATE)
  const balance = cents(total) - deposit
  const share = Math.floor(balance / (count - 1))
  return [
    { due_on: earliest, amount: deposit / 100 },
    ...Array.from({ length: count - 1 }, (_, i) => ({
      due_on: addDays(from, Math.round(((i + 1) * daysBetween(from, to)) / (count - 1))),
      amount: (i === count - 2 ? balance - share * (count - 2) : share) / 100,
    })),
  ]
}

/** Ce qui empêche d'enregistrer l'échéancier, ou null. */
export function installmentsProblem(installments: Installment[], { total, start, earliest }: Terms): string | null {
  if (!(total > 0)) return 'Indiquez le prix de la formation.'
  if (installments.some((line) => !line.due_on || !(line.amount > 0))) return 'Chaque échéance doit avoir une date et un montant.'
  const sum = (lines: Installment[]) => lines.reduce((acc, line) => acc + cents(line.amount), 0)
  if (sum(installments) !== cents(total)) {
    return `Le total des échéances est de ${formatEuros(sum(installments) / 100)}, pour un prix de ${formatEuros(total)}.`
  }
  if (installments.some((line) => line.due_on < earliest)) {
    return `Aucun paiement n’est possible avant le ${formatDay(earliest)}, à la fin du délai de rétractation.`
  }
  const deposit = Math.floor(cents(total) * DEPOSIT_RATE)
  if (sum(installments.filter((line) => line.due_on < start)) > deposit) {
    return `Avant le début de la formation, vous pouvez demander ${formatEuros(deposit / 100)} au maximum (30 % du prix).`
  }
  return null
}
