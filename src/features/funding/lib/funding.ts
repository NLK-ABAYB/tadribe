import { FUNDING_TYPES } from '@/lib/constants'
import { addDays, daysBetween } from '@/lib/dates'
import type { Tables } from '@/types/supabase'

type Dossier = Tables<'funding_dossiers'>

interface Filing extends Pick<Dossier, 'status' | 'deadline_date'> {
  enrollments: { sessions: { start_date: string } | null } | null
}

const NOTICE_DAYS = 14

/** Without a date set by the team, a file must be submitted before the training starts. */
export function filingDeadline(dossier: Filing): string | null {
  return dossier.deadline_date ?? dossier.enrollments?.sessions?.start_date ?? null
}

/** Drafts to submit within two weeks, or already late. */
export function toFile<T extends Filing>(dossiers: T[], today: string): { dossier: T; deadline: string; isLate: boolean }[] {
  const limit = addDays(today, NOTICE_DAYS)
  return dossiers
    .flatMap((dossier) => {
      const deadline = filingDeadline(dossier)
      if (dossier.status !== 'brouillon' || !deadline || deadline > limit) return []
      return { dossier, deadline, isLate: deadline < today }
    })
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
}

export interface FunderSummary {
  label: string
  count: number
  granted: number
  paid: number
  /** Granted and not paid yet. */
  outstanding: number
  /** Average days between submission and decision, null when unknown. */
  decisionDays: number | null
}

export function byFunder(
  dossiers: Pick<
    Dossier,
    'funder_name' | 'funding_type' | 'status' | 'amount_granted' | 'amount_paid' | 'submitted_at' | 'decision_date'
  >[],
): FunderSummary[] {
  const groups = new Map<string, { summary: FunderSummary; delays: number[] }>()
  for (const d of dossiers) {
    const label = d.funder_name?.trim() || FUNDING_TYPES[d.funding_type]
    const group = groups.get(label) ?? {
      summary: { label, count: 0, granted: 0, paid: 0, outstanding: 0, decisionDays: null },
      delays: [],
    }
    groups.set(label, group)
    group.summary.count += 1
    if (d.submitted_at && d.decision_date) group.delays.push(daysBetween(d.submitted_at, d.decision_date))
    if (d.status === 'refuse' || d.status === 'annule') continue
    const granted = d.amount_granted ?? 0
    const paid = d.amount_paid ?? 0
    group.summary.granted += granted
    group.summary.paid += paid
    if (d.status !== 'paye') group.summary.outstanding += Math.max(0, granted - paid)
  }
  return [...groups.values()]
    .map(({ summary, delays }) => ({
      ...summary,
      decisionDays: delays.length ? Math.round(delays.reduce((a, b) => a + b, 0) / delays.length) : null,
    }))
    .sort((a, b) => b.outstanding - a.outstanding || b.granted - a.granted)
}
