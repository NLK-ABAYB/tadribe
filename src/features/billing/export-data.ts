import { strToU8, zip, type Zippable } from 'fflate'
import { toCsv } from '@/lib/csv'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/supabase'

type Table = keyof Database['public']['Tables']

/** Everything an administrator can read. Technical tables and lists shared by all organizations are left out. */
export const EXPORTED_TABLES = [
  'organizations', 'profiles', 'companies', 'contacts', 'interactions', 'opportunities',
  'formations', 'formation_versions', 'certifications', 'pedagogical_resources',
  'trainers', 'trainer_competencies', 'trainer_unavailabilities', 'subcontractors', 'subcontractor_evaluations',
  'locations', 'sessions', 'session_slots', 'session_waitlist',
  'beneficiaries', 'beneficiary_private', 'enrollments', 'needs_analyses', 'individual_adaptations',
  'attendances', 'absence_reminders', 'apprenticeship_periods', 'apprentice_visits', 'exams', 'outcome_followups',
  'support_actions', 'support_cases', 'disability_partners', 'partnerships', 'partner_exchanges',
  'quotes', 'quote_lines', 'conventions', 'training_contracts', 'invoices', 'invoice_lines', 'payments', 'payment_reminders',
  'funding_dossiers', 'documents', 'certificates', 'signature_requests', 'document_emails', 'document_seals', 'email_templates',
  'evaluations', 'evaluation_responses', 'evaluation_analyses', 'evaluation_answer_keys', 'teaching_reviews', 'survey_invitations',
  'complaints', 'improvement_actions', 'quality_reviews', 'qualiopi_assessments', 'watch_entries',
  'staff_training', 'professional_interviews', 'bpf_declarations', 'audit_log',
] as const satisfies readonly Table[]

const KEYS: Partial<Record<Table, string>> = {
  evaluation_analyses: 'evaluation_id',
  evaluation_answer_keys: 'evaluation_id',
}

export function rowsToCsv(rows: Record<string, unknown>[]): string {
  const columns = Object.keys(rows[0] ?? {})
  const cell = (value: unknown) =>
    value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value)
  return toCsv([columns, ...rows.map((row) => columns.map((column) => cell(row[column])))])
}

/** One CSV per table. A table that cannot be read stops the export: a partial copy would look complete. */
export async function exportData(onProgress: (done: number, total: number) => void): Promise<Blob> {
  const files: Zippable = {}
  let done = 0
  const queue: Table[] = [...EXPORTED_TABLES]
  async function work() {
    for (let table = queue.shift(); table; table = queue.shift()) {
      const name = table
      const rows = await fetchAll<Record<string, unknown>>((from, to) =>
        // One table's type stands for all: the columns are only read by name.
        supabase.from(name as 'companies').select('*').order((KEYS[name] ?? 'id') as 'id').range(from, to),
      )
      if (rows.length > 0) files[`${name}.csv`] = strToU8(rowsToCsv(rows))
      onProgress(++done, EXPORTED_TABLES.length)
    }
  }
  await Promise.all([work(), work(), work(), work()])
  const bytes = await new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) =>
    zip(files, (error, data) => (error ? reject(error) : resolve(data as Uint8Array<ArrayBuffer>))),
  )
  return new Blob([bytes], { type: 'application/zip' })
}
