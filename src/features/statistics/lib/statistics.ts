import { signed } from '@/features/invoicing/lib/calculations'
import { parseQuestions, responseRating, type Question } from '@/features/evaluations/lib/survey'
import type { Json, Tables } from '@/types/supabase'

export interface StatInvoice
  extends Pick<Tables<'invoices'>, 'invoice_type' | 'status' | 'issue_date' | 'total_ht' | 'recipient_name'> {
  sessions: { formations: { title: string } | null } | null
  funding_dossiers: { funder_name: string | null } | null
  invoice_lines: { total_ht: number; formations: { title: string } | null }[]
}

export interface StatSurvey {
  questions: Json
  evaluation_responses: { answers: Json }[]
  sessions: {
    end_date: string
    formations: { title: string } | null
    trainers: { first_name: string; last_name: string } | null
  } | null
}

export interface Ranked {
  label: string
  value: number
  detail?: string
}

const inYear = (day: string, year: number) => day.startsWith(`${year}-`)

export const issued = (invoices: StatInvoice[], year: number) =>
  invoices.filter((i) => i.status !== 'brouillon' && inYear(i.issue_date, year))

/** Revenue before tax, credit notes deducted. */
export function revenue(invoices: StatInvoice[]): number {
  return invoices.reduce((sum, i) => sum + signed(i, i.total_ht), 0)
}

export function revenueByMonth(invoices: StatInvoice[]): number[] {
  const months = Array<number>(12).fill(0)
  for (const invoice of invoices) months[Number(invoice.issue_date.slice(5, 7)) - 1] += signed(invoice, invoice.total_ht)
  return months
}

function rank(entries: [label: string, value: number][]): Ranked[] {
  const totals = new Map<string, number>()
  for (const [label, value] of entries) totals.set(label, (totals.get(label) ?? 0) + value)
  return [...totals]
    .map(([label, value]) => ({ label, value }))
    .filter(({ value }) => Math.abs(value) >= 0.005)
    .sort((a, b) => b.value - a.value)
}

export const revenueByClient = (invoices: StatInvoice[]) =>
  rank(invoices.map((i) => [i.recipient_name, signed(i, i.total_ht)]))

export const revenueByFunder = (invoices: StatInvoice[]) =>
  rank(invoices.map((i) => [i.funding_dossiers?.funder_name || 'Sans financeur', signed(i, i.total_ht)]))

export function revenueByFormation(invoices: StatInvoice[]): Ranked[] {
  return rank(
    invoices.flatMap((invoice): [string, number][] => {
      const fallback = invoice.sessions?.formations?.title ?? 'Sans formation associée'
      if (invoice.invoice_lines.length === 0) return [[fallback, signed(invoice, invoice.total_ht)]]
      return invoice.invoice_lines.map((line) => [line.formations?.title ?? fallback, signed(invoice, line.total_ht)])
    }),
  )
}

export interface SalesStats {
  openCount: number
  openAmount: number
  /** Open amounts weighted by their probability. */
  forecast: number
  won: number
  closed: number
}

export function salesStats(
  opportunities: Pick<Tables<'opportunities'>, 'stage' | 'amount' | 'probability' | 'created_at'>[],
  year: number,
): SalesStats {
  const lost = ['perdu', 'abandonne']
  const open = opportunities.filter((o) => o.stage !== 'gagne' && !lost.includes(o.stage ?? ''))
  const created = opportunities.filter((o) => inYear(o.created_at ?? '', year))
  const won = created.filter((o) => o.stage === 'gagne').length
  return {
    openCount: open.length,
    openAmount: open.reduce((sum, o) => sum + (o.amount ?? 0), 0),
    forecast: open.reduce((sum, o) => sum + ((o.amount ?? 0) * (o.probability ?? 0)) / 100, 0),
    won,
    closed: won + created.filter((o) => lost.includes(o.stage ?? '')).length,
  }
}

export function satisfactionBy(
  surveys: StatSurvey[],
  year: number,
  labelOf: (session: NonNullable<StatSurvey['sessions']>) => string | null,
  keep: (questions: Question[]) => Question[] = (questions) => questions,
): Ranked[] {
  const groups = new Map<string, number[]>()
  for (const survey of surveys) {
    if (!survey.sessions || !inYear(survey.sessions.end_date, year)) continue
    const label = labelOf(survey.sessions)
    if (!label) continue
    const questions = keep(parseQuestions(survey.questions))
    for (const { answers } of survey.evaluation_responses) {
      const rating = responseRating(questions, answers)
      if (rating !== null) groups.set(label, [...(groups.get(label) ?? []), rating])
    }
  }
  return [...groups]
    .map(([label, ratings]) => ({
      label,
      value: ratings.reduce((sum, r) => sum + r, 0) / ratings.length,
      detail: `${ratings.length} avis`,
    }))
    .sort((a, b) => b.value - a.value)
}
