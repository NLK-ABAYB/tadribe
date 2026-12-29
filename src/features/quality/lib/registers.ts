import type { Enums, TablesUpdate } from '@/types/supabase'

/** REC-2026-004 after REC-2026-003; numbering restarts every year. */
export function nextReference(prefix: string, year: number, existing: string[]): string {
  const start = `${prefix}-${year}-`
  const last = existing
    .filter((reference) => reference.startsWith(start))
    .map((reference) => Number.parseInt(reference.slice(start.length), 10))
    .reduce((max, n) => (n > max ? n : max), 0)
  return `${start}${String(last + 1).padStart(3, '0')}`
}

/** Dates that prove when a complaint was handled; a date already set is kept. */
export function complaintStatusPatch(
  complaint: { acknowledged_at: string | null; resolved_at: string | null },
  status: Enums<'complaint_status'>,
  now: string,
): TablesUpdate<'complaints'> {
  const handled = status !== 'ouvert'
  const resolved = status === 'resolu' || status === 'clos'
  return {
    status,
    acknowledged_at: handled ? (complaint.acknowledged_at ?? now) : complaint.acknowledged_at,
    resolved_at: resolved ? (complaint.resolved_at ?? now) : null,
    closed_at: status === 'clos' ? now : null,
  }
}

/** Form values as stored; the completion date already set is kept. */
export function actionValues(
  data: {
    title: string
    description: string
    status: Enums<'improvement_status'>
    priority: string
    due_date: string
    assigned_to: string
    indicator_before: string
    indicator_after: string
  },
  today: string,
  completedAt?: string | null,
) {
  return {
    title: data.title,
    description: data.description || null,
    status: data.status,
    priority: data.priority,
    due_date: data.due_date || null,
    assigned_to: data.assigned_to || null,
    indicator_before: data.indicator_before || null,
    indicator_after: data.indicator_after || null,
    completed_at: data.status === 'realise' ? (completedAt ?? today) : null,
  }
}

export function isOverdue(
  action: { due_date: string | null; status: Enums<'improvement_status'> | null },
  today: string,
): boolean {
  const open = action.status === 'planifie' || action.status === 'en_cours'
  return open && action.due_date !== null && action.due_date < today
}
